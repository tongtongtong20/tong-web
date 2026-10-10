from pathlib import Path
import shutil,re
root=Path(__file__).resolve().parents[1];source=root/'game';target=root/'_site';target.mkdir(exist_ok=True)
# Only player runtime files go into Pages. Editor source stays in game/.
html=(source/'index.html').read_text(encoding='utf-8')
files={'index.html'}|set(re.findall(r'(?:src|href)="([^"?]+)(?:\?[^\"]*)?"',html))
for file in files:
 if not (source/file).is_file():raise RuntimeError('Missing page dependency: '+file)
 shutil.copy2(source/file,target/file)
shutil.copytree(source/'assets',target/'assets',dirs_exist_ok=True)
# The public build has no development mode or editor script loader.
guide=target/'guide-pages.js';text=guide.read_text(encoding='utf-8')
start=text.index("    if(new URLSearchParams(location.search).get('editor')==='1'){")
end=text.index('\n    }',start)+6
text=text[:start]+text[end:];guide.write_text(text,encoding='utf-8')
world=target/'world-map-system.js';text=world.read_text(encoding='utf-8').replace("!['editor','play'].some(key=>new URLSearchParams(location.search).get(key)==='1')","new URLSearchParams(location.search).get('play')!=='1'");world.write_text(text,encoding='utf-8')
(target/'.nojekyll').touch()
for path in target.rglob('*'):
 if not path.is_file() or path.suffix not in ['.html','.js','.css']:continue
 text=path.read_text(encoding='utf-8')
 for url in re.findall(r"assets/[A-Za-z0-9_.-]+",text):
  if not (target/url).is_file():raise RuntimeError('Missing asset: '+url)
assert not list(target.glob('*editor*'))
assert 'guide-editor.js' not in (target/'guide-pages.js').read_text(encoding='utf-8')
print('Pages build ready:',len(list(target.rglob('*'))),'entries; no editor routes.')
