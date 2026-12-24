// Package a clean, cross-platform, sidecar-free Public Web Candidate Bundle for Nimi main repository integration.
// Excludes creative sources (.blend, art/, proofs/, docs/, node_modules, output, local configs, AppleDouble sidecars).
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { verifyProductEnvelope, PRODUCT_TARGETS } from '../src/release/product-update-contract.mjs'
import {
  computeTreeSha256,
  createDeterministicTarGz,
  extractAndVerifyTarGz,
  sha256,
} from '../../tools/release-lib.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const repo = path.resolve(root, '..')
const dist = path.join(root, 'dist')

const rawArgs = process.argv.slice(2)
const args = rawArgs[0] === '--' ? rawArgs.slice(1) : rawArgs
const rawTag = args[0] && !args[0].startsWith('--') ? args[0] : 'candidate'
const cleanTagSlug = rawTag.replace(/^web\//u, '')
assert.match(cleanTagSlug, /^[a-z0-9][a-z0-9._-]*$/iu, `Use alphanumeric tag name, got: ${rawTag}`)

const defaultOutRoot = fs.existsSync(path.join(repo, 'AGENTS.md'))
  ? path.join(repo, '.nimi/local/handoffs/web-docs-v1/candidates')
  : path.join(root, 'output/candidates')
const outIdx = args.indexOf('--out')
const outRoot = outIdx !== -1 ? path.resolve(args[outIdx + 1]) : defaultOutRoot

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'))

// 1. Validate dist was built for formal production origin https://nimi.ai and passes contract/portal tests
assert.ok(fs.existsSync(path.join(dist, 'routes.json')), 'Missing web/dist/routes.json — run npm run build first')
const sitemap = fs.readFileSync(path.join(dist, 'sitemap.xml'), 'utf8')
const builtOrigin = new URL(sitemap.match(/<loc>([^<]+)/)[1]).origin
assert.equal(builtOrigin, 'https://nimi.ai', `Candidate dist must be built for https://nimi.ai, got ${builtOrigin}`)
const homeHtml = fs.readFileSync(path.join(dist, 'zh/index.html'), 'utf8')
assert.ok(!homeHtml.includes('http://localhost:'), 'Candidate dist must not contain localhost origins')

execFileSync(process.execPath, [path.join(root, 'tools/public-contract.mjs')], { cwd: root, stdio: 'inherit' })
execFileSync(process.execPath, [path.join(root, 'tools/portal-check.mjs')], { cwd: root, stdio: 'inherit' })

// 2. Verify manuscripts and signed Home update envelopes
const manuscripts = readJson(path.join(root, 'content/manuscripts.json'))
for (const [key, expectedDigest] of Object.entries(manuscripts.sha256)) {
  const [lang, docId] = key.split('/')
  const srcBytes = fs.readFileSync(path.join(root, `content/${lang}/${docId}.md`))
  const distBytes = fs.readFileSync(path.join(dist, `texts/${lang}/${docId}.md`))
  assert.equal(sha256(srcBytes), expectedDigest, `Source manuscript digest mismatch: ${key}`)
  assert.equal(sha256(distBytes), expectedDigest, `Dist manuscript digest mismatch: ${key}`)
}

const releaseIndex = readJson(path.join(root, 'content/releases/index.json'))
const verifiedInstallers = {}
for (const target of PRODUCT_TARGETS) {
  const key = target === 'macos-arm64' ? 'mac' : 'windows'
  if (!releaseIndex.checks?.[key]) continue
  const envPath = path.join(root, `content/releases/nimi-update-${target}.json`)
  const raw = fs.readFileSync(envPath)
  const envelope = JSON.parse(raw)
  const verified = await verifyProductEnvelope(envelope)
  verifiedInstallers[target] = {
    version: verified.version,
    channel: verified.channel,
    sourceRevision: verified.sourceRevision,
    expiresAt: verified.expiresAt,
    installerUrl: verified.asset.url,
    installerBytes: verified.asset.size,
    installerSha256: verified.asset.sha256,
    envelopeSha256: sha256(raw),
  }
}

// 3. Assemble clean candidate directory (ONLY dist/ + adapter/ + metadata + standalone verifier + docs)
const bundleName = cleanTagSlug.startsWith('web-') ? cleanTagSlug : `web-${cleanTagSlug}`
const bundleDir = path.join(outRoot, bundleName)
fs.rmSync(bundleDir, { recursive: true, force: true })
fs.mkdirSync(path.join(bundleDir, 'dist'), { recursive: true })
fs.mkdirSync(path.join(bundleDir, 'adapter'), { recursive: true })

const files = []
const publicDistEntries = []
function copyDir(srcDir, destDir, prefix) {
  for (const entry of fs
    .readdirSync(srcDir, { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
    if (entry.name === '.DS_Store' || entry.name.startsWith('._')) continue
    const srcPath = path.join(srcDir, entry.name)
    const destPath = path.join(destDir, entry.name)
    const st = fs.lstatSync(srcPath)
    assert.ok(!st.isSymbolicLink(), `Symlink forbidden in Web dist: ${srcPath}`)
    const relPath = prefix + '/' + entry.name
    if (st.isDirectory()) {
      fs.mkdirSync(destPath, { recursive: true })
      copyDir(srcPath, destPath, relPath)
    } else if (st.isFile()) {
      fs.copyFileSync(srcPath, destPath)
      const buf = fs.readFileSync(destPath)
      const digest = sha256(buf)
      files.push({ path: relPath, bytes: buf.length, sha256: digest })
      publicDistEntries.push({ path: relPath.slice('dist/'.length), bytes: buf.length, sha256: digest })
    } else {
      assert.fail(`Special file forbidden in Web dist: ${srcPath}`)
    }
  }
}

copyDir(dist, path.join(bundleDir, 'dist'), 'dist')
for (const mod of ['public-routing.mjs', 'portal.mjs']) {
  const srcMod = path.join(root, 'tools', mod)
  const destMod = path.join(bundleDir, 'adapter', mod)
  fs.copyFileSync(srcMod, destMod)
  const buf = fs.readFileSync(destMod)
  files.push({ path: 'adapter/' + mod, bytes: buf.length, sha256: sha256(buf) })
}
files.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
publicDistEntries.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))

const treeDigest = computeTreeSha256(files)
const publicDistTreeSha256 = computeTreeSha256(publicDistEntries)
const routesBytes = fs.readFileSync(path.join(dist, 'routes.json'))
const routesSha256 = sha256(routesBytes)
const routes = JSON.parse(routesBytes.toString('utf8'))

const git = (gitArgs) => {
  try {
    return execFileSync('git', gitArgs, { cwd: repo, encoding: 'utf8' }).trim()
  } catch {
    return 'unknown'
  }
}

const baseline = readJson(path.join(root, 'content/baseline.json'))
assert.ok(
  !baseline.workingTreeModified,
  'Refusing to package a formal Web candidate from a dirty main-repo baseline (workingTreeModified=true)',
)
const revision = readJson(path.join(root, 'content/revision.json'))

const manifest = {
  schema: 'nimi-web-public-candidate/v1',
  tag: rawTag,
  bundleName,
  generatedAt: new Date().toISOString(),
  origins: {
    siteOrigin: 'https://nimi.ai',
    accountOrigin: 'https://nimi.ai',
    docsOrigin: 'https://docs.nimi.ai',
  },
  creativeSource: {
    gitCommit: git(['rev-parse', 'HEAD']),
    gitBranch: git(['rev-parse', '--abbrev-ref', 'HEAD']),
    scopedDirty: git(['status', '--porcelain', '--', 'web']) !== '',
    nodeVersion: process.version,
  },
  engineeringBasis: {
    handoffSchema: baseline.schema || 1,
    handoffSnapshotId: baseline.snapshotId || null,
    handoffDomainDigests: baseline.domains || null,
    homeVersion: baseline.home,
    channel: baseline.channel,
    productSourceRevision: baseline.sourceRevision,
    engineeringSourceRevision: baseline.engineering,
    engineeringHandoffAsOf: baseline.asOf,
    engineeringCatalogRevision: baseline.engineeringCatalog || baseline.catalog,
    publicStorefrontRevision: revision.revision,
    publicStorefrontCount: revision.slugs.length,
    webEditionsCheckedAt: baseline.webChecked || baseline.asOf,
    toolchainPackages: baseline.tools,
    handoffFactDigests: baseline.inputs,
    installers: {
      withdrawn: Boolean(releaseIndex.withdrawn),
      targets: verifiedInstallers,
    },
  },
  manuscripts: {
    revision: manuscripts.revision,
    sourceSnapshot: manuscripts.sourceSnapshot || null,
    sourceRevision: manuscripts.sourceRevision || null,
    domainDigest: manuscripts.domainDigest || null,
    motherPaths: manuscripts.motherPaths || null,
    sha256: manuscripts.sha256,
    distPaths: [
      '/texts/zh/philosophy.md',
      '/texts/en/philosophy.md',
      '/texts/zh/vision.md',
      '/texts/en/vision.md',
    ],
  },
  routingContract: {
    canonicalPagesCount: routes.length,
    routesManifest: 'dist/routes.json',
    routesSha256,
    adapterModules: ['adapter/public-routing.mjs', 'adapter/portal.mjs'],
    canonical308Aliases: ['www.nimi.ai', 'web.nimi.ai', 'nimi.xyz', 'www.nimi.xyz'],
    excludedSubdomains: '*.nimi.xyz (hosted apps must never be redirected to nimi.ai)',
    mainRepoServicePrefixes: ['/login', '/register', '/account', '/.well-known', '/api'],
    retired410Paths: ['/blueyard', '/blueyard.html', '/zh/blueyard', '/en/blueyard'],
    legacyExampleFallbacks: ['zhiyu', 'polyagent', 'vane', 'videolingo'],
    frameExceptionPath: '/window.html (X-Frame-Options: SAMEORIGIN; frame-ancestors \'self\')',
  },
  requiredMainRepoHandlers: {
    account: 'Async handler for /login, /register, /account and all subpaths (preserve headers, cookies, and /account/connect strict-origin Referrer-Policy)',
    directory: 'Async handler for /.well-known/nimi-apps* (preserve GET/HEAD, ETag, If-None-Match 304, CORS/cache semantics)',
    assets: 'Reader for dist/* static files supporting GET/HEAD, If-None-Match/If-Modified-Since (304), and Range/If-Range (206 for audio/video), receiving NO Cookie header',
    language: 'Optional language resolver (request => "zh" | "en"); defaults to "zh" when omitted',
    withdrawn: 'Optional string[] of newly withdrawn canonical paths to return HTTP 410 immediately at edge',
  },
  summary: {
    totalFiles: files.length,
    publicDistFiles: publicDistEntries.length,
    adapterFiles: 2,
    totalBytes: files.reduce((n, f) => n + f.bytes, 0),
    treeSha256: treeDigest,
    publicDistTreeSha256,
  },
}

fs.writeFileSync(path.join(bundleDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n')
fs.writeFileSync(path.join(bundleDir, 'files.json'), JSON.stringify(files, null, 2) + '\n')
fs.writeFileSync(
  path.join(bundleDir, 'SHA256SUMS'),
  files.map((f) => `${f.sha256}  ${f.path}`).join('\n') + '\n',
)

const standaloneVerifier = `// Zero-dependency standalone verifier for the Nimi Web Public Candidate Bundle.
// Rejects AppleDouble sidecars, .DS_Store, symlinks, undeclared files, and digest mismatches.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { portal } from './adapter/portal.mjs'

const sha256 = (b) => createHash('sha256').update(b).digest('hex')
const manifest = JSON.parse(fs.readFileSync('manifest.json', 'utf8'))
const expected = JSON.parse(fs.readFileSync('files.json', 'utf8'))

const allowedRoot = new Set(['INTEGRATION.md', 'SHA256SUMS', 'adapter', 'dist', 'files.json', 'manifest.json', 'verify.mjs'])
for (const entry of fs.readdirSync('.', { withFileTypes: true })) {
  assert.ok(!entry.name.startsWith('._') && entry.name !== '.DS_Store', 'Forbidden macOS metadata file at root: ' + entry.name)
  assert.ok(allowedRoot.has(entry.name), 'Undeclared root entry in bundle: ' + entry.name)
  assert.ok(!fs.lstatSync(entry.name).isSymbolicLink(), 'Symlinks are forbidden in bundle: ' + entry.name)
}

const seen = []
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = path.posix.join(dir, e.name)
    assert.ok(!e.name.startsWith('._') && e.name !== '.DS_Store', 'Forbidden macOS metadata file: ' + rel)
    const st = fs.lstatSync(rel)
    assert.ok(!st.isSymbolicLink(), 'Symlink forbidden: ' + rel)
    if (st.isDirectory()) walk(rel)
    else if (st.isFile()) seen.push(rel)
    else assert.fail('Special file forbidden: ' + rel)
  }
}
walk('dist')
walk('adapter')
seen.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))

assert.deepEqual(seen, expected.map((f) => f.path), 'Candidate file inventory mismatch')
for (const item of expected) {
  const buf = fs.readFileSync(item.path)
  assert.equal(buf.length, item.bytes, 'Byte size mismatch: ' + item.path)
  assert.equal(sha256(buf), item.sha256, 'SHA-256 mismatch: ' + item.path)
}
const tree = sha256(expected.map((f) => f.sha256 + '  ' + f.path + '\\n').join(''))
assert.equal(tree, manifest.summary.treeSha256, 'Tree SHA-256 mismatch')

const paths = JSON.parse(fs.readFileSync('dist/routes.json', 'utf8'))
assert.equal(paths.length, manifest.routingContract.canonicalPagesCount)
const serve = portal({
  paths,
  language: () => 'en',
  withdrawn: ['/zh/apps/archive/'],
  directory: (r) =>
    new Response(null, {
      status: r.headers.has('If-None-Match') ? 304 : 200,
      headers: { ETag: '"directory"' },
    }),
  account: (r) =>
    new Response(r.url, {
      headers: { 'Referrer-Policy': 'strict-origin', 'Cache-Control': 'no-store' },
    }),
  assets: (key, options) => {
    assert.equal(options.headers.has('Cookie'), false, 'Cookies must not leak to static asset reader')
    assert.ok(fs.existsSync('dist' + key), 'Missing dist asset: ' + key)
    return new Response(null, {
      status: options.headers.has('If-None-Match') ? 304 : options.headers.has('Range') ? 206 : 200,
    })
  },
})
const visit = (p, init = {}) => serve(new Request('https://nimi.ai' + p, init))
assert.equal((await visit('/')).headers.get('Location'), 'https://nimi.ai/en/')
assert.equal((await visit('/api/anything')).status, 404)
assert.equal((await visit('/account/connect')).headers.get('Referrer-Policy'), 'strict-origin')
assert.equal((await visit('/.well-known/nimi-apps', { headers: { 'If-None-Match': '"directory"' } })).status, 304)
assert.equal((await visit('/zh/apps/archive/')).status, 410)
assert.equal((await visit('/blueyard.html')).status, 410)
assert.equal((await serve(new Request('https://www.nimi.ai/terms.html?lang=en'))).headers.get('Location'), 'https://nimi.ai/terms.html?lang=en')
assert.equal((await serve(new Request('https://note-gen.nimi.xyz/'))).status, 404)
assert.equal((await visit('/zh/', { headers: { Cookie: 'session=secret' } })).headers.get('X-Frame-Options'), 'DENY')
assert.equal((await visit('/window.html')).headers.get('X-Frame-Options'), 'SAMEORIGIN')
assert.equal((await visit('/demo/explore/heguan-voice.mp3', { headers: { Range: 'bytes=1-5' } })).status, 206)

console.log('Verified Nimi Web Public Candidate:', manifest.tag, '(' + expected.length + ' files, ' + paths.length + ' routes, tree ' + tree.slice(0, 12) + '…)')
`
fs.writeFileSync(path.join(bundleDir, 'verify.mjs'), standaloneVerifier)

const integrationDoc = `# Nimi Web Public Candidate Bundle (${rawTag}) — Main Repo Integration Guide

This bundle contains ONLY audited public static build outputs (\`dist/\`) and zero-dependency ESM routing adapters (\`adapter/\`). No Creative workspace tools, node_modules, Blender assets, macOS sidecars, or private credentials are required or included.

- **Target Origin**: \`https://nimi.ai\` (Account origin: \`https://nimi.ai\`, Docs origin: \`https://docs.nimi.ai\`)
- **Creative Git Commit**: \`${manifest.creativeSource.gitCommit}\`
- **Home Release Cohort**: \`${baseline.home} (${baseline.channel})\` · Product \`${baseline.sourceRevision}\` · Engineering \`${baseline.engineering}\`
- **Storefront Catalog Revision**: \`${revision.revision}\` (${revision.slugs.length} products)
- **Manuscripts Revision**: \`${manuscripts.revision}\` (Philosophy & Vision SHA-256 verified)
- **Canonical Bilingual Routes**: \`${routes.length}\` (\`routes.json\` SHA-256 \`${routesSha256}\`)
- **Candidate Tree SHA-256**: \`${treeDigest}\` (Public \`dist/\` Tree SHA-256: \`${publicDistTreeSha256}\`)

## 1. Standalone Verification (Before Integration)

\`\`\`sh
node verify.mjs
shasum -a 256 -c SHA256SUMS
\`\`\`

## 2. Critical Integration Invariants

1. **Service Priority Before Static Pages**: \`/login\`, \`/register\`, \`/account/*\`, and \`/.well-known/nimi-apps*\` dispatch to main-repo handlers without stripping query parameters or cookies. \`/api/*\` returns \`404\` at the portal boundary.
2. **Preserve \`/window.html\` Same-Origin Framing**: Every public page uses \`X-Frame-Options: DENY\` and \`frame-ancestors 'none'\` EXCEPT \`/window.html\` (\`SAMEORIGIN\` / \`frame-ancestors 'self'\`).
3. **Immutable Hashed Chunks**: Both \`/experience-assets/*\` and \`/exhibits/*\` (including \`readers-<hash>.js\` and \`everyday-<hash>.js\`) use content-hashed filenames compatible with \`Cache-Control: public, max-age=31536000, immutable\`.
`
fs.writeFileSync(path.join(bundleDir, 'INTEGRATION.md'), integrationDoc)

const tarPath = path.join(outRoot, `${bundleName}.tar.gz`)
fs.rmSync(tarPath, { force: true })
const packed = createDeterministicTarGz({
  sourceDir: bundleDir,
  wrapperName: bundleName,
  outTarGzPath: tarPath,
})
fs.writeFileSync(tarPath + '.sha256', `${packed.archiveSha256}  ${bundleName}.tar.gz\n`)

const publicReleaseManifest = {
  schema: 'nimi-creative-web-release-manifest/v1',
  repository: 'nimiplatform/nimi-creative',
  tag: rawTag,
  bundleName,
  sourceGitSha: manifest.creativeSource.gitCommit,
  generatedAt: manifest.generatedAt,
  asset: {
    name: `${bundleName}.tar.gz`,
    bytes: packed.archiveBytes,
    sha256: packed.archiveSha256,
    checksumAsset: `${bundleName}.tar.gz.sha256`,
  },
  integrity: {
    candidateManifestSchema: 'nimi-web-public-candidate/v1',
    candidateTreeSha256: treeDigest,
    publicDistTreeSha256,
    routesSha256,
    canonicalRouteCount: routes.length,
    publicDistFileCount: publicDistEntries.length,
    adapterFileCount: 2,
    candidateTotalFileCount: files.length,
  },
  factsBasis: {
    channel: 'web-docs-v1',
    storefrontRevision: revision.revision,
    storefrontProductCount: revision.slugs.length,
    snapshotId: baseline.snapshotId || null,
    domainDigests: baseline.domains || null,
    homeVersion: baseline.home,
    homeChannel: baseline.channel,
    productSourceRevision: baseline.sourceRevision,
    mainSourceRevision: baseline.engineering,
    toolchainPackages: baseline.tools,
    manuscriptsSha256: manuscripts.sha256,
  },
}
fs.writeFileSync(
  path.join(outRoot, `${bundleName}.manifest.json`),
  JSON.stringify(publicReleaseManifest, null, 2) + '\n',
)

// Round-trip strict extraction verification in an isolated temp directory
const verifyTmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nimi-web-cand-verify-'))
try {
  extractAndVerifyTarGz({
    tarGzPath: tarPath,
    destDir: verifyTmp,
    expectedWrapperName: bundleName,
    requireCleanMetadata: true,
  })
  execFileSync(process.execPath, ['verify.mjs'], {
    cwd: path.join(verifyTmp, bundleName),
    stdio: 'inherit',
  })
} finally {
  fs.rmSync(verifyTmp, { recursive: true, force: true })
}

console.log(
  JSON.stringify(
    {
      bundleDir,
      tarPath,
      tarSha256: packed.archiveSha256,
      treeSha256: treeDigest,
      publicDistTreeSha256,
      routesSha256,
    },
    null,
    2,
  ),
)
