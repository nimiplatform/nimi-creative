// Exercise the production-neutral route decision and the built HTML together.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { publicRoute } from './public-routing.mjs'
const read = (p) => fs.readFileSync('dist/' + p, 'utf8')
const routes = new Set(JSON.parse(read('routes.json')))
const exists = (path) => routes.has(path)
const origin = new URL(read('sitemap.xml').match(/<loc>([^<]+)/)[1]).origin
const indexed = new Set([...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]))
let redirects = 0
for (const path of routes) {
  const lang = path.slice(1, 3),
    key = path.slice(4, -1)
  const html = read(path.slice(1) + 'index.html')
  const canonical = origin + path
  assert.equal(indexed.has(canonical), key !== 'search', path)
  assert.ok(html.includes('rel="canonical" href="' + canonical + '"'), path)
  assert.ok(html.includes('property="og:url" content="' + canonical + '"'), path)
  for (const [prefix, code] of [
    ['zh', 'zh-CN'],
    ['en', 'en'],
  ]) {
    const pair = '/' + prefix + path.slice(3)
    assert.ok(
      exists(pair) && html.includes('hreflang="' + code + '" href="' + origin + pair + '"'),
      path,
    )
  }
  const image = html.match(/property="og:image" content="([^"]+)"/)?.[1]
  assert.ok(
    image && image.startsWith(origin + '/') && fs.existsSync('dist' + new URL(image).pathname),
    path,
  )
  assert.ok(html.includes('name="twitter:image" content="' + image + '"'), path)
  assert.equal(publicRoute(new URL(canonical), exists).type, 'page', path)
  for (const alias of [
    '/' + (key || 'index') + '.html?locale=' + lang,
    '/' + key + '?lang=' + lang,
    path + 'index.html',
  ]) {
    const input = new URL(alias, origin)
    input.searchParams.set('q', 'With spaces 与中文')
    const route = publicRoute(input, exists)
    assert.equal(route.type, 'redirect', alias)
    const next = new URL(route.location, origin)
    assert.equal(next.origin, origin)
    assert.equal(next.pathname, path, alias)
    assert.equal(next.searchParams.get('q'), 'With spaces 与中文')
    assert.equal(publicRoute(next, exists).type, 'page', alias)
    redirects++
  }
}
for (const url of indexed) assert.ok(url.startsWith(origin + '/') && exists(new URL(url).pathname), url)
for (const path of [
  '/login',
  '/register',
  '/account',
  '/account/apps/open-notebook',
  '/.well-known/nimi-apps',
  '/api/',
]) {
  const u = new URL(path + '?lang=en&q=test', origin)
  const before = u.href
  assert.equal(publicRoute(u, exists).type, 'service')
  assert.equal(u.href, before)
}
const searches = {}
for (const lang of ['zh', 'en']) {
  const template = read('_storefront/' + lang + '.tpl')
  for (const slot of ['name', 'summary', 'cover', 'icon', 'desktop', 'web', 'versions', 'introduction', 'included', 'bundle', 'age', 'declaration', 'profiles']) {
    assert.ok(template.includes('data-store="' + slot + '"'), lang + ' missing storefront slot ' + slot)
  }
  assert.ok(template.includes('<script type="application/json" id="store-product"></script>'))
  assert.ok(![...routes].some(path => path.startsWith('/' + lang + '/apps/') && path !== '/' + lang + '/apps/'))
  const entries = JSON.parse(read(lang + '/search.json'))
  assert.ok(!entries.some(item => item.path.startsWith('apps/')), 'Product search must use the live directory')
  for (const { path, group } of entries) {
    if (group === 'docs') {
      assert.match(path, /^@docs\/[a-z0-9/#-]*$/)
      continue
    } // test:docs resolves every chapter against the independent build.
    const [key, fragment] = path.split('#')
    const url = '/' + lang + '/' + (key ? key + '/' : '')
    assert.ok(exists(url), url)
    if (fragment) assert.ok(read(url.slice(1) + 'index.html').includes('id="' + fragment + '"'), path)
  }
  searches[lang] = entries.length
}
const exhibitFiles = fs.readdirSync('dist/exhibits')
assert.ok(exhibitFiles.length >= 3, 'Missing dist/exhibits chunks')
for (const file of exhibitFiles) {
  assert.match(
    file,
    /^[A-Za-z0-9_-]+-[A-Za-z0-9_-]{6,}\.js$/u,
    `Exhibit chunk in dist/exhibits must be content-hashed for immutable caching: ${file}`,
  )
}
const baseline = JSON.parse(fs.readFileSync('content/baseline.json', 'utf8'))
const releaseIndex = JSON.parse(fs.readFileSync('content/releases/index.json', 'utf8'))
assert.match(baseline.engineering || '', /^[0-9a-f]{40}$/u, 'baseline.json must record 40-hex engineering commit')
for (const lang of ['zh', 'en']) {
  const dlHtml = read(lang + '/download/index.html')
  assert.ok(dlHtml.includes('id="upgrade"') && dlHtml.includes('/guide/upgrade'), `${lang}/download missing #upgrade lifecycle link`)
  assert.ok(!/0\.3\.0|内置织羽|bundled Zhiyu/u.test(dlHtml), `${lang}/download re-introduced retired 0.3.0 migration copy`)
  if (!releaseIndex.withdrawn) {
    for (const check of Object.values(releaseIndex.checks || {})) {
      if (check?.sha256) assert.ok(dlHtml.includes(check.sha256), `${lang}/download missing installer SHA-256 ${check.sha256}`)
    }
  }
  const devHtml = read(lang + '/developers/index.html')
  assert.ok(devHtml.includes('pnpm dlx --package=@nimiplatform/app-tools@'), `${lang}/developers missing explicit --package= dlx call`)
  assert.ok(devHtml.includes('init --adopt --dry-run --json'), `${lang}/developers missing init --adopt --dry-run --json`)
  assert.ok(!/pnpm dlx @nimiplatform\/app-tools(?:@[^\s<"]+)?\s+nimi-app/u.test(devHtml), `${lang}/developers contains broken pnpm dlx syntax`)
  for (const ver of [baseline.tools?.['app-tools'], baseline.tools?.['nimi-coding']].filter(Boolean)) {
    assert.ok(devHtml.includes(ver), `${lang}/developers missing baseline tool version ${ver}`)
  }
}
const counts = { pages: routes.size, indexed: indexed.size, redirects, searches, exhibits: exhibitFiles.length }
console.log(counts)
fs.mkdirSync('output', { recursive: true })
fs.writeFileSync('output/contract.json', JSON.stringify(counts, null, 2))
