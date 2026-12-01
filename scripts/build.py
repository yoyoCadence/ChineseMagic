"""Build browser-local Python runtime. Run from any directory with Python 3.10+ on Linux."""
import hashlib
import io
import tarfile
from pathlib import Path
from urllib.request import urlopen
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "dist"
CACHE = ROOT / ".cache"
CACHE.mkdir(exist_ok=True)

def archive(name, url, digest):
    path = CACHE / name
    if not path.exists():
        with urlopen(url, timeout=60) as response:
            path.write_bytes(response.read())
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(f"Checksum mismatch: {path}")
    return tarfile.open(fileobj=io.BytesIO(data), mode="r:gz")

runtime = OUT / "runtime"
runtime.mkdir(exist_ok=True)
for legacy in ("pyodide.js", "pyodide.asm.js"):
    (runtime / legacy).unlink(missing_ok=True)
with archive("pyodide-314.0.8.tgz", "https://registry.npmjs.org/pyodide/-/pyodide-314.0.8.tgz", "9a52704e0ae5b07aaacb8e4fed9f1658e8024694a078695ea45ac79dee4cefcb") as tar:
    for name in ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"]:
        (runtime / name).write_bytes(tar.extractfile("package/" + name).read())

zones = ["Asia/Taipei", "Asia/Shanghai", "Asia/Hong_Kong", "Asia/Tokyo", "Asia/Singapore",
         "America/Los_Angeles", "America/New_York", "Europe/London", "UTC"]
with archive("lunar.tgz", "https://files.pythonhosted.org/packages/59/45/5154c95ae7feaab7ca508e71c3288692c09952dfe33b03b7c2f18a32e2cd/lunar_python-1.4.8.tar.gz", "3aa11cc73c25e70ddf0ba5bdac7398c03acc9491a3aa512a91c9642973b669d6") as tar, ZipFile(runtime / "engine.zip", "w", ZIP_DEFLATED) as bundle:
    for member in tar.getmembers():
        path = member.name.partition("/")[2]
        if path.startswith("lunar_python/") and path.endswith(".py"):
            bundle.writestr(path, tar.extractfile(member).read())
    (runtime / "LICENSE-lunar.txt").write_bytes(tar.extractfile("lunar_python-1.4.8/LICENSE").read())
    for module in ("calendar_core.py", "qimen_cli.py", "bazi_cli.py", "ziwei_cli.py", "meihua_calendar.py"):
        src = OUT / "engine" / module
        bundle.write(src, src.name)
    bundle.write(OUT / "engine" / "LICENSE-upstream.txt", "LICENSE-upstream.txt")
    for zone in zones:
        bundle.write(Path("/usr/share/zoneinfo") / zone, "zones/" + zone)
