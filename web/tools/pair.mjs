import { chromium, webkit, firefox } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const origins = [
  (process.env.BASE_URL || 'http://localhost:4414').replace(/\/$/, ''),
  (process.env.DOCS_URL || 'http://localhost:4417').replace(/\/$/, ''),
]
const [web, docs] = origins
const failures = [],
  passed = []
for (const [name, engine] of Object.entries({ chromium, webkit, firefox })) {
  if (process.env.ENGINES && !process.env.ENGINES.split(',').includes(name)) continue
  const browser = await engine.launch(
    process.env.EXE ? { executablePath: process.env.EXE } : {},
  )
  try {
    for (const mobile of name === 'firefox' ? [false] : [false, true]) {
      const id = name + (mobile ? '-touch' : '-desktop')
      const p = await browser.newPage({
        viewport: mobile ? { width: 375, height: 815 } : { width: 1344, height: 874 },
        hasTouch: mobile,
        isMobile: mobile,
        acceptDownloads: true,
        colorScheme: mobile ? 'dark' : 'light',
        reducedMotion: 'reduce',
      })
      const issues = []
      await p.route('**/*', (route) => {
        const url = new URL(route.request().url())
        if (/^https?:/.test(url.protocol) && !origins.includes(url.origin)) {
          issues.push('offsite ' + url.host)
          return route.abort()
        }
        return route.continue()
      })
      p.on('pageerror', (e) => issues.push(e.message))
      p.on('response', (r) => {
        if (r.status() >= 400 && !r.url().includes('intentionally-missing'))
          issues.push([r.status(), r.url()])
      })
      await p.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', {
          value: { writeText: async (v) => (window.received = v) },
        })
      })
      p.setDefaultTimeout(7000)
      const first = (q) => p.locator(q).first()
      const press = (q) => first(q)[mobile ? 'tap' : 'click']()
      const go = async (url) => {
        await p.goto(url)
        await p.evaluate(() => document.fonts.ready)
      }
      const test = async (what, run) => {
        issues.length = 0
        try {
          await run()
          assert.deepEqual(issues, [])
          assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
          passed.push([id, what])
        } catch (e) {
          console.error('FAIL', id, what, p.url(), e.message.slice(0, 195))
          failures.push([id, what, p.url(), e.message.slice(0, 250)])
        }
      }
      await test('app → installer → book → translated product', async () => {
        await go(web + '/zh/apps/open-notebook/')
        await press('.product-header a[data-store="desktop"]')
        await p.waitForURL(web + '/zh/download/?app=open-notebook')
        await first('#return-app').waitFor()
        assert.match(await first('#return-app').innerText(), /Open Notebook/)
        await press('#setup a[href*="guide/install"]')
        await p.waitForURL(docs + '/zh/guide/install')
        await press('.inline-language')
        await p.waitForURL(docs + '/guide/install')
      })
      await test('guest access and named workspace', async () => {
        await go(web + '/en/apps/?platform=guest#browse')
        const expected = Object.entries(JSON.parse(fs.readFileSync('content/editions.json')))
          .filter(([, item]) => item.access === 'guest-preview' && item.verified)
          .map(([slug]) => slug).sort()
        const cards = p.locator('.app-card:visible')
        await cards.first().waitFor()
        for (let offset = 18; offset < expected.length; offset += 18) {
          await press('[data-load-page]')
          await cards.nth(offset).waitFor()
        }
        assert.deepEqual((await cards.evaluateAll(all => all.map(card => card.dataset.id))).sort(), expected)
        assert.equal(await p.locator('[data-load-page]').isVisible(), false)
        await press('#app-note-gen a')
        await first('.product-header').waitFor()
        const guest = first('.product-header a[href="https://note-gen.nimi.xyz/"]')
        assert.match(await guest.getAttribute('rel'), /noopener/)
        assert.match(await guest.innerText(), /open web/i)
      })
      await test('model choice and account boundaries', async () => {
        await go(web + '/zh/platform/#switch')
        await press('.computer-row [data-compute=local]')
        await press('.decision-sheet header [data-compute=cloud]')
        assert.deepEqual(
          await p.locator('[data-computation]').evaluateAll((a) => a.map((n) => n.dataset.computeMode)),
          ['cloud', 'local'],
        )
        await press('#switch a[href*="guide/models"]')
        await p.waitForURL(docs + '/zh/guide/models')
        assert.match(await first('.vp-doc').innerText(), /没有独立显卡/)
        await go(web + '/zh/home/')
        assert.equal(
          new URL(await first('#real-home a[href*="/account"]').getAttribute('href')).origin,
          'https://nimi.ai',
        )
      })
      await test('find help in Chinese', async () => {
        await go(docs + '/zh/')
        await press('.book-search')
        await first('input:visible').fill('安装')
        await first('.VPLocalSearchBox a').waitFor()
        await press('.VPLocalSearchBox .clear-query')
        assert.equal(await first('#localsearch-input').inputValue(), '')
        assert.ok(await first('#localsearch-input').evaluate(input => document.activeElement === input))
        await first('input:visible').fill('独立显卡')
        await first('.VPLocalSearchBox a').waitFor()
        await p.keyboard.press('Enter')
        await p.waitForURL(docs + '/zh/guide/models#hardware')
        await press('.inline-language')
        await p.waitForURL(docs + '/guide/models#hardware')
        await first('#hardware').waitFor()
      })
      await test('read-only assessment, agent entry and fallback', async () => {
        await go(web + '/en/developers/#adapt')
        await press('[data-clipboard=instruction0]')
        await p.waitForFunction(() => window.received?.includes('docs.nimi.ai/agent'))
        assert.match(await p.evaluate(() => window.received), /without editing/)
        await press('#adapt a[href$="/agent"]')
        await p.waitForURL(docs + '/agent')
        const expectedAppTools = JSON.parse(fs.readFileSync('content/baseline.json', 'utf8')).tools['app-tools']
        assert.ok((await first('.vp-doc').innerText()).includes(expectedAppTools))
        await go(docs + '/zh/start/develop-with-ai#audit')
        await press('#audit ~ .nimi-prompt-box .nimi-prompt-copy')
        await p.waitForFunction(() => window.received?.includes('agent'))
        assert.match(await p.evaluate(() => window.received), /只读/)
        await go(docs + '/zh/intentionally-missing')
        await press('.lost-doc a')
        await p.waitForURL(docs + '/zh/')
        await first('.book-search').waitFor()
        await p.waitForLoadState('networkidle')
      })
      await test('upgrade and version checks', async () => {
        const tools = JSON.parse(fs.readFileSync('content/baseline.json', 'utf8')).tools
        await go(web + '/zh/download/#upgrade')
        assert.match(await first('#upgrade').textContent(), /保存工作|卸载/)
        assert.doesNotMatch(await first('#upgrade').textContent(), /0\.3\.0/)
        if (!(await first('#upgrade').evaluate((el) => el.open))) await press('#upgrade summary')
        await press('#upgrade a')
        await p.waitForURL(docs + '/zh/guide/upgrade')
        await p.waitForLoadState('networkidle')
        assert.doesNotMatch(await first('.vp-doc').innerText(), /0\.3\.0/)
        await go(docs + '/guide/versions')
        const versionsBody = await first('.vp-doc').innerText()
        assert.ok(versionsBody.includes(tools.sdk), 'Expected SDK version ' + tools.sdk)
        assert.ok(versionsBody.includes(tools['app-shell']), 'Expected App Shell version ' + tools['app-shell'])
      })
      console.log(id, passed.length, 'passed,', failures.length, 'failed')
      await p.close()
    }
  } finally {
    await browser.close()
  }
}
fs.writeFileSync(
  'output/pair-' + (process.env.ENGINES || 'all') + '.json',
  JSON.stringify({ passed, failures }, null, 2),
)
assert.equal(failures.length, 0)
