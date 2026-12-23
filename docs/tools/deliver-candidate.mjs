// Package an immutable, self-verifying Docs deployment candidate into the handoff directory.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repo = path.resolve(root, '..');
const dist = path.join(root, 'docs/.vitepress/dist');

const rawArgs = process.argv.slice(2);
const args = rawArgs[0] === '--' ? rawArgs.slice(1) : rawArgs;
const tag = args[0] && !args[0].startsWith('--') ? args[0] : 'w0-baseline';
assert.match(tag, /^[a-z0-9][a-z0-9._-]*$/i, 'Use alphanumeric tag name');

const defaultOutRoot = fs.existsSync(path.join(repo, 'AGENTS.md'))
  ? path.join(repo, '.nimi/local/handoffs/web-docs-v1/candidates')
  : path.join(root, 'output/candidates');
const outIdx = args.indexOf('--out');
const outRoot = outIdx !== -1 ? path.resolve(args[outIdx + 1]) : defaultOutRoot;

execFileSync(process.execPath, [path.join(root, 'tools/verify-deploy.mjs')], {
  cwd: root,
  stdio: 'inherit',
});

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
const git = (args) => {
  try {
    return execFileSync('git', args, { cwd: repo, encoding: 'utf8' }).trim();
  } catch {
    return 'unknown';
  }
};

const bundleName = `docs-${tag}`;
const bundleDir = path.join(outRoot, bundleName);
fs.rmSync(bundleDir, { recursive: true, force: true });
fs.mkdirSync(path.join(bundleDir, 'dist'), { recursive: true });

const files = [];
function copyDir(srcDir, destDir, prefix) {
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
    if (entry.name === '.DS_Store') continue;
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    const relPath = prefix + '/' + entry.name;
    if (entry.isDirectory()) {
      fs.mkdirSync(destPath, { recursive: true });
      copyDir(srcPath, destPath, relPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
      const buf = fs.readFileSync(destPath);
      files.push({ path: relPath, bytes: buf.length, sha256: sha256(buf) });
    }
  }
}

copyDir(dist, path.join(bundleDir, 'dist'), 'dist');

const wranglerSrc = fs.readFileSync(path.join(root, 'wrangler.jsonc'), 'utf8').replaceAll(
  '"./docs/.vitepress/dist"',
  '"./dist"',
);
fs.writeFileSync(path.join(bundleDir, 'wrangler.jsonc'), wranglerSrc);
files.push({
  path: 'wrangler.jsonc',
  bytes: Buffer.byteLength(wranglerSrc),
  sha256: sha256(wranglerSrc),
});
files.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));

const treeDigest = sha256(files.map((f) => `${f.sha256}  ${f.path}\n`).join(''));
const manuscripts = JSON.parse(fs.readFileSync(path.join(root, 'tools/manuscripts.json'), 'utf8'));
const versions = JSON.parse(fs.readFileSync(path.join(root, 'versions.json'), 'utf8'));
const basis = JSON.parse(fs.readFileSync(path.join(root, 'source-basis.json'), 'utf8'));
const distVersions = JSON.parse(fs.readFileSync(path.join(dist, 'versions.json'), 'utf8'));
const htmlCount = files.filter((f) => f.path.startsWith('dist/') && f.path.endsWith('.html') && f.path !== 'dist/404.html').length;

const manifest = {
  schema: 'nimi-docs-candidate/v1',
  tag,
  generatedAt: new Date().toISOString(),
  targetOrigin: 'https://docs.nimi.ai',
  creativeSource: {
    gitCommit: git(['rev-parse', 'HEAD']),
    gitBranch: git(['rev-parse', '--abbrev-ref', 'HEAD']),
    scopedDirty: git(['status', '--porcelain', '--', 'docs']) !== '',
    nodeVersion: process.version,
  },
  inputs: {
    manuscripts,
    packages: versions,
    sourceBasisSchema: basis.schema || 1,
    sourceBasisCommit: basis.commit || basis.revision || null,
    sourceBasisSummary: basis.summary || null,
    sourceBasisMappedObjects: Object.keys(basis.objects || {}).length,
    impactedTopicsCount: (basis.impactedTopics || []).length,
  },
  summary: {
    totalFiles: files.length,
    totalBytes: files.reduce((n, f) => n + f.bytes, 0),
    canonicalHtmlPages: htmlCount,
    machineMarkdownDocuments: distVersions.documents.length,
    treeSha256: treeDigest,
  },
};

fs.writeFileSync(path.join(bundleDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
fs.writeFileSync(path.join(bundleDir, 'files.json'), JSON.stringify(files, null, 2) + '\n');
fs.writeFileSync(
  path.join(bundleDir, 'SHA256SUMS'),
  files.map((f) => `${f.sha256}  ${f.path}`).join('\n') + '\n',
);

const standaloneVerifier = `// Standalone zero-dependency verifier for a Nimi Docs release candidate bundle.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const sha256 = (b) => createHash('sha256').update(b).digest('hex');
const manifest = JSON.parse(fs.readFileSync('manifest.json', 'utf8'));
const expected = JSON.parse(fs.readFileSync('files.json', 'utf8'));

const seen = [];
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === '.DS_Store') continue;
    const rel = path.posix.join(dir, e.name);
    if (e.isDirectory()) walk(rel);
    else if (e.isFile()) seen.push(rel);
  }
}
walk('dist');
if (fs.existsSync('wrangler.jsonc')) seen.push('wrangler.jsonc');
seen.sort();

assert.deepEqual(seen, expected.map((f) => f.path), 'File inventory mismatch');
for (const item of expected) {
  const buf = fs.readFileSync(item.path);
  assert.equal(buf.length, item.bytes, 'Size mismatch: ' + item.path);
  assert.equal(sha256(buf), item.sha256, 'SHA-256 mismatch: ' + item.path);
}
const tree = sha256(expected.map((f) => f.sha256 + '  ' + f.path + '\\n').join(''));
assert.equal(tree, manifest.summary.treeSha256, 'Tree digest mismatch');
console.log('Verified Nimi Docs candidate:', manifest.tag, '(' + expected.length + ' files, tree ' + tree.slice(0, 12) + '…)');
`;
fs.writeFileSync(path.join(bundleDir, 'verify.mjs'), standaloneVerifier);

const deployGuide = `# Nimi Docs Candidate Bundle (${tag})

- Target domain: \`https://docs.nimi.ai\`
- Creative commit: \`${manifest.creativeSource.gitCommit}\`
- Tree SHA-256: \`${treeDigest}\`
- Canonical HTML pages: \`${htmlCount}\`
- Machine Markdown documents: \`${distVersions.documents.length}\`

## 1. Verify Integrity Before Deployment

\`\`\`sh
node verify.mjs
shasum -a 256 -c SHA256SUMS
\`\`\`

## 2. Deploy Preview (Isolated from Production)

\`\`\`sh
npx wrangler@4 versions upload --config wrangler.jsonc --env preview
\`\`\`

Then run live smoke checks from \`nimi-creative/docs\`:

\`\`\`sh
node tools/verify-deploy.mjs --url <PREVIEW_URL> --expect-noindex
\`\`\`

## 3. Promote Verified Version to Production

1. Upload immutable production version without immediate traffic switch:
   \`\`\`sh
   npx wrangler@4 versions upload --config wrangler.jsonc
   \`\`\`
2. Smoke-test the returned version preview URL, then promote that exact \`<VERSION_ID>\`:
   \`\`\`sh
   npx wrangler@4 versions deploy <VERSION_ID>@100% --config wrangler.jsonc -y
   node tools/verify-deploy.mjs --url https://docs.nimi.ai
   \`\`\`

*(If preflight confirmed \`docs.nimi.ai\` is hosted on an existing Cloudflare Pages project instead of Workers Static Assets, deploy \`./dist\` directly via \`npx wrangler@4 pages deploy ./dist --project-name <EXISTING_DOCS_PROJECT> --branch main\`.)*

## 4. Instant Rollback

\`\`\`sh
npx wrangler@4 rollback <PREVIOUS_APPROVED_VERSION_ID> --config wrangler.jsonc -y
\`\`\`
`;
fs.writeFileSync(path.join(bundleDir, 'DEPLOY.md'), deployGuide);

const tarPath = path.join(outRoot, `${bundleName}.tar.gz`);
fs.rmSync(tarPath, { force: true });
execFileSync('tar', ['-czf', tarPath, '-C', outRoot, bundleName], { stdio: 'inherit' });
const tarDigest = sha256(fs.readFileSync(tarPath));
fs.writeFileSync(tarPath + '.sha256', `${tarDigest}  ${bundleName}.tar.gz\n`);

execFileSync(process.execPath, ['verify.mjs'], { cwd: bundleDir, stdio: 'inherit' });
console.log(JSON.stringify({ bundleDir, tarPath, tarSha256: tarDigest, treeSha256: treeDigest }, null, 2));
