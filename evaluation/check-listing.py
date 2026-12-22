"""Run from the repository root with python3 evaluation/check-listing.py."""
from pathlib import Path
from subprocess import run
import sys
from tempfile import TemporaryDirectory

root = Path(__file__).resolve().parents[1]
scripts = root / "skills/tech-design/scripts"
sys.path.insert(0, str(scripts))
from report import document, listing

source = (root / "samples/html-report/api-cache/code/ttl30.py").read_text(encoding="utf-8")
for bad in (0, -1, 2.5, True, "3"):
    try:
        listing(source, "Python", preview_lines=bad)
    except ValueError:
        continue
    raise AssertionError(f"accepted invalid preview_lines: {bad!r}")

for name in ("", "出力例", "Makefile", ".env", "name.", "a.b/", "main.py (例)"):
    assert 'class="download"' not in listing(source, "Python", name)
for name in ("main.py", "src/app.test.ts", r"src\設定.json"):
    target = name.replace("\\", "/").split("/")[-1]
    assert f'data-filename="{target}"' in listing(source, "Python", name)
assert 'class="download"' not in listing(source, "Python", "main.py", download=False)
assert 'data-filename="Makefile"' in listing(source, "Make", "Makefile", download=True)
assert 'data-filename="code.txt"' in listing(source, "Text", download=True)

settings = [
    {}, {"collapse": False}, {"collapse": True}, {"preview_lines": 2},
    {"collapse": True, "preview_lines": 1}, {"collapse": False, "preview_lines": 2},
    {"preview_lines": 7}, {"preview_lines": 8},
]
body = "".join(listing(source, "Python", "ttl30.py", **options) for options in settings)
with TemporaryDirectory() as directory:
    output = Path(directory)
    page = output / "report.html"
    page.write_text(document("コードの表示テスト", body), encoding="utf-8")
    run(["node", str(scripts / "capture.mjs"), str(page),
         "--setup", str(Path(__file__).with_suffix(".js").resolve()),
         "--out", str(output / "screens")], check=True)
