"""Archive the independently built Docs site. Run after pnpm test."""
from pathlib import Path
import sys
import tarfile
import hashlib
root = Path(__file__).resolve().parents[1]
tag = sys.argv[1]
if not tag.replace('-', '').isalnum():
    raise SystemExit('Provide a release name')
if not (root/'docs/.vitepress/dist/versions.json').is_file():
    raise SystemExit('Run pnpm test')
target = root.parent/'.nimi/local/snapshots/docs' if (root.parent/'AGENTS.md').is_file() else root/'output'
target.mkdir(exist_ok=True,parents=True)
out = target/(tag+'.tar.gz')
def keep(info):
    if set(Path(info.name).parts) & {'node_modules','.DS_Store','__pycache__','cache','.npmrc','.env','.git','.nimi','.vite','.wrangler','output'}:
        return None
    if info.issym():
        raise ValueError('Unexpected symlink')
    return info
with tarfile.open(out,mode='x:gz',compresslevel=4) as tar:
    for name in ['README.md','CLOUDFLARE.md','wrangler.jsonc','.gitignore','docs','examples','package.json','pnpm-lock.yaml','pnpm-workspace.yaml','scripts','tools','source-basis.json','check.mjs','versions.json','proofs']:
        tar.add(root/name,arcname=name,filter=keep)
with out.open('rb') as data:
    digest=hashlib.file_digest(data,'sha256').hexdigest()
out.with_suffix('.gz.sha256').write_text(digest+'  '+out.name+'\n')
print(out.name,digest)
