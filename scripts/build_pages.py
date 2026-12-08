from pathlib import Path
import re
import shutil

root = Path(__file__).resolve().parents[1]
source = root / "game"
site = root / "_site"
site.mkdir(exist_ok=True)
entries = ("index.html", "atlas.html")
files = set(entries)
for entry in entries:
    html = (source / entry).read_text(encoding="utf-8")
    files.update(re.findall(r'\b(?:src|href)="([^"?]+)(?:\?[^"]*)?"', html))
for file in sorted(files):
    shutil.copy2(source / file, site / file)
for folder in ("assets", "models", "terrain-particles", "音效"):
    shutil.copytree(source / folder, site / folder, dirs_exist_ok=True)

guide = site / "guide-pages.js"
text = guide.read_text(encoding="utf-8")
start = text.index("    if(new URLSearchParams(location.search).get('editor')==='1'){")
end = text.index("\n    }", start) + len("\n    }")
guide.write_text(text[:start] + text[end:], encoding="utf-8")
(site / ".nojekyll").touch()
size = sum(path.stat().st_size for path in site.rglob("*") if path.is_file())
assert size < 1_000_000_000, f"Pages content is too large: {size:,} bytes"
print(f"Pages content: {size:,} bytes")
