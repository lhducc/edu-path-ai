import copy
import hashlib
import importlib.util
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location('curriculum_import', Path(__file__).parents[1] / 'import-curriculum.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class ImportCurriculumTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        path = self.root / 'data/textbooks/page.pdf'
        path.parent.mkdir(parents=True)
        path.write_bytes(b'local reviewed fixture')
        self.package = {'catalog': {'subject': 'TIN6', 'grade': 6,
            'chapters': [{'position': i, 'title': str(i)} for i in range(1, 7)],
            'lessons': [{'number': i, 'title': str(i), 'chapter': '1', 'preserve': i in (3, 4), 'units': ['Unit'], 'sections': []} for i in range(1, 18)]},
            'sources': [{'lessonNumber': 9, 'printedPage': 42, 'file': 'data/textbooks/page.pdf', 'sha256': hashlib.sha256(path.read_bytes()).hexdigest(), 'pages': 1, 'chunks': [{'section': 0, 'content': 'Reviewed content with sufficient context.'}]}]}
        self.package['catalog']['lessons'][8]['sections'] = [{'title': 'Part', 'pages': [42]}]

    def test_valid_and_reject_changed_pdf(self):
        module.validate(self.package, self.root)
        (self.root / 'data/textbooks/page.pdf').write_bytes(b'changed')
        with self.assertRaisesRegex(ValueError, 'changed after review'):
            module.validate(self.package, self.root)

    def test_reject_duplicate_missing_or_protected_page(self):
        for mutate in [
            lambda p: p['sources'].append(copy.deepcopy(p['sources'][0])),
            lambda p: p['catalog']['lessons'][8]['sections'][0]['pages'].append(43),
            lambda p: p['sources'][0].update(lessonNumber=3),
            lambda p: p['sources'][0]['chunks'][0].update(section=1),
            lambda p: p['sources'][0].update(file='../outside.pdf'),
        ]:
            package = copy.deepcopy(self.package)
            mutate(package)
            with self.assertRaises(ValueError):
                module.validate(package, self.root)

    def test_conflicts_fail_before_writes(self):
        workspace = {'chapters': [], 'sections': [], 'lessons': [
            {'id': str(i), 'title': str(i), 'chapter': '1', 'position': i} for i in (3, 4)]}
        module.check_existing(workspace, self.package)
        workspace['lessons'][0]['title'] = 'Customer edit'
        with self.assertRaisesRegex(ValueError, 'conflict'):
            module.check_existing(workspace, self.package)
        workspace['lessons'] = []
        with self.assertRaisesRegex(ValueError, 'Protected'):
            module.check_existing(workspace, self.package)

    def test_reject_ambiguous_match_and_remote_http(self):
        with self.assertRaisesRegex(ValueError, 'Ambiguous'):
            module.unique([{'id': 1}, {'id': 2}], lambda _: True, 'lesson')
        with self.assertRaisesRegex(ValueError, 'HTTPS required'):
            module.API('http://school.example', {}, 'school')


if __name__ == '__main__':
    unittest.main()
