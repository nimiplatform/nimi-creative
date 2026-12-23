"""Rebuild the SC pair after content changes. Run npm run build first."""
from fontTools import subset
from pathlib import Path
from html.parser import HTMLParser
root=Path(__file__).resolve().parents[1]
class Text(HTMLParser):
    def handle_data(self,data):
        chars.update(data)
chars=set()
parser=Text()
for f in (root/'dist/zh').rglob('index.html'):
    parser.feed(f.read_text())
for f in (root/'public').glob("*.js"):
    chars.update(f.read_text())
for f in (root/'engine/editorial').glob("*.ts*"):
    chars.update(f.read_text())
chars.update((root/'engine/apps/web/src/landing/content/landing-content.utopia.ts').read_text())
text=''.join(sorted(c for c in chars if 0x3000<=ord(c)<=0xffff))
for w in [500,900]:
    path=root/f"node_modules/@fontsource/noto-sans-sc/files/noto-sans-sc-chinese-simplified-{w}-normal.woff2"
    subset.main([str(path),'--text='+text,'--flavor=woff2','--output-file='+str(root/f'public/fonts/{w}.woff2')])

