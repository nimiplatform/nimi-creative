"""Package Nimi Web, independently of the caller's working directory."""
import argparse
import hashlib
from pathlib import Path
import tarfile

ROOT = Path(__file__).resolve().parents[1]
repo = ROOT.parent
in_creative = ROOT.name == 'web' and (repo / 'AGENTS.md').is_file()
folder = repo / '.nimi/local/snapshots/web' if in_creative else ROOT / 'output/snapshots'

parser = argparse.ArgumentParser()
parser.add_argument('name', help='Unique archive name without the extension')
parser.add_argument('--source-only', action='store_true', help='Omit both dist directories')
args = parser.parse_args()
if not args.name.replace('-', '').isalnum():
    parser.error('Use letters, digits and hyphens')

names = ['.gitignore', '.prettierrc.json', 'README.md', 'package.json', 'package-lock.json',
         'wrangler.preview.jsonc', 'src', 'content', 'art', 'docs', 'proofs', 'public', 'tools', 'engine']
if not args.source_only:
    if not all((ROOT / file).is_file() for file in ['dist/index.html', 'engine/dist/window.html']):
        parser.error('Run npm run build first, or use --source-only')
    names.append('dist')


def keep(info):
    parts = Path(info.name).parts
    if set(parts) & {'node_modules', '.DS_Store', '__pycache__', '.cache', '.vite',
                     '.git', '.nimi', '.playwright-cli', '.ruff_cache', '.wrangler'}:
        return None
    if info.name.endswith(('.blend1', '.pyc')) or any(p.startswith('.env') for p in parts):
        return None
    if args.source_only and parts[:2] == ('engine', 'dist'):
        return None
    if info.issym():
        raise ValueError('Unexpected symlink ' + info.name)
    return info


folder.mkdir(mode=0o700, parents=True, exist_ok=True)
out = folder / (args.name + '.tar.gz')
sidecar = out.with_suffix('.gz.sha256')
if sidecar.exists() or out.exists():
    parser.error('Archive or checksum already exists. Choose a new name.')
with tarfile.open(out, mode='x:gz', compresslevel=3) as archive:
    for name in names:
        archive.add(ROOT / name, arcname=name, filter=keep)
digest = hashlib.sha256()
with out.open('rb') as stream:
    for block in iter(lambda: stream.read(1048576), b''):
        digest.update(block)
with sidecar.open('x', encoding='utf-8') as meta:
    meta.write(digest.hexdigest() + '  ' + out.name + '\n')
print(out, digest.hexdigest())
