"""Verify publishable snapshots do not copy local state or previously tracked secrets."""
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest


class SnapshotTests(unittest.TestCase):
    def setUp(self):
        self.folder = tempfile.TemporaryDirectory()
        self.addCleanup(self.folder.cleanup)
        self.root = Path(self.folder.name)
        (self.root / "scripts").mkdir()
        source = Path(__file__).resolve().parents[1] / "secret-snapshot.py"
        shutil.copyfile(source, self.root / "scripts/secret-snapshot.py")
        shutil.copyfile(source.parents[1] / ".gitignore", self.root / ".gitignore")
        self.git("init", "-q")

    def git(self, *args):
        return subprocess.run(["git", "-C", str(self.root), *args], check=True, capture_output=True)

    def snapshot(self):
        return subprocess.run(
            [sys.executable, str(self.root / "scripts/secret-snapshot.py"), str(self.root / "data/snapshot")],
            capture_output=True,
        )

    def test_only_shared_source_and_examples_are_copied(self):
        private = [".env", "deploy/production.env", ".codex/memory.md", "docs/local/session.md",
                   "data/backup.dump", "docs/screenshots/qa.png", "private.pem"]
        public = ["AGENTS.md", "docs/context.md", ".env.example", "deploy/production.env.example"]
        for name in private + public:
            file = self.root / name
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_text("synthetic fixture", encoding="utf-8")
        result = self.snapshot()
        self.assertEqual(result.returncode, 0, result.stderr)
        for name in private:
            self.assertFalse((self.root / "data/snapshot" / name).exists(), name)
        for name in public:
            self.assertTrue((self.root / "data/snapshot" / name).exists(), name)

    def test_previously_tracked_private_file_blocks_snapshot(self):
        (self.root / ".env").write_text("synthetic fixture", encoding="utf-8")
        self.git("add", "-f", ".env")
        self.assertNotEqual(self.snapshot().returncode, 0)
        self.assertFalse((self.root / "data/snapshot").exists())


if __name__ == "__main__":
    unittest.main()
