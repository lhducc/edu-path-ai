"""Loopback-only, owner-operated paid AI experiment. Not a production endpoint."""
import hmac
import json
import math
import secrets
import threading
import urllib.error
import urllib.request
from http.cookies import SimpleCookie, CookieError
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
DATA = ROOT / 'data/local-ai/playground'
ORIGIN = 'http://127.0.0.1:5188'
LIMIT, RESERVE, MAX_CALLS = 50_000, 10_000, 10  # micro USD, conservative peak rates


def load_source():
    raw = json.loads((ROOT / 'data/local-ai/vision-test-v3/output-readable.json').read_text(encoding='utf-8'))
    blocks = []
    for block in raw['blocks']:
        blocks.append(block.get('text') or json.dumps({'columns': block['columns'], 'rows': block['rows']}, ensure_ascii=False))
    # Manually checked against the original crop, not unreviewed model prose.
    blocks.append('Hình 1.3: dãy ban đầu 0–7. Lần 1 chia giữa 3 và 4, giữ 0–3 bên trái. Lần 2 chia giữa 1 và 2, giữ 2–3 bên phải. Lần 3 chia giữa 2 và 3, giữ số 3 bên phải. Trái thành 0, phải thành 1: 011. Nguồn trang in 13, trang PDF 14.')
    return '\n\n'.join(blocks).replace('Binary digIT', 'Binary digiT')


class PaidError(Exception):
    pass


class Trial:
    def __init__(self, key, source, ledger_path):
        self.key, self.source, self.path = key, source, ledger_path
        self.lock = threading.Lock()
        self.ledger = json.loads(self.path.read_text()) if self.path.exists() else {'calls': 0, 'spent': 0, 'reserved': 0, 'paused': False}
        self.sessions = {}

    def status(self):
        return {'calls': self.ledger['calls'], 'maxCalls': MAX_CALLS, 'spentUsd': self.ledger['spent'] / 1e6, 'heldUsd': self.ledger['reserved'] / 1e6, 'limitUsd': LIMIT / 1e6, 'paused': self.ledger['paused']}

    def save(self):
        self.path.parent.mkdir(parents=True, exist_ok=True)
        temp = self.path.with_suffix('.tmp')
        temp.write_text(json.dumps(self.ledger), encoding='utf-8')
        temp.replace(self.path)

    def ask(self, sid, value):
        if value.get('paidConsent') is not True:
            raise ValueError('Cần xác nhận gửi câu hỏi có phí.')
        text = value.get('message', '')
        if not isinstance(text, str) or not 2 <= len(text.strip()) <= 1000:
            raise ValueError('Câu hỏi cần từ 2–1.000 ký tự.')
        mode = value.get('mode', 'HINT')
        if mode not in ('HINT', 'SOLUTION'):
            raise ValueError('Chế độ hỗ trợ không hợp lệ.')
        if not self.lock.acquire(blocking=False):
            raise ValueError('Một câu hỏi đang được xử lý. Bạn đợi nhé.')
        try:
            session = self.sessions.setdefault(sid, {'turns': 0, 'history': []})
            if mode == 'SOLUTION' and session['turns'] < 1:
                raise ValueError('Bạn hãy thử một lượt hướng dẫn trước khi xem lời giải.')
            if self.ledger['paused'] or self.ledger['calls'] >= MAX_CALLS or self.ledger['spent'] + self.ledger['reserved'] + RESERVE > LIMIT:
                raise ValueError('Đã chạm giới hạn thử. Không gửi thêm yêu cầu có phí.')
            prompt = (HERE / 'tutor-prompt.txt').read_text(encoding='utf-8')
            scope = (ROOT / 'src/be/internal/app/learning_scope.txt').read_text(encoding='utf-8')
            system = scope + '\n' + prompt + '\nMODE=' + mode + '\nNGỮ CẢNH: Tin học 6, Bài 3 – Thông tin trong máy tính, trang in 13.\nNGUỒN THỬ:\n' + self.source
            messages = [{'role': 'system', 'content': system}, *session['history'][-4:], {'role': 'user', 'content': text.strip()}]
            if sum(len(m['content'].encode()) for m in messages) > 24000:
                raise ValueError('Hội thoại đã dài. Bạn tải lại trang để bắt đầu cuộc trò chuyện mới.')
            self.ledger['calls'] += 1
            self.ledger['reserved'] += RESERVE
            self.save()  # Hold funds before network; unknown outcomes keep this reservation.
            try:
                result = self.call_provider(messages)
                usage = result['usage']
                input_count, output_count = usage['prompt_tokens'], usage['completion_tokens']
                if any(not isinstance(n, int) or n < 0 for n in (input_count, output_count)):
                    raise ValueError('Invalid usage')
                cost = math.ceil(input_count * .30 + output_count * 1.20)
                self.ledger['reserved'] -= RESERVE
                self.ledger['spent'] += cost
                self.ledger['paused'] = cost > RESERVE
                self.save()
                choice = result['choices'][0]
                answer = choice['message']['content']
                if choice.get('finish_reason') != 'stop' or not isinstance(answer, str) or not answer.strip():
                    raise ValueError('Incomplete response')
            except Exception:
                raise PaidError('Chưa nhận được câu trả lời đầy đủ. Không tự gửi lại; lượt này có thể đã tính phí. Kiểm tra Usage trước khi thử tiếp.') from None
            session['turns'] += 1
            session['history'].extend([{'role': 'user', 'content': text.strip()}, {'role': 'assistant', 'content': answer}])
            return {'answer': answer, 'solutionUnlocked': True, 'turnCostUsd': cost / 1e6, **self.status()}
        finally:
            self.lock.release()

    def call_provider(self, messages):
        class NoRedirect(urllib.request.HTTPRedirectHandler):
            def redirect_request(self, *args, **kwargs):
                return None
        payload = {'model': 'deepseek-flash', 'thinking': {'type': 'disabled'}, 'stream': False, 'max_tokens': 1024, 'messages': messages}
        request = urllib.request.Request('https://api.deepseek.com/chat/completions', data=json.dumps(payload).encode(), headers={'Content-Type': 'application/json', 'Authorization': 'Bearer ' + self.key})
        with urllib.request.build_opener(NoRedirect()).open(request, timeout=90) as response:
            body = response.read(2 * 1024 * 1024 + 1)
            if len(body) > 2 * 1024 * 1024:
                raise ValueError('Response too large')
            return json.loads(body)


def make_handler(trial):
    token = secrets.token_urlsafe(32)

    class Handler(BaseHTTPRequestHandler):
        def setup(self):
            super().setup()
            self.connection.settimeout(100)

        def log_message(self, *args):
            pass  # No keys, prompts or account data in request logs.

        def reply(self, status, value, content_type='application/json; charset=utf-8', cookie=None):
            body = value.encode() if isinstance(value, str) else json.dumps(value, ensure_ascii=False).encode()
            self.send_response(status)
            self.send_header('Content-Type', content_type)
            self.send_header('Content-Length', str(len(body)))
            self.send_header('Cache-Control', 'no-store')
            self.send_header('X-Content-Type-Options', 'nosniff')
            self.send_header('Referrer-Policy', 'no-referrer')
            self.send_header('Content-Security-Policy', f"default-src 'none'; style-src 'nonce-{token}'; script-src 'nonce-{token}'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
            if cookie:
                self.send_header('Set-Cookie', cookie)
            self.end_headers()
            self.wfile.write(body)

        def valid_host(self):
            return self.headers.get('Host') == '127.0.0.1:5188'

        def do_GET(self):
            if not self.valid_host():
                return self.reply(403, {'error': 'Local access only'})
            if self.path == '/status':
                return self.reply(200, trial.status())
            if self.path != '/':
                return self.reply(404, {'error': 'Not found'})
            sid = secrets.token_urlsafe(24)
            html = (HERE / 'index.html').read_text(encoding='utf-8').replace('__NONCE__', token)
            return self.reply(200, html, 'text/html; charset=utf-8', f'trial={sid}; HttpOnly; SameSite=Strict; Path=/')

        def do_POST(self):
            if not self.valid_host() or self.headers.get('Origin') != ORIGIN or not hmac.compare_digest(self.headers.get('X-Trial-Token', ''), token):
                return self.reply(403, {'error': 'Không cho phép nguồn truy cập này.'})
            if self.path != '/chat':
                return self.reply(404, {'error': 'Not found'})
            try:
                if self.headers.get_content_type() != 'application/json':
                    raise ValueError('Yêu cầu không hợp lệ.')
                size = int(self.headers.get('Content-Length', '0'))
                if not 0 < size <= 8192:
                    raise ValueError('Câu hỏi quá dài.')
                cookies = SimpleCookie(self.headers.get('Cookie', ''))
                sid = cookies['trial'].value
                if len(sid) != 32:
                    raise ValueError('Bạn tải lại trang để bắt đầu.')
                data = json.loads(self.rfile.read(size))
                if not isinstance(data, dict):
                    raise ValueError('Yêu cầu không hợp lệ.')
                return self.reply(200, trial.ask(sid, data))
            except (ValueError, KeyError, CookieError):
                return self.reply(400, {'error': 'Kiểm tra câu hỏi, chế độ hỗ trợ, xác nhận phí hoặc giới hạn lượt thử.'})
            except PaidError as error:
                return self.reply(502, {'error': str(error), **trial.status()})

    return Handler


if __name__ == '__main__':
    values = {}
    for line in (ROOT / 'data/local-ai/deepseek-test.env').read_text(encoding='utf-8-sig').splitlines():
        if '=' in line and not line.lstrip().startswith('#'):
            k, v = line.split('=', 1)
            values[k.strip()] = v.strip().strip('\"\'')
    key = values.get('DEEPSEEK_API_KEY', '')
    if not key:
        raise SystemExit('Local provider key is missing.')
    trial = Trial(key, load_source(), DATA / 'ledger.json')
    server = ThreadingHTTPServer(('127.0.0.1', 5188), make_handler(trial))
    print('Owner-operated AI trial ready at ' + ORIGIN, flush=True)
    server.serve_forever()
