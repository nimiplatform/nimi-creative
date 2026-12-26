// Exercise every ordered pair against raw release targets, independently of UI copy.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { desktopFit, desktopPlan, installerApp } from '../dist/desktop.js'
const read = (path) => JSON.parse(fs.readFileSync(path + '.json', 'utf8'))
const data = (lang, route, key) => {
  const html = fs.readFileSync('dist/' + lang + '/' + route + '/index.html', 'utf8')
  const source = html.match(new RegExp('<script[^>]+id="' + key + '"[^>]*>([^<]+)</script>'))
  assert(source, route + ' ' + key)
  return JSON.parse(source[1])
}
const targets = { mac: 'macos-aarch64', windows: 'windows-x86_64' }
const catalog = read('content/revision')
const editions = catalog.slugs.map((key) => read('content/apps/' + key))
const paths = read('content/addresses').apps
const eligible = editions.filter((a) => a.pc_targets.length)
const os = Object.keys(targets)
const released = (a, k) => a.pc_targets.some((t) => [targets[k], 'desktop-universal'].includes(t))
const checked = {}
for (const lang of ['zh', 'en']) {
  const cards = read('dist/' + lang + '/compare').apps
  assert.equal(data(lang, 'download', 'installer-data').apps, undefined)
  const installer = editions.map(a => installerApp(a, a.slug, lang))
  const fresh = { ...editions[0], slug: 'new-product', web: { access_mode: 'guest-preview', url: 'https://new-product.nimi.xyz/', client_id: 'new-client', version: '1.0.0' } }
  assert.equal(installerApp(fresh, fresh.slug, lang).guest, fresh.web.url)
  assert.equal(installerApp({ ...fresh, blocked: true }, fresh.slug, lang), null)
  assert.equal(installerApp({ ...fresh, web: null }, fresh.slug, lang).guest, null)
  assert.equal(installerApp({ ...fresh, detail_status: 'pending' }, fresh.slug, lang), null)
  assert.equal(installerApp({ ...fresh, sensitive_adult: true }, fresh.slug, lang).guest, null)
  const bundled = installerApp({ ...fresh, web: null, pc_target_releases: {},
    bundled_target: { min_host_version: '0.4.0', installers: [{ target: 'windows-amd64', version: '0.4.1' }] }
  }, fresh.slug, lang)
  assert.deepEqual(bundled.platforms, ['windows'])
  assert.equal(bundled.installers[0].version, '0.4.1')
  const picks = data(lang, 'home', 'pair-info').list
  assert.equal(picks.length, eligible.length)
  const app = (list, x) => list.find((a) => a.id === paths[x.app_id])
  let pairs = 0,
    limited = 0
  for (const a of editions) {
    const first = app(installer, a)
    assert(first)
    const expected = os.filter((k) => released(a, k))
    assert.deepEqual(desktopPlan(first).common, expected)
    assert.deepEqual(desktopFit([app(cards, a)]).common, expected)
    if (!expected.length) {
      assert.equal(app(picks, a), undefined)
      assert.equal(desktopPlan(first, app(installer, eligible[0])).selected.length, 0)
      assert.equal(desktopPlan(app(installer, eligible[0]), first).selected.length, 1)
      continue
    }
    assert.deepEqual(app(picks, a).need, [
      ...new Set(a.technical.ai_slots.filter((x) => x.required).map((x) => x.capability_contract)),
    ])
    for (const b of eligible) {
      if (a === b) continue
      const joint = os.filter((k) => released(a, k) && released(b, k))
      const second = app(installer, b)
      const plan = desktopPlan(first, second)
      assert.equal(plan.selected.length, 2)
      assert.deepEqual(plan.common, joint)
      for (const other of [picks, cards])
        assert.deepEqual(desktopFit([app(other, a), app(other, b)]).common, joint)
      for (const k of os)
        assert.deepEqual(
          plan.bySystem[k].missing.map((x) => x.id),
          [a, b].filter((x) => !released(x, k)).map((x) => paths[x.app_id]),
        )
      pairs++
      if (expected.length > joint.length) limited++
    }
  }
  checked[lang] = { desktop: eligible.length, pairs, firstOverstates: limited }
}
const mac = { id: 'm', platforms: ['web', 'mac'] },
  win = { id: 'w', platforms: ['web', 'windows'] }
assert.deepEqual(desktopPlan(mac, win).common, [])
assert.equal(desktopPlan(mac, mac).selected.length, 1)
console.log(checked)
fs.mkdirSync('output', { recursive: true })
fs.writeFileSync('output/desktop-check.json', JSON.stringify(checked, null, 2) + '\n')
