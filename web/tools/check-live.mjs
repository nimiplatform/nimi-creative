// No cookies, account clients or installation. Only signed installer metadata is pinned by a Creative release.
import fs from 'node:fs'
import { isDeepStrictEqual as same } from 'node:util'
import assert from 'node:assert/strict'
import { release } from '../src/release.mjs'
import { PRODUCT_UPDATE_POLICY as policy } from '../src/release/product-update-policy.mjs'
import { verifyProductEnvelope, readBoundedResponse } from '../src/release/product-update-contract.mjs'
const json = (f) => JSON.parse(fs.readFileSync('content/' + f + '.json'))
const revision = json('revision')
const base = 'https://nimi.ai/.well-known/nimi-apps'
const reportDriftOnly = process.argv.includes('--report-drift')
const issues = [],
  versionDrift = [],
  report = {
    version: release.version,
    catalog: revision.revision,
    liveCatalog: null,
    checked: new Date().toISOString(),
    feeds: [],
    details: 0,
    versionDrift,
    issues,
  }
const endpoints = new Set()
async function get(url, max = 4 * 1024 * 1024) {
  if (![base, policy.endpoint].some((prefix) => url.startsWith(prefix)))
    throw Error('Unexpected public source')
  let problem
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await fetch(url, {
        cache: 'no-store',
        credentials: 'omit',
        redirect: 'error',
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(18000),
      })
      assert.equal(r.status, 200, url + ' HTTP ' + r.status)
      return JSON.parse(
        new TextDecoder('utf-8', { fatal: true }).decode(await readBoundedResponse(r, max)),
      )
    } catch (e) {
      problem = e
      if (e.name === 'AssertionError') throw e
    }
  }
  throw problem
}
async function installers() {
  assert.ok(release.available, 'Home metadata withdrawn or expired')
  await Promise.all(
    Object.values(release.platforms).map(async (item) => {
      const value = await verifyProductEnvelope(await get(item.metadata, policy.maximumMetadataBytes))
      assert.ok(
        value.version === release.version &&
          value.channel === policy.channel &&
          value.target === item.target &&
          value.sourceRevision === release.sourceRevision,
        'Home cohort changed',
      )
      assert.ok(
        same(value, await verifyProductEnvelope(json('releases/nimi-update-' + item.target))),
        item.target + ' release changed',
      )
      report.feeds.push(item.target)
    }),
  )
}
async function directory() {
  const checkHome = async () => {
    const latest = await get(base + '/home')
    report.liveCatalog = latest.revision
    return latest.revision
  }
  const activeRev = await checkHome()
  let cursor
  const listing = new Map()
  do {
    const location = base + '?limit=50' + (cursor ? '&after=' + encodeURIComponent(cursor) : '')
    assert.ok(!endpoints.has(location) && endpoints.size < 100, 'Repeated cursor')
    endpoints.add(location)
    const batch = await get(location, 12 * 1024 * 1024)
    assert.equal(batch.schema_version, 2)
    assert.equal(batch.revision, activeRev)
    for (const entry of batch.products) {
      assert.ok(!listing.has(entry.slug))
      if (!entry.blocked) listing.set(entry.slug, entry)
    }
    cursor = batch.next
  } while (cursor)
  if (reportDriftOnly) {
    const liveSlugs = [...listing.keys()].sort()
    const storedSlugs = revision.slugs.slice().sort()
    for (const s of liveSlugs.filter((x) => !storedSlugs.includes(x))) {
      versionDrift.push({ slug: s, status: 'added-in-live', staticPc: null, livePc: listing.get(s).pc_target_releases, staticWeb: null, liveWeb: listing.get(s).web?.version ?? null })
    }
    for (const s of storedSlugs.filter((x) => !liveSlugs.includes(x))) {
      const stored = json('apps/' + s)
      versionDrift.push({ slug: s, status: 'withdrawn-from-live', staticPc: stored.pc_target_releases, livePc: null, staticWeb: stored.web?.version ?? null, liveWeb: null })
    }
    for (const s of storedSlugs.filter((x) => listing.has(x))) {
      const stored = json('apps/' + s)
      const card = listing.get(s)
      const pcSame = same(card.pc_target_releases, stored.pc_target_releases)
      const webSame = (card.web?.version ?? null) === (stored.web?.version ?? null)
      if (!pcSame || !webSame) {
        versionDrift.push({
          slug: s,
          status: 'version-updated',
          staticPc: Object.fromEntries(Object.entries(stored.pc_target_releases || {}).map(([t, v]) => [t, v.version])),
          livePc: Object.fromEntries(Object.entries(card.pc_target_releases || {}).map(([t, v]) => [t, v.version])),
          staticWeb: stored.web?.version ?? null,
          liveWeb: card.web?.version ?? null,
        })
      }
      report.details++
    }
    return
  }
}
const all = await Promise.allSettled(reportDriftOnly ? [installers(), directory()] : [installers()])
for (const r of all) if (r.status === 'rejected') issues.push(r.reason.message.slice(0, 220))
fs.mkdirSync('output', { recursive: true })
report.feeds.sort()
fs.writeFileSync('output/live.json', JSON.stringify(report, null, 2))
console.log({
  ...report,
  ...(reportDriftOnly ? { driftCount: versionDrift.length } : {}),
  issues: issues.slice(0, 3),
})
if (issues.length) process.exitCode = 1
