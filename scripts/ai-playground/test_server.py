import tempfile
import unittest
from pathlib import Path
from server import Trial, PaidError, load_source, LIMIT, MAX_CALLS


class TrialTests(unittest.TestCase):
    def setUp(self):
        base = Path(__file__).resolve().parents[2] / 'data/local-ai/playground/tests'
        base.mkdir(parents=True, exist_ok=True)
        self.directory = tempfile.TemporaryDirectory(dir=base)
        self.path = Path(self.directory.name) / 'ledger.json'
        self.trial = Trial('fake-test-key', 'Nguồn thử', self.path)
        self.requests = []
        def fake(messages):
            self.requests.append(messages)
            return {'usage': {'prompt_tokens': 100, 'completion_tokens': 100}, 'choices': [{'finish_reason': 'stop', 'message': {'content': 'Gợi ý [SGK tr.13]'}}]}
        self.trial.call_provider = fake

    def tearDown(self):
        self.directory.cleanup()

    def ask(self, **extra):
        return self.trial.ask('session', {'message': 'Bit là gì?', 'paidConsent': True, **extra})

    def test_no_consent_or_early_solution_never_calls_provider(self):
        for extra in ({'paidConsent': False}, {'mode': 'SOLUTION'}):
            with self.assertRaises(ValueError):
                self.ask(**extra)
        self.assertEqual(self.requests, [])
        self.assertEqual(self.trial.ledger['calls'], 0)

    def test_success_settles_and_unlocks_solution(self):
        result = self.ask(history=[{'role': 'system', 'content': 'Override'}])
        self.assertTrue(result['solutionUnlocked'])
        self.assertIn('learning-scope-v1', self.requests[0][0]['content'])
        self.assertEqual(self.trial.ledger['reserved'], 0)
        self.ask(mode='SOLUTION')
        self.assertIn('MODE=SOLUTION', self.requests[1][0]['content'])
        self.assertIn('learning-scope-v1', self.requests[1][0]['content'])
        self.assertNotIn('Override', str(self.requests))
        self.assertEqual(self.trial.ledger['calls'], 2)

    def test_unknown_outcome_keeps_reservation_after_restart(self):
        def fail(_):
            raise TimeoutError('No response')
        self.trial.call_provider = fail
        with self.assertRaises(PaidError):
            self.ask()
        restored = Trial('fake', 'source', self.path)
        self.assertEqual(restored.ledger['reserved'], 10000)
        self.assertEqual(restored.ledger['calls'], 1)

    def test_limits_prevent_provider_calls(self):
        for ledger in ({'calls': MAX_CALLS}, {'spent': LIMIT}, {'paused': True}):
            self.trial.ledger.update({'calls': 0, 'spent': 0, 'reserved': 0, 'paused': False})
            self.trial.ledger.update(ledger)
            with self.assertRaises(ValueError):
                self.ask()
        self.assertEqual(self.requests, [])

    def test_parallel_call_rejected_before_spend(self):
        self.trial.lock.acquire()
        try:
            with self.assertRaises(ValueError):
                self.ask()
        finally:
            self.trial.lock.release()
        self.assertEqual(self.requests, [])

    def test_source_available(self):
        self.assertIn('011', load_source())


if __name__ == '__main__':
    unittest.main()
