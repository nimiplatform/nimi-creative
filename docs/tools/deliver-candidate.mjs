// Package an immutable, cross-platform, sidecar-free Docs deployment candidate for Cloudflare Pages (`nimi-doc`).
// Separates transport archive digest (`tarSha256`) from deployment content tree digests (`distTreeSha256`).
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  computeColonTreeSha256,
  computeTreeSha256,
  createDeterministicTarGz,
  extractAndVerifyTarGz,
  sha256,
} from '../../tools/release-lib.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repo = path.resolve(root, '..');
const dist = path.join(root, 'docs/.vitepress/dist');

const rawArgs = process.argv.slice(2);
const args = rawArgs[0] === '--' ? rawArgs.slice(1) : rawArgs;
const rawTag = args[0] && !args[0].startsWith('--') ? args[0] : 'candidate';
const cleanTagSlug = rawTag.replace(/^docs\//u, '');
assert.match(cleanTagSlug, /^[a-z0-9][a-z0-9._-]*$/iu, `Invalid candidate tag name: ${rawTag}`);

const defaultOutRoot = fs.existsSync(path.join(repo, 'AGENTS.md'))
  ? path.join(repo, '.nimi/local/handoffs/web-docs-v1/candidates')
  : path.join(root, 'output/candidates');
const outIdx = args.indexOf('--out');
const outRoot = outIdx !== -1 ? path.resolve(args[outIdx + 1]) : defaultOutRoot;

execFileSync(process.execPath, [path.join(root, 'tools/verify-deploy.mjs'), '--dist', dist], {
  cwd: root,
  stdio: 'inherit',
});

const git = (gitArgs) => {
  try {
    return execFileSync('git', gitArgs, { cwd: repo, encoding: 'utf8' }).trim();
  } catch {
    return 'unknown';
  }
};

const bundleName = cleanTagSlug.startsWith('docs-') ? cleanTagSlug : `docs-${cleanTagSlug}`;
const bundleDir = path.join(outRoot, bundleName);
fs.rmSync(bundleDir, { recursive: true, force: true });
fs.mkdirSync(path.join(bundleDir, 'dist'), { recursive: true });

const files = [];
const distOnlyEntries = [];
function copyDir(srcDir, destDir, prefix) {
  for (const entry of fs
    .readdirSync(srcDir, { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
    if (entry.name === '.DS_Store' || entry.name.startsWith('._')) continue;
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    const st = fs.lstatSync(srcPath);
    assert.ok(!st.isSymbolicLink(), `Symlink forbidden in Docs dist: ${srcPath}`);
    const relPath = `${prefix}/${entry.name}`;
    if (st.isDirectory()) {
      fs.mkdirSync(destPath, { recursive: true });
      copyDir(srcPath, destPath, relPath);
    } else if (st.isFile()) {
      fs.copyFileSync(srcPath, destPath);
      const buf = fs.readFileSync(destPath);
      const digest = sha256(buf);
      files.push({ path: relPath, bytes: buf.length, sha256: digest });
      distOnlyEntries.push({ path: relPath.slice('dist/'.length), bytes: buf.length, sha256: digest });
    } else {
      assert.fail(`Special file forbidden in Docs dist: ${srcPath}`);
    }
  }
}

copyDir(dist, path.join(bundleDir, 'dist'), 'dist');
files.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
distOnlyEntries.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));

// Unified deployed dist/ content identity keeps the `dist/` prefix (`${sha256}  dist/${relPath}\n`),
// matching CF0/CF2 (`5ed909599eccd0af953d2997a7e6ab6be7c89f124fc0171fb1c346f6ce108d00` for W1 docs/v1.0.0).
const treeDigest = computeTreeSha256(files);
const distTreeSha256 = computeTreeSha256(files.filter((f) => f.path.startsWith('dist/')));
const distColonTreeSha256 = computeColonTreeSha256(distOnlyEntries);

const manuscripts = JSON.parse(fs.readFileSync(path.join(root, 'tools/manuscripts.json'), 'utf8'));
const versions = JSON.parse(fs.readFileSync(path.join(root, 'versions.json'), 'utf8'));
const basis = JSON.parse(fs.readFileSync(path.join(root, 'source-basis.json'), 'utf8'));
const distVersions = JSON.parse(fs.readFileSync(path.join(dist, 'versions.json'), 'utf8'));
const htmlCount = files.filter((f) => f.path.startsWith('dist/') && f.path.endsWith('.html') && f.path !== 'dist/404.html').length;

const manifest = {
  schema: 'nimi-docs-candidate/v2',
  tag: rawTag,
  bundleName,
  generatedAt: new Date().toISOString(),
  targetOrigin: 'https://docs.nimi.ai',
  pagesTarget: {
    projectName: 'nimi-doc',
    productionBranch: 'web',
    deployDirectory: 'dist',
  },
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
    distTreeSha256,
    distColonTreeSha256,
  },
};

fs.writeFileSync(path.join(bundleDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
fs.writeFileSync(path.join(bundleDir, 'files.json'), JSON.stringify(files, null, 2) + '\n');
fs.writeFileSync(
  path.join(bundleDir, 'SHA256SUMS'),
  files.map((f) => `${f.sha256}  ${f.path}`).join('\n') + '\n',
);

const standaloneVerifier = `// Standalone zero-dependency verifier for a Nimi Docs Cloudflare Pages candidate bundle.
// Rejects AppleDouble sidecars, .DS_Store, symlinks, undeclared files, and missing search chunks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const sha256 = (b) => createHash('sha256').update(b).digest('hex');
const manifest = JSON.parse(fs.readFileSync('manifest.json', 'utf8'));
const expected = JSON.parse(fs.readFileSync('files.json', 'utf8'));

const allowedRoot = new Set(['DEPLOY.md', 'SHA256SUMS', 'dist', 'files.json', 'manifest.json', 'verify.mjs']);
for (const entry of fs.readdirSync('.', { withFileTypes: true })) {
  assert.ok(!entry.name.startsWith('._') && entry.name !== '.DS_Store', 'Forbidden macOS metadata file: ' + entry.name);
  assert.ok(allowedRoot.has(entry.name), 'Undeclared root entry in Docs bundle: ' + entry.name);
  assert.ok(!fs.lstatSync(entry.name).isSymbolicLink(), 'Symlinks forbidden: ' + entry.name);
}

const seen = [];
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = path.posix.join(dir, e.name);
    assert.ok(!e.name.startsWith('._') && e.name !== '.DS_Store', 'Forbidden macOS metadata file: ' + rel);
    const st = fs.lstatSync(rel);
    assert.ok(!st.isSymbolicLink(), 'Symlinks forbidden: ' + rel);
    if (st.isDirectory()) walk(rel);
    else if (st.isFile()) seen.push(rel);
    else assert.fail('Special file forbidden: ' + rel);
  }
}
walk('dist');
seen.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

assert.deepEqual(seen, expected.map((f) => f.path), 'File inventory mismatch');
for (const item of expected) {
  const buf = fs.readFileSync(item.path);
  assert.equal(buf.length, item.bytes, 'Size mismatch: ' + item.path);
  assert.equal(sha256(buf), item.sha256, 'SHA-256 mismatch: ' + item.path);
}
const tree = sha256(expected.map((f) => f.sha256 + '  ' + f.path + '\\n').join(''));
assert.equal(tree, manifest.summary.treeSha256, 'Tree digest mismatch');
const distTree = sha256(
  expected
    .filter((f) => f.path.startsWith('dist/'))
    .map((f) => f.sha256 + '  ' + f.path + '\\n')
    .join(''),
);
assert.equal(distTree, manifest.summary.distTreeSha256, 'Deploy distTreeSha256 mismatch');
for (const lang of ['en', 'zh']) {
  assert.equal(
    seen.filter((p) => p.startsWith('dist/assets/chunks/' + lang + '.data.') && p.endsWith('.js')).length,
    1,
    'Missing search chunk for ' + lang,
  );
}
console.log('Verified Nimi Docs candidate:', manifest.tag, '(' + expected.length + ' files, distTree ' + manifest.summary.distTreeSha256.slice(0, 12) + '…)');
`;
fs.writeFileSync(path.join(bundleDir, 'verify.mjs'), standaloneVerifier);

const deployGuide = `# Nimi Docs Candidate Bundle (${rawTag})

- Target domain: \`https://docs.nimi.ai\`
- Cloudflare Pages project: \`nimi-doc\` (production branch: \`web\`, upload ONLY \`./dist\`)
- Creative commit: \`${manifest.creativeSource.gitCommit}\`
- Deploy \`dist/\` Tree SHA-256: \`${distTreeSha256}\` (colon format: \`${distColonTreeSha256}\`)
- Candidate Tree SHA-256: \`${treeDigest}\`
- Canonical HTML pages: \`${htmlCount}\`
- Machine Markdown documents: \`${distVersions.documents.length}\`

## 1. Verify Integrity Before Deployment

\`\`\`sh
node verify.mjs
shasum -a 256 -c SHA256SUMS
\`\`\`

## 2. Deploy Preview (Explicit Non-\`web\` Branch on Pages \`nimi-doc\`)

\`\`\`sh
WRANGLER_OUTPUT_FILE_PATH=/tmp/docs-preview.jsonl \\
npx wrangler@4.177.0 pages deploy ./dist \\
  --project-name nimi-doc \\
  --branch preview-${cleanTagSlug} \\
  --commit-hash ${manifest.creativeSource.gitCommit} \\
  --commit-message "${rawTag} preview tree ${distTreeSha256}" \\
  --commit-dirty=false
\`\`\`

## 3. Deploy Production (Protected \`docs-production\` Approval Required)

1. Run preflight against \`nimi-doc\` to record current \`canonical_deployment.id\` and check idempotency/conflicts.
2. Upload ONLY \`./dist\` to production branch \`web\` (never \`main\`, never Workers versions):
   \`\`\`sh
   WRANGLER_OUTPUT_FILE_PATH=/tmp/docs-production.jsonl \\
   npx wrangler@4.177.0 pages deploy ./dist \\
     --project-name nimi-doc \\
     --branch web \\
     --commit-hash ${manifest.creativeSource.gitCommit} \\
     --commit-message "${rawTag} tree ${distTreeSha256}" \\
     --commit-dirty=false
   \`\`\`
3. Verify both the fixed deployment URL (\`--expect-noindex\`) and \`https://docs.nimi.ai\` using \`tools/verify-deploy.mjs --dist ./dist\`.

## 4. Rollback

Roll back via Cloudflare Pages Deployment Rollback API (\`tools/pages-release.mjs rollback <PRODUCTION_DEPLOYMENT_UUID>\`) targeting a verified \`environment: "production"\` deployment UUID (never a preview UUID), or deploy an approved emergency restore bundle's \`./dist\` to \`--branch web\` if the old deployment aged out of Pages retention.
`;
fs.writeFileSync(path.join(bundleDir, 'DEPLOY.md'), deployGuide);

const tarPath = path.join(outRoot, `${bundleName}.tar.gz`);
fs.rmSync(tarPath, { force: true });
const packed = createDeterministicTarGz({
  sourceDir: bundleDir,
  wrapperName: bundleName,
  outTarGzPath: tarPath,
});
fs.writeFileSync(tarPath + '.sha256', `${packed.archiveSha256}  ${bundleName}.tar.gz\n`);
fs.writeFileSync(
  path.join(outRoot, `${bundleName}.manifest.json`),
  JSON.stringify(
    {
      schema: 'nimi-creative-docs-release-manifest/v1',
      repository: 'nimiplatform/nimi-creative',
      tag: rawTag,
      bundleName,
      sourceGitSha: manifest.creativeSource.gitCommit,
      archiveName: `${bundleName}.tar.gz`,
      archiveBytes: packed.archiveBytes,
      archiveSha256: packed.archiveSha256,
      candidateTreeSha256: treeDigest,
      distTreeSha256,
      distColonTreeSha256,
      totalDistFiles: files.length,
      canonicalHtmlPages: htmlCount,
      machineMarkdownDocuments: distVersions.documents.length,
      pagesProject: 'nimi-doc',
      productionBranch: 'web',
    },
    null,
    2,
  ) + '\n',
);

// Verify round-trip extraction in an isolated temp directory (proving zero sidecars & cross-platform safety)
const verifyTmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nimi-docs-cand-verify-'));
try {
  extractAndVerifyTarGz({
    tarGzPath: tarPath,
    destDir: verifyTmp,
    expectedWrapperName: bundleName,
    requireCleanMetadata: true,
  });
  execFileSync(process.execPath, ['verify.mjs'], {
    cwd: path.join(verifyTmp, bundleName),
    stdio: 'inherit',
  });
} finally {
  fs.rmSync(verifyTmp, { recursive: true, force: true });
}

console.log(
  JSON.stringify(
    {
      bundleDir,
      tarPath,
      tarSha256: packed.archiveSha256,
      treeSha256: treeDigest,
      distTreeSha256,
      distColonTreeSha256,
    },
    null,
    2,
  ),
);
