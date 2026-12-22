"""Release guards must remain effective before a registry or production write."""
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[2]

class WorkflowPolicy(unittest.TestCase):
    def test_publish_only_after_scanning_the_loaded_artifact(self):
        workflow = (ROOT / '.github/workflows/pipeline.yml').read_text()
        release = workflow.split('\n  image:\n', 1)[1].split('\n  deploy:\n', 1)[0]
        self.assertIn('push: false', release)
        self.assertIn('load: true', release)
        self.assertLess(release.index('bash deploy/security-image.sh'), release.index('docker push'))
        self.assertIn("github.ref == 'refs/heads/main'", release)
        before, after = release.split('docker push', 1)
        for section in (before, after):
            self.assertIn('gh api "users/$GITHUB_REPOSITORY_OWNER/packages/container/${GITHUB_REPOSITORY#*/}" --jq .visibility)" = private', section)
        self.assertNotIn('404) ;;', before)
        self.assertIn('steps.publish.outputs.digest', release)
        scanner = (ROOT / 'deploy/security-image.sh').read_text()
        self.assertIn('--scanners secret --exit-code 1', scanner)
        self.assertIn('no-cache-filters: runtime', release)
        pr_build = workflow.split('\n  container-check:\n', 1)[1].split('\n  image:\n', 1)[0]
        self.assertIn('no-cache-filters: runtime', pr_build)
        self.assertIn('AS runtime', (ROOT / 'deploy/Dockerfile').read_text())

    def test_deployment_requires_explicit_dispatch_and_temporary_registry_credentials(self):
        workflow = (ROOT / '.github/workflows/pipeline.yml').read_text()
        deploy = workflow.split('\n  deploy:\n', 1)[1]
        self.assertIn("github.event_name == 'workflow_dispatch' && inputs.deploy", deploy)
        self.assertIn("github.ref == 'refs/heads/main'", deploy)
        self.assertIn('StrictHostKeyChecking=yes', deploy)
        self.assertIn('DOCKER_CONFIG=', deploy)
        self.assertIn('--password-stdin', deploy)
        self.assertIn('environment: production', deploy)
        self.assertNotIn('VPS_SSH_PASSPHRASE', deploy)
