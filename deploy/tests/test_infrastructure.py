import copy
import importlib.util
import json
import os
import secrets
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

DEPLOY = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("compose_check", DEPLOY / "check-compose.py")
checker = importlib.util.module_from_spec(spec)
spec.loader.exec_module(checker)
IMAGE = "ghcr.io/example/edupath@sha256:" + "a" * 64
REVISION = "b" * 40


def production_config():
    runtime, jwt, admin = (secrets.token_hex(32) for _ in range(3))
    app = {"image": IMAGE, "read_only": True, "environment": {
        "APP_ENV": "production", "PUBLIC_URL": "https://school.example.org",
        "JWT_SECRET": jwt, "DATABASE_URL": f"postgres://edupath_runtime:{runtime}@db:5432/edupath?sslmode=disable",
        "TRUSTED_PROXY_CIDRS": "172.30.10.2/32", "AI_BUDGET_MICRO_USD": "2500000",
        "AI_INPUT_PRICE": "300000", "AI_OUTPUT_PRICE": "1200000", "EMBEDDING_PRICE": "200000"}}
    return {"networks": {"default": {"ipam": {"config": [{"subnet": "172.30.10.0/24", "ip_range": "172.30.10.128/25"}]}}},
        "services": {"db": {"environment": {"POSTGRES_PASSWORD": admin, "POSTGRES_RUNTIME_PASSWORD": runtime}}, "api": copy.deepcopy(app),
        "migrate": {"command": ["migrate"], "profiles": ["ops"], "image": IMAGE},
        "worker": {**copy.deepcopy(app), "profiles": ["ai"]},
        "proxy": {"environment": {"DOMAIN": "school.example.org"},
            "networks": {"default": {"ipv4_address": "172.30.10.2"}},
            "ports": [{"target": 80}, {"target": 443}]}}}


class ComposePolicy(unittest.TestCase):
    def test_expected_production_shape(self):
        checker.validate(production_config())

    def test_secrets_money_and_role_boundaries_are_fail_closed(self):
        for key, value in (("JWT_SECRET", "replace-with-an-independent-openssl-rand-hex-32"),
                           ("POSTGRES_PASSWORD", "unexpected-admin-secret"),
                           ("BOOTSTRAP_PASSWORD", "unexpected-bootstrap-secret"),
                           ("DATABASE_URL", "postgres://edupath:public-placeholder@db:5432/edupath"),
                           ("AI_BUDGET_MICRO_USD", "0-invalid"),
                           ("AI_INPUT_PRICE", "0"), ("TRUSTED_PROXY_CIDRS", "0.0.0.0/0")):
            config = production_config()
            config["services"]["api"]["environment"][key] = value
            with self.assertRaises(ValueError, msg=key):
                checker.validate(config)
        config = production_config()
        config["services"]["migrate"]["image"] = "wrong"
        with self.assertRaises(ValueError):
            checker.validate(config)
        config = production_config()
        config["networks"]["default"]["ipam"]["config"][0]["ip_range"] = "172.30.10.0/25"
        with self.assertRaises(ValueError):
            checker.validate(config)

    def test_public_database_or_api_is_rejected(self):
        for service in ("db", "api"):
            config = production_config()
            config["services"][service]["ports"] = [{"target": 8080}]
            with self.assertRaises(ValueError):
                checker.validate(config)

    def test_development_origin_build_and_default_worker_are_rejected(self):
        changes = [("api", "build", {"context": "."}), ("worker", "profiles", []),
                   ("api", "read_only", False), ("worker", "image", "other")]
        for service, field, value in changes:
            config = production_config()
            config["services"][service][field] = value
            with self.assertRaises(ValueError):
                checker.validate(config)
        config = production_config()
        config["services"]["api"]["environment"]["PUBLIC_URL"] = "http://localhost:5177"
        with self.assertRaises(ValueError):
            checker.validate(config)


@unittest.skipUnless(shutil.which("bash") and shutil.which("flock"), "requires Linux bash/flock")
class ReleaseSequence(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.release = self.root / "releases" / REVISION
        self.release.mkdir(parents=True)
        shutil.copytree(DEPLOY, self.release / "deploy", ignore=shutil.ignore_patterns("__pycache__", "tests"))
        (self.release / "compose.yml").write_text("name: edupath\n")
        (self.release / ".env").write_text("DOMAIN=school.example.org\n")
        (self.release / ".env").chmod(0o600)
        self.bin = self.root / "bin"
        self.bin.mkdir()
        (self.root / "config.json").write_text(json.dumps(production_config()))
        docker = self.bin / "docker"
        docker.write_text('''#!/usr/bin/env python3
import io,json,os,sys,tarfile
from pathlib import Path
a=sys.argv[1:]
with open(os.environ['MOCK_LOG'],'a') as f:f.write(json.dumps(a)+'\\n')
mode=os.environ.get('MOCK_MODE','')
if a[:2]==['image','inspect']:
 print('wrong' if mode=='wrong-image' else os.environ['MOCK_REVISION'])
elif 'config' in a and '--format' in a:
 print(Path(os.environ['MOCK_CONFIG']).read_text())
elif 'pg_dump' in a:
 sys.stdout.buffer.write(b'PGDMPmock')
elif 'pg_restore' in a:
 sys.stdin.buffer.read()
 if mode=='bad-backup':sys.exit(1)
elif '--entrypoint' in a and 'tar' in a:
 with tarfile.open(fileobj=sys.stdout.buffer,mode='w|gz') as archive:
  item=tarfile.TarInfo('original.txt');item.size=4;archive.addfile(item,io.BytesIO(b'book'))
elif 'migrate' in a and mode=='migration-failed':sys.exit(1)
''')
        curl = self.bin / "curl"
        curl.write_text('''#!/usr/bin/env python3
import os,sys
with open(os.environ['MOCK_LOG'],'a') as f:f.write('HTTPS_CHECK\\n')
sys.exit(22 if os.environ.get('MOCK_MODE')=='health-failed' else 0)
''')
        docker.chmod(0o755)
        curl.chmod(0o755)
        self.env = {**os.environ, "PATH": str(self.bin) + os.pathsep + os.environ["PATH"],
                    "EDUPATH_DEPLOY_ROOT": str(self.root), "MOCK_LOG": str(self.root / "commands.log"),
                    "MOCK_CONFIG": str(self.root / "config.json"), "MOCK_REVISION": REVISION}

    def run_release(self, mode="", image=IMAGE):
        return subprocess.run(["bash", str(self.release / "deploy/release.sh"), image, REVISION],
            env={**self.env, "MOCK_MODE": mode}, capture_output=True, text=True)

    def test_success_backs_up_before_migration_and_records_healthy_image(self):
        result = self.run_release()
        self.assertEqual(result.returncode, 0, result.stderr)
        commands = (self.root / "commands.log").read_text()
        self.assertLess(commands.index('"pg_dump"'), commands.index('"migrate"'))
        self.assertLess(commands.index('"migrate"'), commands.index('HTTPS_CHECK'))
        self.assertLess(commands.index('"migrate"'), commands.index('"psql"'))
        self.assertLess(commands.index('"psql"'), commands.index('HTTPS_CHECK'))
        self.assertEqual((self.root / "active-image").read_text().strip(), IMAGE)
        self.assertTrue((self.root / "current").is_symlink())
        self.assertTrue(list((self.root / "backups").glob("*/COMPLETE")))
        self.assertNotIn("bootstrap", commands)
        self.assertNotIn("seed-classroom", commands)
        self.assertNotIn("--exclude", commands)
        for line in commands.splitlines():
            if line.startswith("["):
                args = json.loads(line)
                if args[0] == "compose":
                    self.assertEqual(args[args.index("--project-name") + 1], "edupath")

    def test_failed_health_or_migration_never_promotes_or_reverts_database(self):
        old = "ghcr.io/example/edupath@sha256:" + "c" * 64
        for mode in ("migration-failed", "health-failed"):
            (self.root / "active-image").write_text(old)
            result = self.run_release(mode)
            self.assertNotEqual(result.returncode, 0)
            self.assertEqual((self.root / "active-image").read_text(), old)
            self.assertFalse((self.root / "current").exists())
            self.assertIn("no database or image rollback", result.stderr)

    def test_bad_backup_stops_before_migration(self):
        result = self.run_release("bad-backup")
        self.assertNotEqual(result.returncode, 0)
        self.assertNotIn('"migrate"', (self.root / "commands.log").read_text())
        self.assertFalse(list((self.root / "backups").glob("*/COMPLETE")))

    def test_mutable_tag_and_wrong_source_revision_are_rejected(self):
        result = self.run_release(image="ghcr.io/example/edupath:latest")
        self.assertNotEqual(result.returncode, 0)
        self.assertFalse((self.root / "commands.log").exists())
        result = self.run_release("wrong-image")
        self.assertNotEqual(result.returncode, 0)
        self.assertNotIn('"migrate"', (self.root / "commands.log").read_text())

    def test_publicly_readable_environment_stops_before_docker(self):
        (self.release / ".env").chmod(0o644)
        result = self.run_release()
        self.assertNotEqual(result.returncode, 0)
        self.assertFalse((self.root / "commands.log").exists())


if __name__ == "__main__":
    unittest.main()
