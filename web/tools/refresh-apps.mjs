// Apply a matched public catalog and a separately reviewed set of anonymous web observations.
// Raw browser output is never copied into content. Availability is version-bound.
import fs from 'node:fs'
import { isDeepStrictEqual as same } from 'node:util'
import assert from 'node:assert/strict'
const [dir, review] = process.argv.slice(2)
if (!dir || !review) throw Error('Provide catalog folder and reviewed entry data')
const read = (f) => JSON.parse(fs.readFileSync(f + '.json'))
const batch = (f) => read(dir + '/' + f)
// A revision can change without changing a single record consumed by the website.
// Carry forward the original observation time, never extend a review by fetching the index.
const onlyRevision = review === '--same-content'
const { catalog, checked, results } = onlyRevision
  ? {
      catalog: batch('review').revision,
      checked: new Date().toISOString(),
      results: read('content/editions'),
    }
  : JSON.parse(fs.readFileSync(review))
const list = batch('index'),
  revision = batch('revision'),
  tags = batch('taxonomy')
const old = read('content/revision'),
  basis = read('content/baseline')
if (onlyRevision) {
  assert.deepEqual(revision.slugs, old.slugs, 'Review a new release set or ordering')
  assert.equal(revision.source, old.source)
  assert.deepEqual(tags.tags, read('content/taxonomy').tags, 'Review new taxonomy')
  assert.deepEqual(
    list.products.filter((x) => !x.blocked).map((x) => x.slug),
    old.slugs,
  )
  for (const slug of old.slugs) {
    assert.match(slug, /^[a-z0-9-]+$/)
    assert.ok(
      same(batch('apps/' + slug), read('content/apps/' + slug)),
      slug + ' changed. Review the new edition.',
    )
  }
}
assert.equal(catalog, revision.revision)
assert.equal(catalog, batch('review').revision)
assert.equal(catalog, tags.revision)
assert.equal(catalog, list.revision)
// A new listing needs a reviewed ID, media binding and editorial first task.
const guestTasks = read('content/guest-tasks')
const addresses = read('content/addresses').apps,
  art = read('content/media'),
  tasks = read('content/first-use')
assert.ok(
  old.slugs.every((s) => revision.slugs.includes(s)),
  'Review retirements and old addresses first',
)
assert.equal(revision.slugs.length, new Set(revision.slugs).size)
assert.ok(
  Date.parse(checked) <= Date.now() + 300000 && Date.parse(checked) > Date.now() - 86400000,
  'Review date',
)
const files = {},
  web = {},
  changes = {}
for (const slug of revision.slugs) {
  assert.match(slug, /^[a-z0-9-]+$/)
  const file = 'apps/' + slug
  const a = batch(file),
    oldApp = old.slugs.includes(slug) ? read('content/' + file) : null
  const item = list.products.find((x) => x.slug === slug)
  assert.ok(
    item &&
      !item.blocked &&
      !a.blocked &&
      a.slug === slug &&
      a.app_id === (oldApp?.app_id || Object.keys(addresses).find((k) => addresses[k] === slug)),
  )
  assert.ok(['published', 'storefront_only'].includes(a.detail_status))
  assert.equal(item.web?.version, a.web?.version)
  for (const k of [
    'active_revision',
    'pc_targets',
    'pc_target_releases',
    'distribution_modes',
    'publisher_id',
    'license',
    'repository',
  ])
    assert.ok(same(item[k], a[k]), slug + ' ' + k)
  if (oldApp)
    assert.ok(same(oldApp.storefront.media, a.storefront.media), slug + ' media needs separate import')
  else
    assert.ok(
      art.records[slug] && tasks[slug]?.length === 2 && addresses[a.app_id] === slug,
      slug + ' missing reviewed assets or addresses',
    )
  if (a.web) {
    const proof = results[slug]
    assert.equal(a.web.url, 'https://' + slug + '.nimi.xyz/')
    assert.ok(proof && proof.id === a.app_id && proof.version === a.web.version)
    assert.ok(['auth-required', 'guest-preview'].includes(proof.access))
    assert.ok(
      proof.mode === 'direct' || (proof.mode === 'pc-app-tunnel' && proof.access === 'auth-required'),
    )
    assert.ok(Array.isArray(proof.slots) && typeof proof.verified === 'boolean')
    if (proof.verified) {
      if (proof.access === 'guest-preview')
        assert.ok(
          Array.isArray(guestTasks[slug]?.description) &&
            guestTasks[slug].description.length === 2 &&
            guestTasks[slug].description.every((s) => typeof s === 'string' && s.trim()),
          slug + ' guest scope needs review',
        )
      assert.ok(proof.observation && proof.observation !== 'unavailable')
      assert.ok(
        Date.parse(proof.checked || checked) <= Date.now() + 300000 &&
          Date.parse(proof.checked || checked) > Date.now() - 30 * 86400000,
        slug + ' review expired',
      )
    }
    web[slug] = {
      id: a.app_id,
      version: a.web.version,
      verified: proof.verified,
      access: proof.access,
      mode: proof.mode,
      slots: proof.slots.map(({ slotId, capabilityContract, required, label }) => ({
        slotId,
        capabilityContract,
        required,
        label,
      })),
      shell: proof.shell,
      observation: proof.observation,
      checked: proof.checked || checked,
    }
  }
  if (a.web?.version !== oldApp?.web?.version || a.technical?.version !== oldApp?.technical?.version)
    changes[slug] = [a.technical?.version, a.web?.version]
  files[file] = a
}
console.log({
  catalog,
  changes,
  web: Object.keys(web).length,
  guests: Object.values(web).filter((v) => v.verified && v.access === 'guest-preview').length,
})
files.taxonomy = tags
files.editions = web
files.revision = revision
files.baseline = {
  ...basis,
  engineeringCatalog: basis.engineeringCatalog || basis.catalog,
  catalog,
  webChecked: onlyRevision ? basis.webChecked : checked,
}
if (process.argv.includes('--apply'))
  for (const [key, value] of Object.entries(files))
    fs.writeFileSync('content/' + key + '.json', JSON.stringify(value, null, 2) + '\n')
