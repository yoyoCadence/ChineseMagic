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
with archive("pyodide.tgz", "https://registry.npmjs.org/pyodide/-/pyodide-0.27.7.tgz", "89d5d952675eb08e11286e52c7238f1248ce71726e896db9703e73bef23dc343") as tar:
    for name in ["pyodide.js", "pyodide.asm.js", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"]:
        (runtime / name).write_bytes(tar.extractfile("package/" + name).read())

zones = ["Asia/Taipei", "Asia/Shanghai", "Asia/Hong_Kong", "Asia/Tokyo", "Asia/Singapore",
         "America/Los_Angeles", "America/New_York", "Europe/London", "UTC"]
with archive("lunar.tgz", "https://files.pythonhosted.org/packages/59/45/5154c95ae7feaab7ca508e71c3288692c09952dfe33b03b7c2f18a32e2cd/lunar_python-1.4.8.tar.gz", "3aa11cc73c25e70ddf0ba5bdac7398c03acc9491a3aa512a91c9642973b669d6") as tar, ZipFile(runtime / "engine.zip", "w", ZIP_DEFLATED) as bundle:
    for member in tar.getmembers():
        path = member.name.partition("/")[2]
        if path.startswith("lunar_python/") and path.endswith(".py"):
            bundle.writestr(path, tar.extractfile(member).read())
    (runtime / "LICENSE-lunar.txt").write_bytes(tar.extractfile("lunar_python-1.4.8/LICENSE").read())
    for src in sorted((OUT / "engine").glob("*.py")):
        bundle.write(src, src.name)
    for zone in zones:
        bundle.write(Path("/usr/share/zoneinfo") / zone, "zones/" + zone)
