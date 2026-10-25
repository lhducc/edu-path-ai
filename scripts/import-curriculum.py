"""Import a reviewed private curriculum package through audited application APIs.

Default: validate local files and inspect the target, without academic writes.
Credentials JSON: {admin:{username,password}, author:{username,password}}.
No automatic retries, grants, source replacement, AI processing or data reset.
"""
import argparse
import hashlib
import http.cookiejar
import json
from pathlib import Path
import urllib.error
import urllib.parse
import urllib.request
import uuid


def require(condition, message):
    if not condition:
        raise ValueError(message)


def unique(rows, predicate, label):
    matches = [row for row in rows if predicate(row)]
    require(len(matches) <= 1, f'Ambiguous existing {label}; stop for review')
    return matches[0] if matches else None


def validate(package, root):
    catalog = package['catalog']
    require(catalog['subject'] == 'TIN6' and catalog['grade'] == 6, 'Only Informatics 6 is supported')
    lessons = catalog['lessons']
    require([l['number'] for l in lessons] == list(range(1, 18)), 'Expected ordered lessons 1–17')
    require([c['position'] for c in catalog['chapters']] == list(range(1, 7)), 'Expected six chapters')
    sources = package['sources']
    seen = set()
    for source in sources:
        n, page = source['lessonNumber'], source['printedPage']
        require(n not in (3, 4), 'Existing Bài 3/4 sources must remain untouched')
        require((n, page) not in seen, 'Duplicate source page')
        seen.add((n, page))
        path = (root / source['file']).resolve()
        require(path.is_relative_to((root / 'data/textbooks').resolve()), 'Source outside textbook folder')
        require(hashlib.sha256(path.read_bytes()).hexdigest() == source['sha256'], 'PDF changed after review')
        require(source['pages'] == 1 and page > 0, 'Expected one reviewed printed page per PDF')
        expected = {i for i, s in enumerate(lessons[n-1]['sections']) if page in s['pages']}
        require({c['section'] for c in source['chunks']} == expected, 'Page/section mismatch')
        require(len(source['chunks']) == len(expected) and expected, 'Duplicate or empty chunks')
        for chunk in source['chunks']:
            require(20 <= len(chunk['content']) <= 12000, 'Invalid reviewed text')
    for lesson in lessons:
        require(lesson['preserve'] == (lesson['number'] in (3, 4)), 'Invalid preservation boundary')
        require(1 <= len(lesson['units']) <= 20, 'Invalid knowledge units')
        for section in lesson['sections']:
            require(section['pages'], 'Section without reviewed pages')
            require(all((lesson['number'], p) in seen for p in section['pages']), 'Section references absent PDF')


class API:
    def __init__(self, base, credentials, school):
        parsed = urllib.parse.urlsplit(base)
        require(parsed.scheme == 'https' or (parsed.scheme == 'http' and parsed.hostname in ('localhost', '127.0.0.1')), 'HTTPS required outside local')
        require(not parsed.username and not parsed.password and parsed.path in ('', '/') and not parsed.query and not parsed.fragment, 'Use a plain application origin')
        self.base = base.rstrip('/')
        self.client = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
        self.credentials, self.school = credentials, school

    def request(self, path, method='GET', value=None, raw=False, body=None, content_type='application/json'):
        if value is not None:
            body = json.dumps(value, ensure_ascii=False).encode()
        # Docker publishes IPv4 loopback; avoid delayed IPv6 fallback on Windows.
        transport = self.base.replace('://localhost:', '://127.0.0.1:')
        url = transport + '/api' + path + ('&' if '?' in path else '?') + 'subject=TIN6&grade=6'
        req = urllib.request.Request(url, method=method, data=body, headers={'Origin': self.base, 'Content-Type': content_type, 'User-Agent': 'EduPath-curriculum-import'})
        try:
            with self.client.open(req, timeout=120) as response:
                return response.read() if raw else json.load(response)
        except urllib.error.HTTPError as error:
            # Never echo a request body, cookies or credentials into release logs.
            raise RuntimeError(f'{method} {path}: HTTP {error.code}; inspect target before retry') from None

    def login(self, role):
        self.request('/login', 'POST', self.credentials[role])
        me = self.request('/me')
        require(me['schoolId'] == self.school, 'Wrong school; no import permitted')
        return self.request('/knowledge-workspace')

    def upload(self, source, lesson, root):
        path = root / source['file']
        boundary = 'edupath' + uuid.uuid4().hex
        fields = {'title': source_title(source), 'publisher': 'Nhà xuất bản Giáo dục Việt Nam', 'series': 'Kết nối tri thức với cuộc sống', 'version': 'Đối chiếu PDF 2026-10-25', 'lessonId': lesson}
        parts = [f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode() for k, v in fields.items()]
        parts += [f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="{path.name}"\r\nContent-Type: application/pdf\r\n\r\n'.encode() + path.read_bytes() + b'\r\n', f'--{boundary}--\r\n'.encode()]
        return self.request('/knowledge', 'POST', body=b''.join(parts), content_type=f'multipart/form-data; boundary={boundary}')['id']


def source_title(source):
    return f'SGK Tin học 6 – Bài {source["lessonNumber"]} – Trang {source["printedPage"]}'


def check_existing(workspace, package):
    for chapter in package['catalog']['chapters']:
        found = unique(workspace['chapters'], lambda c: c['position'] == chapter['position'], 'chapter')
        require(not found or found['title'] == chapter['title'], 'Chapter title conflict')
    for lesson in package['catalog']['lessons']:
        found = unique(workspace['lessons'], lambda l: l['position'] == lesson['number'], 'lesson')
        if not found:
            require(not lesson['preserve'], 'Protected Bài 3/4 missing')
            continue
        require(found['title'] == lesson['title'] and found['chapter'] == lesson['chapter'], 'Lesson title/chapter conflict')
        if lesson['preserve']:
            continue
        sections = sorted([s for s in workspace['sections'] if s['lesson_id'] == found['id']], key=lambda s: s['position'])
        require([(s['title'], s['position']) for s in sections] == [(s['title'], i+1) for i, s in enumerate(lesson['sections'])], 'Existing section layout conflict')


def execute(api, package, root, receipt_path):
    workspace = api.login('admin')
    check_existing(workspace, package)
    receipt = {'base': api.base, 'school': api.school, 'packageSha256': hashlib.sha256(json.dumps(package, sort_keys=True, ensure_ascii=False).encode()).hexdigest(), 'lessons': {}, 'sources': {}}
    def checkpoint():
        temporary = receipt_path.with_suffix('.tmp')
        temporary.write_text(json.dumps(receipt, ensure_ascii=False, indent=2), encoding='utf-8')
        temporary.replace(receipt_path)
    checkpoint()
    for spec in package['catalog']['lessons']:
        found = unique(workspace['lessons'], lambda l: l['position'] == spec['number'], 'lesson')
        if not found:
            chapter = unique(workspace['chapters'], lambda c: c['position'] == spec['chapterPosition'], 'chapter')
            if not chapter:
                chapter = api.request('/curriculum-chapters', 'POST', {'title': spec['chapter'], 'position': spec['chapterPosition']})
            payload = {'chapterId': chapter['id'], 'title': spec['title'], 'position': spec['number'], 'units': spec['units'], 'sections': [{'title': s['title'], 'position': i+1} for i, s in enumerate(spec['sections'])]}
            found = api.request('/curriculum-lessons', 'POST', payload)
            workspace = api.request('/knowledge-workspace')
        receipt['lessons'][str(spec['number'])] = found['id']
        checkpoint()
    workspace = api.login('author')
    require(workspace['rights']['edit'] and workspace['rights']['review'], 'Author must already have edit/review rights; no automatic grants')
    for source in package['sources']:
        n, page = source['lessonNumber'], source['printedPage']
        lesson = receipt['lessons'][str(n)]
        sections = sorted([s for s in workspace['sections'] if s['lesson_id'] == lesson], key=lambda s: s['position'])
        matches = [s for s in workspace['sources'] if s['lesson_id'] == lesson and s['status'] != 'ARCHIVED' and (s['title'] == source_title(source) or s['filename'] == Path(source['file']).name)]
        require(len(matches) <= 1, 'Multiple source versions match page; stop')
        ident = matches[0]['id'] if matches else api.upload(source, lesson, root)
        receipt['sources'][f'{n}:{page}'] = ident
        checkpoint()
        original = api.request(f'/knowledge/{ident}/original', raw=True)
        require(hashlib.sha256(original).hexdigest() == source['sha256'], 'Existing source checksum differs; no replacement')
        api.request(f'/knowledge/{ident}/pages')
        detail = api.request(f'/knowledge/{ident}')
        chunks = [{'page': 1, 'printedPage': page, 'sectionId': sections[c['section']]['id'], 'content': c['content']} for c in source['chunks']]
        current = [{'page': c['page'], 'printedPage': c['printed_page'], 'sectionId': c['section_id'], 'content': c['content']} for c in detail['chunks']]
        if detail['status'] == 'DRAFT' and not current:
            api.request(f'/knowledge/{ident}/pages', 'PUT', {'revision': detail['revision'], 'pages': chunks})
        else:
            require(current == chunks, 'Existing reviewed content differs; stop without overwriting')
        workspace = api.request('/knowledge-workspace')
    for spec in package['catalog']['lessons']:
        if spec['preserve'] or not spec['sections']:
            continue
        lesson = receipt['lessons'][str(spec['number'])]
        sections = sorted([s for s in workspace['sections'] if s['lesson_id'] == lesson], key=lambda s: s['position'])
        for section, planned in zip(sections, spec['sections']):
            links = [{'versionId': receipt['sources'][f'{spec["number"]}:{page}'], 'page': 1, 'printedPage': page} for page in planned['pages']]
            existing = [{'versionId': p['version_id'], 'page': p['page'], 'printedPage': p['printed_page']} for p in workspace['sectionPages'] if p['section_id'] == section['id']]
            key = lambda p: (p['versionId'], p['page'], p['printedPage'])
            if sorted(existing, key=key) != sorted(links, key=key):
                require(not existing, 'Existing page links differ; no replacement')
                api.request(f'/lesson-sections/{section["id"]}/pages', 'PUT', {'revision': section['source_revision'], 'pages': links})
    # Author/reviewer is an existing individual account, not a shared knowledge admin.
    for ident in receipt['sources'].values():
        detail = api.request(f'/knowledge/{ident}')
        if detail['status'] == 'READY_FOR_REVIEW':
            api.request(f'/knowledge/{ident}/submit', 'POST', {'note': package['review']})
            detail = api.request(f'/knowledge/{ident}')
        if detail['status'] == 'SUBMITTED':
            api.request(f'/knowledge/{ident}/publish', 'POST', {'note': package['review']})
        require(api.request(f'/knowledge/{ident}')['status'] == 'PUBLISHED', 'Source not published')
    receipt['verifiedPublished'] = len(receipt['sources'])
    checkpoint()
    print(f'Published and verified {len(receipt["sources"])} source pages; receipt saved privately.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--package', type=Path, required=True)
    parser.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument('--base', required=True)
    parser.add_argument('--credentials', type=Path, required=True)
    parser.add_argument('--school', required=True)
    parser.add_argument('--receipt', type=Path, required=True)
    parser.add_argument('--apply', action='store_true')
    args = parser.parse_args()
    package = json.loads(args.package.read_text(encoding='utf-8'))
    validate(package, args.root)
    api = API(args.base, json.loads(args.credentials.read_text(encoding='utf-8')), args.school)
    workspace = api.login('admin')
    check_existing(workspace, package)
    author = api.login('author')
    require(author['rights']['edit'] and author['rights']['review'], 'Missing existing author/reviewer rights')
    if args.apply:
        execute(api, package, args.root, args.receipt)
    else:
        print(f'Validated {len(package["catalog"]["lessons"])} lessons and {len(package["sources"])} PDFs; target inspected. No academic writes.')


if __name__ == '__main__':
    main()
