"""Copy only publishable source to a temporary local scanner directory, never private env/data."""
from pathlib import Path
import shutil
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
target = Path(sys.argv[1]).resolve()
if target == root or target.exists():
    raise SystemExit("Use a new scanner output directory")
# Use the same candidate list as Git, including already tracked files. Fail if
# an ignored private file was previously tracked rather than silently omitting it.
result = subprocess.run(
    ["git", "-C", str(root), "ls-files", "--cached", "--others", "--exclude-standard", "-z"],
    check=True, capture_output=True,
)
paths = sorted(set(name for name in result.stdout.split(b"\0") if name))
ignored = subprocess.run(
    ["git", "-C", str(root), "check-ignore", "--no-index", "--stdin", "-z"],
    input=b"\0".join(paths) + b"\0", capture_output=True,
)
if ignored.returncode not in (0, 1):
    raise SystemExit("Unable to verify Git ignore policy")
if ignored.stdout:
    raise SystemExit("An ignored file is already tracked; review Git's index before scanning")
target.mkdir(parents=True, mode=0o700)
binary = {".png", ".jpg", ".jpeg", ".pdf", ".exe", ".ttf", ".pyc", ".tsbuildinfo"}
for name in paths:
    relative = Path(name.decode("utf-8"))
    item = root / relative
    if not item.is_file():
        continue
    if item.is_symlink():
        raise SystemExit("Review symlinks before creating a publishable source snapshot")
    if item.suffix.lower() in binary:
        continue
    destination = target / relative
    destination.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(item, destination)
