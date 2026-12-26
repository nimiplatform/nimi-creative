// Release drills. Never change the checked-in publication data or the served build.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
fs.mkdirSync('output', { recursive: true })
const root = fs.mkdtempSync('output/edition-')
const get = (file) => fs.readFileSync(root + '/' + file, 'utf8')
const change = (file, fn) => {
  const data = JSON.parse(get(file))
  fn(data)
  fs.writeFileSync(root + '/' + file, JSON.stringify(data))
}
const build = (reason) => {
  const run = spawnSync(process.execPath, ['tools/build.mjs'], { cwd: root, encoding: 'utf8' })
  if (reason) {
    assert.notEqual(run.status, 0)
    assert.match(run.stderr, reason)
  } else assert.equal(run.status, 0, run.stderr)
}
const digest = () =>
  createHash('sha256')
    .update(
      ['zh/apps/index.html', 'en/apps/index.html', '_storefront/zh.tpl', '_storefront/en.tpl']
        .map((p) => get('dist/' + p))
        .join(''),
    )
    .digest('hex')
// Reopen the same local preview adapter after each editorial change.
const detailFor = (language, slug) => {
  const result = spawnSync(process.execPath, ['--input-type=module', '-e',
    "import { previewProduct } from './tools/preview-storefront.mjs'; process.stdout.write(previewProduct(...process.argv.slice(1)))",
    language, slug], { cwd: root, encoding: 'utf8' })
  assert.equal(result.status, 0, result.stderr)
  return result.stdout
}
const ok = []
try {
  for (const name of ['src', 'content', 'tools', 'engine/preview-map.json'])
    fs.cpSync(name, root + '/' + name, { recursive: true, dereference: true })
  for (const name of ['engine/apps', 'engine/dist', 'public'])
    fs.symlinkSync(path.resolve(name), root + '/' + name, process.platform === 'win32' ? 'junction' : 'dir')
  const app = 'content/apps/open-notebook.json'
  const target = 'https://open-notebook.nimi.xyz/'
  build()
  assert.ok(detailFor('zh', 'open-notebook').includes('href="' + target + '"'))
  const remove = 'io.github.nimiplatform.chatbox'
  change('engine/preview-map.json', (m) => delete m.previews[remove])
  for (const lang of ['zh', 'en']) {
    change('content/' + lang + '/connections.json', (a) => delete a.cast['tang-long'].demo)
    change('content/' + lang + '/portraits.json', (a) => a.reverse())
  }
  build()
  for (const lang of ['zh', 'en']) {
    const pub = 'dist/' + lang + '/'
    const detail = detailFor(lang, 'chatbox')
    assert.ok(detail.includes('https://chatbox.nimi.xyz/'))
    assert.ok(!detail.includes('data-try='))
    const registry = JSON.parse(get(pub + 'previews.json'))
    assert.ok(!registry[remove] && !registry['meet:tang-long'])
  }
  ok.push(
    'published edition without preview',
    'profile without chat',
    'portrait order independent of address',
  )
  change(app, (a) => {
    a.web = null
    a.distribution_modes = ['desktop']
  })
  build()
  for (const lang of ['zh', 'en']) {
    const html = detailFor(lang, 'open-notebook')
    assert.ok(html.includes('/download/?app=') && !html.includes('data-try='))
    assert.ok(!html.includes('href="' + target + '"') && !html.includes('data-home-return'))
    assert.equal(JSON.parse(html.match(/id="store-product">([^<]+)<\/script>/)[1]).web, null)
  }
  ok.push('withdraw web version only')
  change('content/editions.json', (e) => (e['note-gen'].verified = false))
  build()
  for (const lang of ['zh', 'en']) {
    const html = detailFor(lang, 'note-gen')
    assert.ok(html.includes('/download/?app=') && !html.includes('href="https://note-gen.nimi.xyz/'))
    assert.ok(!get('dist/' + lang + '/index.html').includes('https://note-gen.nimi.xyz/'))
  }
  ok.push('pause a guest action and retain desktop')
  change('content/editions.json', (e) => (e['note-gen'].verified = true))
  const guestFile = 'content/guest-tasks.json'
  const realDesc = JSON.parse(get(guestFile))['note-gen'].description
  change(guestFile, (d) => (d['note-gen'].description = ['', '']))
  build(/guest scope needs review/)
  change(guestFile, (d) => (d['note-gen'].description = realDesc))
  ok.push('reject empty guest description')
  // Verify same-catalog review-wave and refresh-apps drills pass without guest-task version locks.
  const waveDir = root + '/candidate-same'
  fs.mkdirSync(waveDir + '/apps', { recursive: true })
  const rev = JSON.parse(get('content/revision.json'))
  const tax = JSON.parse(get('content/taxonomy.json'))
  const eds = JSON.parse(get('content/editions.json'))
  const nowIso = new Date().toISOString()
  const products = rev.slugs.map((s) => {
    const appData = JSON.parse(get('content/apps/' + s + '.json'))
    fs.writeFileSync(waveDir + '/apps/' + s + '.json', JSON.stringify(appData))
    return appData
  })
  fs.writeFileSync(waveDir + '/index.json', JSON.stringify({ revision: rev.revision, products }))
  fs.writeFileSync(waveDir + '/revision.json', JSON.stringify(rev))
  fs.writeFileSync(waveDir + '/review.json', JSON.stringify({ revision: rev.revision }))
  fs.writeFileSync(waveDir + '/taxonomy.json', JSON.stringify(tax))
  const entryReview = {
    catalog: rev.revision,
    checked: nowIso,
    results: Object.fromEntries(
      Object.entries(eds).map(([k, v]) => [k, { ...v, checked: nowIso }]),
    ),
  }
  fs.writeFileSync(waveDir + '/entry-review.json', JSON.stringify(entryReview))
  const waveRun = spawnSync(process.execPath, ['tools/review-wave.mjs', 'candidate-same'], {
    cwd: root,
    encoding: 'utf8',
  })
  assert.equal(waveRun.status, 0, waveRun.stderr)
  const impact = JSON.parse(fs.readFileSync(waveDir + '/impact.json', 'utf8'))
  assert.deepEqual(impact.actions, {}, 'Same catalog should not require guest-scope review')
  const sameRun = spawnSync(
    process.execPath,
    ['tools/refresh-apps.mjs', 'candidate-same', '--same-content'],
    { cwd: root, encoding: 'utf8' },
  )
  assert.equal(sameRun.status, 0, sameRun.stderr)
  const refreshRun = spawnSync(
    process.execPath,
    ['tools/refresh-apps.mjs', 'candidate-same', 'candidate-same/entry-review.json'],
    { cwd: root, encoding: 'utf8' },
  )
  assert.equal(refreshRun.status, 0, refreshRun.stderr)
  ok.push('same-catalog review-wave and refresh-apps drills')
  const origReleases = JSON.parse(get('content/releases/index.json'))
  change('content/releases/index.json', (e) => {
    delete e.checks.windows
    e.withdrawn = false
  })
  build()
  for (const lang of ['zh', 'en']) {
    const dl = get('dist/' + lang + '/download/index.html')
    assert.ok(dl.includes('macos-arm64.pkg') && dl.includes('data-installer'))
    assert.ok(!dl.includes('windows-amd64.exe') && (dl.includes('暂未上架') || dl.includes('Unavailable')))
  }
  ok.push('withdraw single platform installer and keep sibling platform active')
  change('content/releases/index.json', (e) => {
    e.checks = {}
    e.withdrawn = false
  })
  build()
  for (const lang of ['zh', 'en']) {
    const dl = get('dist/' + lang + '/download/index.html')
    assert.ok(!dl.includes('data-installer href') && dl.includes('releases/tag/nimi%2Fv'))
  }
  ok.push('handle empty installer checks manifest cleanly')
  fs.writeFileSync(root + '/content/releases/index.json', JSON.stringify(origReleases))
  // Schema v2 handoff boundary guards: offline unqueried catalog/feeds, dirty worktree, inherited domain mismatch.
  const handoffDir = root + '/handoff-drill'
  const snapDir = handoffDir + '/snapshots/s1'
  fs.mkdirSync(snapDir + '/product', { recursive: true })
  fs.mkdirSync(snapDir + '/ecosystem', { recursive: true })
  fs.mkdirSync(snapDir + '/manuscripts', { recursive: true })
  fs.writeFileSync(snapDir + '/product/manifest.json', JSON.stringify({ domainDigest: 'd1' }))
  fs.writeFileSync(snapDir + '/product/home.json', JSON.stringify({ targetVersion: origReleases.version, offline: true, feeds: [] }))
  fs.writeFileSync(snapDir + '/ecosystem/manifest.json', JSON.stringify({ domainDigest: 'd2' }))
  fs.writeFileSync(snapDir + '/ecosystem/apps.json', JSON.stringify({ offline: true, home: { revision: 'OFFLINE_NOT_VERIFIED' }, products: [] }))
  fs.writeFileSync(snapDir + '/manuscripts/manifest.json', JSON.stringify({ domainDigest: 'm1', files: {} }))
  const baseLatest = {
    schema: 2,
    id: 's1',
    snapshot: 'snapshots/s1',
    offline: true,
    workingTreeModified: false,
    version: origReleases.version,
    channel: 'beta',
    productRevision: origReleases.sourceRevision,
    sourceRevision: 'e'.repeat(40),
    storefrontRevision: 'OFFLINE_NOT_VERIFIED',
    generatedAt: '2099-01-01T00:00:00Z',
    selectedDomains: ['product', 'ecosystem'],
    comparison: { retired: ['open-notebook'] },
    domains: {
      product: { manifest: 'product/manifest.json', domainDigest: 'd1' },
      ecosystem: { manifest: 'ecosystem/manifest.json', domainDigest: 'd2' },
      manuscripts: { manifest: 'manuscripts/manifest.json', domainDigest: 'm1' },
    },
  }
  fs.writeFileSync(handoffDir + '/latest.json', JSON.stringify(baseLatest))
  const offlineDry = spawnSync(process.execPath, ['tools/receive.mjs', 'handoff-drill'], { cwd: root, encoding: 'utf8' })
  assert.equal(offlineDry.status, 0, offlineDry.stderr)
  const offlineImpact = JSON.parse(get('output/impact.json'))
  assert.equal(offlineImpact.skippedDomains.product, 'offline-unqueried')
  assert.equal(offlineImpact.skippedDomains.ecosystem, 'offline-unqueried')
  assert.deepEqual(offlineImpact.retired, [])
  const offlineApply = spawnSync(process.execPath, ['tools/receive.mjs', 'handoff-drill', '--apply'], { cwd: root, encoding: 'utf8' })
  assert.notEqual(offlineApply.status, 0)
  assert.match(offlineApply.stderr, /Refusing to --apply an offline or unverified domain handoff/)
  fs.writeFileSync(
    handoffDir + '/latest.json',
    JSON.stringify({ ...baseLatest, offline: false, workingTreeModified: true, selectedDomains: ['manuscripts'] }),
  )
  const dirtyApply = spawnSync(process.execPath, ['tools/receive.mjs', 'handoff-drill', '--apply'], { cwd: root, encoding: 'utf8' })
  assert.notEqual(dirtyApply.status, 0)
  assert.match(dirtyApply.stderr, /workingTreeModified=true/)
  change('content/baseline.json', (b) => {
    b.domains = { ...(b.domains || {}), ecosystem: 'active-eco-digest' }
  })
  fs.writeFileSync(
    handoffDir + '/latest.json',
    JSON.stringify({
      ...baseLatest,
      offline: false,
      workingTreeModified: false,
      selectedDomains: ['manuscripts'],
      inheritedDomains: { ecosystem: { domainDigest: 'mismatched-eco-digest', inheritedFromSnapshotId: 's0' } },
    }),
  )
  const mismatchApply = spawnSync(process.execPath, ['tools/receive.mjs', 'handoff-drill', '--apply'], { cwd: root, encoding: 'utf8' })
  assert.notEqual(mismatchApply.status, 0)
  assert.match(mismatchApply.stderr, /Inherited domainDigest mismatch/)
  fs.rmSync(root + '/output/impact.json', { force: true })
  fs.rmSync(handoffDir, { recursive: true, force: true })
  ok.push('enforce schema v2 offline, dirty-source and inherited-domain handoff guards')
  change('content/releases/index.json', (e) => (e.withdrawn = true))
  build()
  assert.ok(!get('dist/zh/download/index.html').includes('data-installer href'))
  ok.push('suppress a withdrawn Home release')
  const retained = digest()
  change(app, (a) => (a.blocked = true))
  build(/Publication on hold/)
  assert.equal(retained, digest())
  ok.push('reject blocked application')
  change(app, (a) => (a.blocked = false))
  change('content/en/connections.json', (a) => (a.settings.d10.name = 'bad localized reference'))
  build(/Unpaired setting|localized world/)
  assert.equal(retained, digest())
  assert.ok(!fs.readdirSync(root + '/output').length)
  ok.push('reject inconsistent translation and retain last build')
  console.log(ok)
  fs.writeFileSync('output/lifecycle.json', JSON.stringify(ok, null, 2))
} finally {
  fs.rmSync(root, { recursive: true, force: true })
}
