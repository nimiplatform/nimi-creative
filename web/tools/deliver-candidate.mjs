// Package a clean, self-verifying Public Web Candidate Bundle for Nimi main repository integration.
// Excludes creative sources (.blend, art/, proofs/, docs/, node_modules, output, local configs).
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { verifyProductEnvelope, PRODUCT_TARGETS } from '../src/release/product-update-contract.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const repo = path.resolve(root, '..')
const dist = path.join(root, 'dist')

const rawArgs = process.argv.slice(2)
const args = rawArgs[0] === '--' ? rawArgs.slice(1) : rawArgs
const tag = args[0] && !args[0].startsWith('--') ? args[0] : 'w0-baseline'
assert.match(tag, /^[a-z0-9][a-z0-9._-]*$/i, 'Use alphanumeric tag name')

const defaultOutRoot = fs.existsSync(path.join(repo, 'AGENTS.md'))
  ? path.join(repo, '.nimi/local/handoffs/web-docs-v1/candidates')
  : path.join(root, 'output/candidates')
const outIdx = args.indexOf('--out')
const outRoot = outIdx !== -1 ? path.resolve(args[outIdx + 1]) : defaultOutRoot

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex')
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
const bundleName = `web-${tag}`
const bundleDir = path.join(outRoot, bundleName)
fs.rmSync(bundleDir, { recursive: true, force: true })
fs.mkdirSync(path.join(bundleDir, 'dist'), { recursive: true })
fs.mkdirSync(path.join(bundleDir, 'adapter'), { recursive: true })

const files = []
function copyDir(srcDir, destDir, prefix) {
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
    if (entry.name === '.DS_Store') continue
    const srcPath = path.join(srcDir, entry.name)
    const destPath = path.join(destDir, entry.name)
    const relPath = prefix + '/' + entry.name
    if (entry.isDirectory()) {
      fs.mkdirSync(destPath, { recursive: true })
      copyDir(srcPath, destPath, relPath)
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath)
      const buf = fs.readFileSync(destPath)
      files.push({ path: relPath, bytes: buf.length, sha256: sha256(buf) })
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

const treeDigest = sha256(files.map((f) => `${f.sha256}  ${f.path}\n`).join(''))
const git = (args) => {
  try {
    return execFileSync('git', args, { cwd: repo, encoding: 'utf8' }).trim()
  } catch {
    return 'unknown'
  }
}

const baseline = readJson(path.join(root, 'content/baseline.json'))
const revision = readJson(path.join(root, 'content/revision.json'))
const routes = readJson(path.join(dist, 'routes.json'))

const manifest = {
  schema: 'nimi-web-public-candidate/v1',
  tag,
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
    totalBytes: files.reduce((n, f) => n + f.bytes, 0),
    treeSha256: treeDigest,
  },
}

fs.writeFileSync(path.join(bundleDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n')
fs.writeFileSync(path.join(bundleDir, 'files.json'), JSON.stringify(files, null, 2) + '\n')
fs.writeFileSync(
  path.join(bundleDir, 'SHA256SUMS'),
  files.map((f) => `${f.sha256}  ${f.path}`).join('\n') + '\n',
)

const standaloneVerifier = `// Zero-dependency standalone verifier for the Nimi Web Public Candidate Bundle.
// Run inside the extracted bundle directory: node verify.mjs
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { portal } from './adapter/portal.mjs'

const sha256 = (b) => createHash('sha256').update(b).digest('hex')
const manifest = JSON.parse(fs.readFileSync('manifest.json', 'utf8'))
const expected = JSON.parse(fs.readFileSync('files.json', 'utf8'))

// 1. Verify every file in dist/ and adapter/ matches files.json & treeSha256
const seen = []
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === '.DS_Store') continue
    const rel = path.posix.join(dir, e.name)
    if (e.isDirectory()) walk(rel)
    else if (e.isFile()) seen.push(rel)
  }
}
walk('dist')
walk('adapter')
seen.sort()

assert.deepEqual(seen, expected.map((f) => f.path), 'Candidate file inventory mismatch')
for (const item of expected) {
  const buf = fs.readFileSync(item.path)
  assert.equal(buf.length, item.bytes, 'Byte size mismatch: ' + item.path)
  assert.equal(sha256(buf), item.sha256, 'SHA-256 mismatch: ' + item.path)
}
const tree = sha256(expected.map((f) => f.sha256 + '  ' + f.path + '\\n').join(''))
assert.equal(tree, manifest.summary.treeSha256, 'Tree SHA-256 mismatch')

// 2. Verify adapter/portal.mjs + adapter/public-routing.mjs + dist/routes.json contract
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

const integrationDoc = `# Nimi Web Public Candidate Bundle (${tag}) — Main Repo Integration Guide

This bundle contains ONLY audited public static build outputs (\`dist/\`) and zero-dependency ESM routing adapters (\`adapter/\`). No Creative workspace tools, node_modules, Blender assets, or private credentials are required or included.

- **Target Origin**: \`https://nimi.ai\` (Account origin: \`https://nimi.ai\`, Docs origin: \`https://docs.nimi.ai\`)
- **Creative Git Commit**: \`${manifest.creativeSource.gitCommit}\`
- **Home Release Cohort**: \`${baseline.home} (${baseline.channel})\` · Product \`${baseline.sourceRevision}\` · Engineering \`${baseline.engineering}\`
- **Storefront Catalog Revision**: \`${revision.revision}\` (${revision.slugs.length} products)
- **Manuscripts Revision**: \`${manuscripts.revision}\` (Philosophy & Vision SHA-256 verified)
- **Canonical Bilingual Routes**: \`${routes.length}\`
- **Tree SHA-256**: \`${treeDigest}\`

## 1. Standalone Verification (Before Integration)

\`\`\`sh
node verify.mjs
shasum -a 256 -c SHA256SUMS
\`\`\`

## 2. Host Adapter Integration (\`adapter/portal.mjs\`)

Wire \`portal()\` in the \`nimi.ai\` production Worker / Pages Function before any SPA fallback:

\`\`\`js
import routes from './dist/routes.json' with { type: 'json' }
import { portal } from './adapter/portal.mjs'

const handlePortal = portal({
  paths: routes,
  // Upstream signed-in account/auth SPA & handlers (/login, /register, /account/*)
  account: (request) => handleAccountAndAuth(request),
  // Upstream Storefront v2 API (/.well-known/nimi-apps*)
  directory: (request) => handleStorefrontDirectory(request),
  // Static asset reader backed by ./dist (receives only public cache/range headers, never Cookie)
  assets: (key, init) => env.PUBLIC_ASSETS.fetch(new Request('https://nimi.ai' + key, init)),
  // Optional preferred language detector ("zh" | "en") for unprefixed paths without ?lang=
  language: (request) => resolvePreferredLocale(request),
  // Optional emergency path withdrawal list (returns HTTP 410)
  withdrawn: [],
})
\`\`\`

## 3. Critical Integration Invariants

1. **Service Priority Before Static Pages**: \`/login\`, \`/register\`, \`/account/*\` (including \`/account/connect\`, \`/account/runtime\`, \`/account/oauth/callback\`, \`/account/2fa\`, \`/account/recovery\`), and \`/.well-known/nimi-apps*\` MUST dispatch to main-repo handlers without stripping query parameters or cookies. \`/api/*\` returns \`404\` at the portal boundary.
2. **Do Not Apply Global \`X-Frame-Options: DENY\` Over \`/window.html\`**: Every public page uses \`X-Frame-Options: DENY\` and \`frame-ancestors 'none'\` EXCEPT \`/window.html\`, which MUST keep \`X-Frame-Options: SAMEORIGIN\` and \`frame-ancestors 'self'\` so on-demand local demo islands work. Remove or scope any legacy Cloudflare \`_headers\` rule that forces \`DENY\` on \`/*\`.
3. **No SPA \`200 index.html\` Fallback on Unknown Public URLs**: Missing public routes must return \`dist/404.html\` with HTTP \`404\`, while \`/account/*\` deep links continue to use the account SPA router.
4. **Domain Aliases vs Hosted App Subdomains**: Redirect \`www.nimi.ai\`, \`web.nimi.ai\`, \`nimi.xyz\`, and \`www.nimi.xyz\` (\`308\`) to \`https://nimi.ai\`, preserving path and query. NEVER redirect \`<app>.nimi.xyz\` hosted Web App subdomains.
5. **Release Order & Rollback**: Verify \`https://docs.nimi.ai\` routes are live before switching \`https://nimi.ai\`. Retain previous deployment's \`/experience-assets/*\` and \`/exhibits/*\` hashed chunks during rollout if gradual traffic shifting is used. Roll back by switching back to the previous verified candidate bundle after confirming no withdrawn installer or blocked app is reintroduced.
`
fs.writeFileSync(path.join(bundleDir, 'INTEGRATION.md'), integrationDoc)

const tarPath = path.join(outRoot, `${bundleName}.tar.gz`)
fs.rmSync(tarPath, { force: true })
execFileSync('tar', ['-czf', tarPath, '-C', outRoot, bundleName], { stdio: 'inherit' })
const tarDigest = sha256(fs.readFileSync(tarPath))
fs.writeFileSync(tarPath + '.sha256', `${tarDigest}  ${bundleName}.tar.gz\n`)

execFileSync(process.execPath, ['verify.mjs'], { cwd: bundleDir, stdio: 'inherit' })
console.log(JSON.stringify({ bundleDir, tarPath, tarSha256: tarDigest, treeSha256: treeDigest }, null, 2))
