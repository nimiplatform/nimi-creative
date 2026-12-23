// Summarize a completed review. Does not simulate, schedule or substitute for a run.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { baseline, select, people, worlds, apps, caps } from '../src/data.mjs'
import { release } from '../src/release.mjs'
const read = (name) => JSON.parse(fs.readFileSync('output/' + name + '.json'))
const previous = read('link-check')
select('en')
const external = fs
  .readFileSync('output/external.txt', 'utf8')
  .trim()
  .split('\n')
  .filter(
    (s) =>
      s.startsWith('https://') &&
      !['docs.nimi.ai', 'install.nimi.ai'].includes(new URL(s).host) &&
      !/^\/(account|login|register)(\/|$)/.test(new URL(s).pathname),
  )
const counts = {
  worlds: worlds.length,
  people: people.length,
  voices: people.filter((p) => p.voice).length,
  capabilities: Object.keys(caps).length,
  apps: apps.length,
  web: apps.filter((a) => a.canOpenWeb).length,
  guests: apps.filter((a) => a.guest).length,
}
const sources = Object.fromEntries(external.map((s) => [s, previous[s] || 'not checked']))
const data = {
  edition: 'Nimi Web and Docs · Continuity · Home ' + release.version + ' Beta',
  recorded: new Date().toISOString(),
  scope:
    'Public information, local experiences and isolated browser tasks. No private identity, installation, production connection or model invocation.',
  counts,
  baseline,
  sources,
}
for (const key of [
  'continuity-all',
  'live',
  'inspect',
  'contract',
  'docs-audit',
  'pair-all',
  'migration-chromium,webkit,firefox',
  'journeys-chromium-webkit',
  'journeys-firefox',
  'fidelity',
  'recovery',
  'handoff',
  'lifecycle',
  'axe',
  'performance',
  'snippets',
  'viewport',
]) {
  const v = read(key)
  for (const prop of ['issues', 'failures', 'fail', 'failed', 'errors', 'axeIssues'])
    if (v[prop]) assert.equal(v[prop].length, 0, key)
  data[key] = v
}
assert.equal(data.live.catalog, baseline.catalog)
assert.equal(data.live.details, apps.length)
assert.equal(data.live.feeds.length, 2)
assert.ok(data.fidelity.every((a) => a.match))
assert.equal(data.axe.length, 0)
const frames = Object.values(read('participate/screens'))
const layouts = read('lab/report')
const launches = read('participate/entries')
const insideActions = read('actions/result')
assert.ok(frames.every((i) => i.errors.length === 0 && i.wide <= 1))
assert.ok(layouts.every((a) => a.issues.length === 0 && a.overflow <= 1))
assert.ok(launches.every((a) => a.errors.length === 0))
assert.ok(insideActions.every((a) => !a.errors.length && a.changed))
assert.ok(data['continuity-all'].passed.length >= 26, 'Rehearse both sites and the offline copy')
data.demonstrations = {
  launches,
  insideActions,
  labLayouts: layouts.length,
  sampleFrames: frames.length,
}
data.axePages = (
  fs
    .readFileSync('tools/review.mjs', 'utf8')
    .split('const routes = [')[1]
    .split('\n]')[0]
    .match(/\n  '/g) || []
).length
console.log(
  counts,
  'axe',
  data.axePages,
  'HEAD',
  external.length,
  Object.values(sources).filter((v) => v !== '200').length,
  'review',
)
fs.writeFileSync('proofs/checks.json', JSON.stringify(data, null, 2) + '\n')
