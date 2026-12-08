from pathlib import Path
import re
import shutil


def remove_section(text, start_marker, end_marker):
    start = text.index(start_marker)
    end = text.index(end_marker, start + len(start_marker))
    return text[:start] + text[end:]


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

# Publish the atlas with the authored poses and without its local editing tools.
for entry in entries:
    path = site / entry
    html = path.read_text(encoding="utf-8")
    html, removed = re.subn(r'<aside id="pose-editor"[^>]*>.*?</aside>\n', "", html, flags=re.DOTALL)
    assert removed == 1, f"Expected one pose editor in {entry}"
    html = html.replace('src="atlas-home.js"', 'src="atlas-home.js?v=player-poses"')
    path.write_text(html, encoding="utf-8")

atlas = site / "atlas-home.js"
text = atlas.read_text(encoding="utf-8")
text = remove_section(text, "const TERRAIN_NAMES=", "const STARTING_TERRAIN")
text = remove_section(text, "  function toggleEditor()", "  function stepView")
text = remove_section(text, "    if (event.key.toLowerCase()==='e'", "    if (event.code==='Space'")
text = remove_section(text, "function createPoseEditor(", "function terrainLocalRay(")
text = text.replace("const poses=loadPoses();", "const poses=TERRAIN_POSES;")
text = text.replace("  let editor=null;\n", "")
text = re.sub(r"^ +editor\?\.sync\(\);\n", "", text, flags=re.MULTILINE)
text = text.replace(" if(editor?.isOpen()) return;", "")
text = text.replace(' || event.target?.closest?.("#pose-editor")', "")
text = text.replace(" && !editor?.isOpen()", "")
assert all(marker not in text for marker in ("pose-editor", "editor?.", "loadPoses", "POSE_STORAGE"))
atlas.write_text(text, encoding="utf-8")

guide = site / "guide-pages.js"
text = guide.read_text(encoding="utf-8")
start = text.index("    if(new URLSearchParams(location.search).get('editor')==='1'){")
end = text.index("\n    }", start) + len("\n    }")
guide.write_text(text[:start] + text[end:], encoding="utf-8")
(site / ".nojekyll").touch()
size = sum(path.stat().st_size for path in site.rglob("*") if path.is_file())
assert size < 1_000_000_000, f"Pages content is too large: {size:,} bytes"
print(f"Pages content: {size:,} bytes")
