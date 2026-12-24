// Compare a candidate public snapshot with the edition currently used by both sites.
// Outputs work for editors. Never imports a record, advances a review clock or opens an app.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { isDeepStrictEqual as same } from 'node:util'
import { select, apps } from '../src/data.mjs'
import { activities } from '../src/activities.mjs'
const folder = process.argv[2]
assert(folder, 'Provide the directory from capture:catalog')
const read = (p) => JSON.parse(fs.readFileSync(p + '.json'))
const content = (p) => read('content/' + p)
const release = read(folder + '/index')
const listing = release.products.filter((a) => !a.blocked)
const old = content('revision')
assert.equal(release.revision, read(folder + '/review').revision)
assert.deepEqual(
  listing.map((a) => a.slug),
  read(folder + '/revision').slugs,
)
const info = fs.existsSync(folder + '/entry-review.json') ? read(folder + '/entry-review') : null
if (info) assert.equal(info.catalog, release.revision)
const guest = content('guest-tasks'),
  media = content('media'),
  entry = content('editions')
const tasks = content('first-use'),
  links = content('addresses').apps,
  demos = read('engine/preview-map').previews
select('zh')
const fingerprints = activities()
const report = {
  before: old.revision,
  candidate: release.revision,
  total: listing.length,
  taxonomy: !same(content('taxonomy').tags, read(folder + '/taxonomy').tags),
  newEntries: [],
  changes: [],
  removeOrBlock: old.slugs.filter((s) => !listing.some((a) => a.slug === s)),
  actions: {},
  unchanged: 0,
}
for (const item of listing) {
  const s = item.slug
  assert.match(s, /^[a-z0-9-]+$/)
  const a = read(folder + '/apps/' + s)
  assert.equal(item.app_id, a.app_id)
  assert.equal(item.web?.version, a.web?.version)
  const prior = old.slugs.includes(s) ? content('apps/' + s) : null
  const compatible = prior && prior.app_id === a.app_id
  const reasons = new Set()
  const review = (label) => reasons.add(label)
  if (!prior) report.newEntries.push(s)
  else if (!same(prior, a)) {
    report.changes.push({
      slug: s,
      fields: [...new Set([...Object.keys(prior), ...Object.keys(a)])].filter(
        (k) => !same(prior[k], a[k]),
      ),
    })
    review('detail-credit-terms-and-guide')
  } else report.unchanged++
  if ((prior && !compatible) || !links[a.app_id]) review('public-address')
  if (!media.records[s] || !prior || !same(prior.storefront.media, a.storefront.media))
    review('media-and-rights')
  if (tasks[s]?.length !== 2 || !compatible || !same(prior.distribution_modes, a.distribution_modes))
    review('first-task-zh-en')
  if (
    !same(prior?.pc_targets || [], a.pc_targets) ||
    !same(prior?.technical?.ai_slots, a.technical?.ai_slots)
  ) {
    review('installer-compare-reuse')
    if (['open-notebook', 'note-gen', 'meetily', 'odd-bureau', 'realm-persona-studio'].includes(s))
      review('home-example-and-handbook')
  }
  if (prior?.web && !a.web) review('remove-web-actions')
  if (a.web) {
    const candidate = info?.results[s]
    if (
      !candidate ||
      !candidate.verified ||
      !entry[s]?.verified ||
      candidate.version !== a.web.version ||
      !Number.isFinite(Date.parse(candidate.checked)) ||
      Date.parse(candidate.checked) + 30 * 86400000 <= Date.now()
    )
      review('browser-check')
    const guestReady =
      Array.isArray(guest[s]?.description) &&
      guest[s].description.length === 2 &&
      guest[s].description.every((line) => typeof line === 'string' && line.trim())
    if (candidate?.access === 'guest-preview' && (!guestReady || entry[s]?.access !== 'guest-preview'))
      review('guest-scope-zh-en')
  }
  if (!same(prior, a)) {
    if (demos[a.app_id]) review('demo-status-and-task')
    for (const task of fingerprints)
      if (task.options.some((o) => o.app.app_id === a.app_id)) review(task.path)
    if (apps.find((app) => app.app_id === a.app_id)?.guest) review('guest-actions')
  }
  if (reasons.size) report.actions[s] = [...reasons]
}
fs.writeFileSync(folder + '/impact.json', JSON.stringify(report, null, 2) + '\n')
console.log({
  total: report.total,
  added: report.newEntries.length,
  changed: report.changes.length,
  withdrawn: report.removeOrBlock.length,
  review: Object.keys(report.actions).length,
  taxonomy: report.taxonomy,
})
