// Review first. No execution or copying of tools from the incoming bundle.
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { isDeepStrictEqual as equal } from 'node:util'
import { verifyProductEnvelope, PRODUCT_TARGETS } from '../src/release/product-update-contract.mjs'
import { PRODUCT_UPDATE_POLICY as policy } from '../src/release/product-update-policy.mjs'
const source = process.argv[2]
if (!source) throw Error('Provide the directory containing latest.json')
const read = (f) => JSON.parse(fs.readFileSync(f))
const m = read(path.join(source, 'latest.json'))
const base = path.resolve(source, m.snapshot)
assert.ok(
  base.startsWith(path.resolve(source, 'snapshots') + path.sep) && m.reviewed && m.publicVersions,
)
const hash = (b) => createHash('sha256').update(b).digest('hex')
const j = (file, digest) => {
  const buf = fs.readFileSync(path.join(base, file))
  if (digest) assert.equal(hash(buf), digest, file)
  return JSON.parse(buf)
}
const fact = (name) => {
  assert.ok(m.facts[name + '.json'])
  return j('facts/' + name + '.json', m.facts[name + '.json'])
}
const appSet = fact('apps'),
  index = fact('app-index'),
  home = fact('home'),
  models = fact('models')
assert.equal(m.storefrontRevision, appSet.home.revision)
assert.equal(m.channel, policy.channel)
assert.equal(home.inventory.status, 'VERIFIED')
assert.equal(m.version, home.targetVersion)
assert.equal(appSet.directory, 'https://nimi.ai/.well-known/nimi-apps')
const files = {},
  facts = {
    home: m.version,
    channel: m.channel,
    sourceRevision: m.productRevision,
    engineering: m.sourceRevision,
    asOf: m.generatedAt,
    catalog: m.storefrontRevision,
    tools: m.packages,
    inputs: m.facts,
  }
const date = m.generatedAt.slice(0, 10)
const inventory = {
  version: m.version,
  channel: 'Beta',
  asOf: date,
  withdrawn: false,
  sourceRevision: m.productRevision,
  checks: {},
}
for (const target of PRODUCT_TARGETS) {
  const feed = home.feeds.find((v) => v.channel === policy.channel && v.target === target)
  assert.equal(feed.status, 'VERIFIED')
  const r = await verifyProductEnvelope(feed.envelope)
  const asset = r.asset
  assert.equal(r.version, m.version)
  assert.equal(r.sourceRevision, m.productRevision)
  assert.equal(r.target, target)
  assert.equal(r.channel, policy.channel)
  const held = home.inventory.installers.find((v) => v.target === target)
  assert.equal(held.sha256, asset.sha256)
  assert.equal(held.url, asset.url)
  assert.equal(held.minimumOsVersion, r.compatibility.minimumOsVersion)
  assert.deepEqual(held.bundledApps, [], 'Review bundled applications')
  const key = target === 'macos-arm64' ? 'mac' : 'windows'
  const bytes = JSON.stringify(feed.envelope, null, 2) + '\n'
  inventory.checks[key] = { bytes: asset.size, manifestSHA256: hash(bytes), sha256: asset.sha256 }
  files['releases/nimi-update-' + target + '.json'] = bytes
}
files['releases/index.json'] = inventory
const old = read('content/revision.json')
const slugs = index.map((i) => i.slug)
assert.deepEqual(
  slugs,
  appSet.products.map((p) => p.detail.slug),
)
assert.equal(new Set(slugs).size, slugs.length)
const changes = {
  new: [],
  retired: old.slugs.filter((s) => !slugs.includes(s)),
  affected: {},
  held: [],
  review: [],
}
const editions = {}
for (const [n, x] of index.entries()) {
  const { detail: a, webEntry: w } = appSet.products[n],
    s = x.slug
  assert.match(s, /^[a-z0-9-]+$/)
  assert.equal(a.app_id, x.id)
  assert.ok(!a.blocked && !x.blocked)
  assert.equal(a.active_revision, x.revision)
  assert.equal(a.web?.url ?? null, x.hosted)
  assert.equal(a.web?.version ?? null, x.web)
  assert.equal(x.status, a.detail_status)
  for (const target of a.pc_targets)
    assert.equal(a.pc_target_releases[target].version, x.desktop[target].version)
  if (a.web) {
    assert.equal(a.web.url, 'https://' + s + '.nimi.xyz/')
    assert.ok(w && Array.isArray(w.slots))
    assert.equal(w.accessMode, x.access)
    assert.equal(w.mode, x.mode)
    assert.ok(['direct', 'pc-app-tunnel'].includes(w.mode))
    assert.ok(['guest-preview', 'auth-required'].includes(w.accessMode))
    if (w.mode === 'pc-app-tunnel') assert.equal(w.accessMode, 'auth-required')
    const published = w.status === 'VERIFIED' && x.journey === 'VERIFIED'
    if (!published) changes.held.push(s)
    editions[s] = {
      id: a.app_id,
      version: x.web,
      verified: published,
      access: w.accessMode,
      mode: w.mode,
      slots: w.slots,
      shell: w.shellVersion,
      observation: x.observed?.outcome || null,
      checked: x.observed?.to ?? w.observedAt,
    }
  }
  if (!old.slugs.includes(s)) changes.new.push(s)
  else {
    const oldData = read('content/apps/' + s + '.json')
    const keys = [...new Set([...Object.keys(a), ...Object.keys(oldData)])].filter(
      (k) => !equal(a[k], oldData[k]),
    )
    if (keys.length) changes.affected[s] = keys
    if (!equal(oldData.storefront.media, a.storefront.media)) changes.review.push(s + ' media')
  }
  files['apps/' + s + '.json'] = a
}
files['editions.json'] = editions
files['revision.json'] = { revision: m.storefrontRevision, slugs, date, source: appSet.directory }
files['taxonomy.json'] = { revision: m.storefrontRevision, tags: appSet.home.taxonomy.tags }
files['baseline.json'] = facts
assert.deepEqual(m.packages, j('docs-site/versions.json'))
const routes = {}
const entry = (id) => (routes[id] ??= { providers: [], models: [] })
for (const vendor of models.providers.filter((v) => v.runtime_plane === 'remote'))
  for (const id of vendor.capabilities) {
    const list = entry(id).providers
    if (!list.includes(vendor.provider)) list.push(vendor.provider)
  }
for (const model of models.local.models)
  for (const id of model.capabilities ?? []) {
    const list = entry(id).models
    if (!list.some((x) => x.name === model.model_id))
      list.push({ name: model.model_id, byo: !model.install, kind: model.install?.install_kind })
  }
files['model-options.json'] = { snapshot: date, routes }
const oldWeb = fs.existsSync('content/editions.json') ? read('content/editions.json') : {}
changes.web = [...new Set([...Object.keys(oldWeb), ...Object.keys(editions)])].filter(
  (k) => !equal(oldWeb[k], editions[k]),
)
console.log(
  JSON.stringify({
    version: m.version,
    revision: m.storefrontRevision,
    apps: slugs.length,
    changed: Object.keys(changes.affected).length,
    webChanges: changes.web.length,
    held: changes.held,
    needsReview: changes.review,
  }),
)
const approve = process.argv.includes('--apply')
if (!approve) {
  fs.mkdirSync('output', { recursive: true })
  fs.writeFileSync('output/impact.json', JSON.stringify(changes, null, 2))
  console.log('Review output/impact.json. Rerun with --apply only in a working copy.')
} else {
  const liveBasis = fs.existsSync('content/baseline.json')?read('content/baseline.json'):{}
  const reviewed = Date.parse(liveBasis.webChecked || liveBasis.asOf)
  if (reviewed > Date.parse(m.generatedAt))
    throw Error('A later public release is already reviewed. Stage and reconcile the newer facts first.')
  assert.equal(
    changes.review.length + changes.new.length + changes.retired.length,
    0,
    'Review media, stable addresses, new or withdrawn products before batch import',
  )
  for (const [name, v] of Object.entries(files)) {
    const bytes = typeof v === 'string' ? v : JSON.stringify(v, null, 2) + '\n'
    if (!fs.existsSync('content/' + name) || fs.readFileSync('content/' + name, 'utf8') !== bytes)
      fs.writeFileSync('content/' + name, bytes)
  }
}
