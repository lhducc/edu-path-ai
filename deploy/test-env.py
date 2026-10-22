"""Generate ephemeral CI/config-only credentials; never use this as production provisioning."""
from pathlib import Path
import os
import secrets
import sys

target = Path(sys.argv[1])
if target.exists():
    raise SystemExit("Refusing to overwrite an existing environment file")
source = Path(__file__).with_name("production.env.example").read_text(encoding="utf-8")
for placeholder in ("replace-with-output-of-openssl-rand-hex-32", "replace-with-another-independent-openssl-rand-hex-32", "replace-with-an-independent-openssl-rand-hex-32"):
    source = source.replace(placeholder, secrets.token_hex(32))
source = source.replace("ghcr.io/your-org/edupath:configure-before-first-use", "ghcr.io/example/edupath@sha256:" + "a" * 64)
with os.fdopen(os.open(target, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600), "w", encoding="utf-8", newline="\n") as stream:
    stream.write(source)
