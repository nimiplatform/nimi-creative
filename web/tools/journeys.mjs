import { participate } from './participation.mjs'
import { chromium, webkit, firefox } from 'playwright'
import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
const base = process.env.BASE_URL || 'http://localhost:4414'
const slugs = JSON.parse(await fs.readFile('content/revision.json', 'utf8')).slugs
const appCount = slugs.length
const appFiles = await Promise.all(
  slugs.map(async (s) => JSON.parse(await fs.readFile(`content/apps/${s}.json`, 'utf8'))),
)
const isSensitive = (a) => {
  const sp = a.technical?.safety_profile || a.web?.safety_profile
  return (
    sp?.intended_audience === 'adult' &&
    Array.isArray(sp?.content_descriptors) &&
    sp.content_descriptors.some((d) => ['sexual-content', 'violence'].includes(d))
  )
}
const sensitiveSlugs = new Set(appFiles.filter(isSensitive).map((a) => a.slug))
const publicEditions = JSON.parse(await fs.readFile('content/editions.json', 'utf8'))
const accessibleWeb = Object.values(publicEditions).filter((e) => e.verified).length
const engines = { chromium, webkit, firefox }
await Promise.all(
  ['output/participate', 'output/playwright'].map((dir) => fs.mkdir(dir, { recursive: true })),
)
const fail = []
const records = []
for (const name of (process.env.ENGINES || 'chromium,webkit').split(',')) {
  const b = await engines[name].launch({
    timeout: 16000,
    ...(process.env.EXE ? { executablePath: process.env.EXE } : {}),
  })
  try {
    for (const mobile of name === 'firefox' ? [false] : [false, true]) {
      const p = await b.newPage({
        viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
        ...(mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}),
        reducedMotion: 'reduce',
        acceptDownloads: true,
      })
      p.setDefaultTimeout(7000)
      const events = []
      p.on('pageerror', (e) => events.push([p.url(), e.message]))
      p.on('response', (r) => {
        if (r.status() >= 400) events.push([p.url(), r.url(), r.status()])
      })
      p.on('request', (r) => {
        if (!r.url().startsWith(base) && !r.url().startsWith('blob:')) events.push(['remote', r.url()])
      })
      await p.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', {
          value: {
            writeText: async (x) => {
              window.testCopy = x
            },
          },
        })
      })
      const click = (sel) => p.locator(sel).first()[mobile ? 'tap' : 'click']()
      const go = async (path = '') => {
        await p.goto(base + '/' + path)
        await p.evaluate(() => document.fonts.ready)
      }
      const text = (sel) => p.locator(sel).first().innerText()
      const awaitURL = (pattern) => p.waitForURL(pattern)
      const check = async (sel, expected) => assert.match(await text(sel), expected)
      const wait = (sel) => p.locator(sel).first().waitFor()
      const test = async (label, fn) => {
        if (process.env.JOURNEY && label !== process.env.JOURNEY) return
        try {
          await fn()
          records.push([name, b.version(), mobile, label])
        } catch (e) {
          console.error(name, mobile, label, p.url(), e.message.slice(0, 560))
          await p
            .screenshot({ path: 'output/playwright/error-' + name + '-' + label + '.jpg' })
            .catch(() => {})
          fail.push([name, mobile, label, p.url(), e.message])
        }
      }
      await test('navigation', async () => {
        await go()
        await click('.face')
        await check('.tip', /欢迎/)
        await click('.dial')
        await click('.shift')
        assert.ok(await p.locator('body.night').count())
        await click('.shift')
        if (mobile) {
          await click('.menu')
          await wait('#menu a')
          await p.keyboard.press('Escape')
          assert.ok(!(await p.locator('#menu').isVisible()))
        }
        await click('.friend')
        await awaitURL(/characters\/heguan/)
        await click('.chat-box .actions button')
        await click('.chat-box .actions button')
        await check('.chat-box', /Home/)
        await click('.change-lang')
        await awaitURL(/en\/characters\/heguan/)
      })
      await test('find', async () => {
        await go('en/')
        if (mobile) await click('[data-finder]')
        else await p.keyboard.press('/')
        await wait('.finder input')
        await p.fill('.finder input', '闻溪')
        await p.keyboard.press('Enter')
        await awaitURL(/characters\/wen-xi/)
        await check('h1', /Wen Xi/)
        await p.locator('audio').evaluate((el) => (el.muted = true))
        await click('.voice')
        await p.waitForFunction(() => document.querySelector('audio').currentTime > 0)
        await click('.voice')
        await p.waitForFunction(() => document.querySelector('audio').paused)
        await click('.copy')
        assert.match(await p.evaluate(() => window.testCopy), /characters\/wen-xi/)
        await click('.locality')
        await awaitURL(/worlds\/whalebone-post/)
        await click('.duo article:nth-child(2) .portrait-link')
        await awaitURL(/characters\/nora/)
        await check('h1', /Nora/)
        await p.goBack()
        await awaitURL(/worlds\/whalebone-post/)
        await click('.change-lang')
        await awaitURL(/zh\/worlds\/whalebone-post/)
        await check('h1', /鲸骨邮局/)
      })
      await test('catalog', async () => {
        await go('zh/apps/')
        const defaultCap = Math.min(18, appCount)
        await p.locator('.app-card:visible').nth(defaultCap - 1).waitFor()
        assert.equal(await p.locator('.app-card:visible').count(), defaultCap)
        assert.equal(await p.locator('.app-card:visible').first().getAttribute('id'), 'app-open-notebook')
        assert.equal(await p.locator('[name=sensitive]').count(), 0)
        assert.equal(await p.locator('[data-load-page]').isVisible(), appCount > defaultCap)
        assert.equal(await p.locator('#conditions').isVisible(), false)
        assert.equal(await p.locator('[name=genre]').count(), 1)
        await wait('[data-layout=' + (mobile ? 'list' : 'grid') + '][aria-pressed=true]')
        // Search the full catalog before expanding pagination.
        await p.fill('[name=q]', 'SillyTavern')
        await p.waitForFunction(() => document.querySelectorAll('.app-card:not([hidden])').length === 1)
        assert.equal(await p.locator('#app-sillytavern').isVisible(), true)
        assert.equal(await p.locator('#app-sillytavern .age').count(), 1)
        await p.fill('[name=q]', '')
        await p.waitForFunction(
          (n) => document.querySelectorAll('.app-card:not([hidden])').length === n,
          defaultCap,
        )
        if (appCount > defaultCap) {
          for (let offset = 18; offset < appCount; offset += 18) {
            await click('[data-load-page]')
            await p.locator('.app-card:visible').nth(offset).waitFor()
          }
          await p.waitForFunction(
            (n) => document.querySelectorAll('.app-card:not([hidden])').length === n,
            appCount,
          )
          assert.equal(await p.locator('[data-load-page]').isVisible(), false)
        }
        assert.equal(await p.locator('#app-sillytavern').isVisible(), true)
        assert.equal(await p.locator('#app-sillytavern .age').count(), 1)
        assert.equal(
          await p.locator('#app-io-github-nimiplatform-ai-pose-gallery-zh').isVisible(),
          true,
        )
        assert.equal(
          await p.locator('#app-io-github-nimiplatform-ai-pose-gallery-zh .age').count(),
          1,
        )
        assert.equal(await p.locator('.app-card .age').count(), sensitiveSlugs.size)
        assert.equal(await p.locator('#app-parentos').isVisible(), true)
        assert.equal(await p.locator('#app-parentos .age').count(), 0)
        assert.equal(await p.locator('#app-inscape').isVisible(), true)
        assert.equal(await p.locator('#app-inscape .age').count(), 0)
        await click('#app-open-notebook > a')
        await click('.product-header .back')
        await p.waitForURL(/#app-open-notebook$/)
        await wait('#app-open-notebook')
        await click('.scene-pill[data-value=research-learning]')
        await click('.more-filters')
        if (await p.evaluate(() => CSS.supports('appearance', 'base-select'))) {
          await click('[name=tag]')
          await wait('[name=tag]:open')
          await p.keyboard.press('Escape')
          assert.equal(await p.locator('[name=tag]:open').count(), 0)
          assert.ok(await p.locator('#conditions').isVisible())
        }
        await click('[data-filter=os] [data-value=windows]')
        await click('.more-filters')
        await p.fill('[name=q]', '笔记')
        await wait('.catalog-suggest')
        await wait('#app-open-notebook')
        assert.equal(await p.locator('[name=tag]').inputValue(), '')
        await click('.catalog-suggest')
        await wait('#app-note-gen')
        assert.equal(await p.locator('[name=q]').inputValue(), '')
        assert.equal(await p.locator('[name=tag]').inputValue(), 'notes')
        assert.equal(await p.locator('.catalog-chip').count(), 2)
        await p.selectOption('[name=sort]', 'updated')
        await click('[data-layout=list]')
        await click('.catalog-clear')
        await wait('#app-open-notebook')
        assert.equal(await p.locator('#conditions').isVisible(), false)
        const params = new URL(p.url()).searchParams
        assert.equal(params.get('genre'), 'research-learning')
        assert.equal(params.get('sort'), 'updated')
        assert.equal(params.get('layout'), 'list')
        assert.ok(!params.has('os') && !params.has('tag'))
        await click('.scene-pill[data-value=""]')
        await p.selectOption('[name=sort]', '')
        await click('.more-filters')
        await click('[data-filter=platform] [data-value=web]')
        await click('.more-filters')
        const cards = p.locator('.app-card:visible')
        await cards.nth(Math.min(18, accessibleWeb) - 1).waitFor()
        for (let offset = 18; offset < accessibleWeb; offset += 18) {
          await click('[data-load-page]')
          await cards.nth(offset).waitFor()
        }
        assert.equal(await cards.count(), accessibleWeb)
        for (const [slug, entry] of Object.entries(publicEditions))
          assert.equal(await p.locator('#app-' + slug).isVisible(), entry.verified, slug)
        // A detail link can originate beyond the first page of results.
        const target = await cards.last().getAttribute('id')
        await click('#' + target + ' > a')
        await click('#install a[href="#permissions"]')
        await wait('#permissions[open]')
        await click('.change-lang')
        await awaitURL(/en\/apps\/[^/]+\/#permissions$/)
        await click('.product-header .back')
        await p.waitForURL((u) => u.hash === '#' + target)
        assert.equal(new URL(p.url()).searchParams.get('platform'), 'web')
        await p.waitForFunction((id) => {
          const rect = document.getElementById(id)?.getBoundingClientRect()
          return rect && rect.top >= 0 && rect.top < innerHeight
        }, target)
        await p.fill('[name=q]', 'abcxyz123')
        await wait('.empty')
        assert.equal(new URL(p.url()).hash, '#browse')
        await click('[data-reset]')
        await wait('#app-note-gen')
        assert.equal(new URL(p.url()).searchParams.get('platform'), 'web')
        assert.equal(await p.locator('[name=q]').inputValue(), '')
        await click('.catalog-chip')
        await cards.nth(defaultCap - 1).waitFor()
        assert.ok(!new URL(p.url()).searchParams.has('platform'))
      })
      await test('compare', async () => {
        await go('zh/apps/')
        await click('[data-add="note-gen"]')
        await click('[data-add="open-notebook"]')
        await p.waitForFunction(() => document.querySelectorAll('[data-add][aria-pressed=true]').length === 2)
        await click('.tray a')
        await awaitURL(/compare\/\?ids=/)
        await wait('.comparison article:visible')
        assert.equal(await p.locator('.comparison article:visible').count(), 2)
        await p.selectOption('[name=add]', 'deeptutor')
        await wait('[data-compare=deeptutor]:visible')
        await click('.change-lang')
        await awaitURL(/en\/compare\/\?ids=/)
        await wait('.comparison article:visible')
        assert.equal(await p.locator('.comparison article:visible').count(), 3)
        await click('.model-check summary')
        await click('.slot-options [value="text.generate"]')
        await check('.matches', /Selected capabilities cover required capabilities/)
        await click('[data-compare=deeptutor] button')
        assert.equal(await p.locator('.comparison article:visible').count(), 2)
        await click('[data-compare=open-notebook] .line')
        await awaitURL(/apps\/open-notebook/)
        await check('.product-intro h1', /Open Notebook/)
        await click('#install a[href="#permissions"]')
        await wait('#permissions[open] [data-store=profiles]')
        await click('.change-lang')
        await awaitURL(/zh\/apps\/open-notebook\/#permissions/)
        await wait('#permissions[open] [data-store=profiles]')
        await click('.product-intro a[data-store="desktop"]')
        await awaitURL(/download\/\?app=open-notebook/)
        await wait('#return-app')
        await check('#return-app', /Open Notebook/)
      })
      await test('read', async () => {
        await go('zh/philosophy/#p5')
        await wait('#p5')
        await click('[data-size]')
        await p.locator('#p5').scrollIntoViewIfNeeded()
        await click('#p5 a')
        assert.match(await p.evaluate(() => window.testCopy), /#p5/)
        await p.waitForTimeout(200)
        await click('.change-lang')
        await awaitURL(/en\/philosophy\/#p5/)
        await check('#p5', /Neutrality in coordinating shared infrastructure/)
        await go('zh/vision/')
        if (mobile) await click('.mobile-toc summary')
        await click((mobile ? '.mobile-toc' : '.margin') + ' [href="#chapter-6"]')
        await awaitURL(/#chapter-6/)
        await check('#chapter-6', /六、从今天出发/)
        assert.ok(await p.locator('#chapter-6').evaluate((h) => h.getBoundingClientRect().top >= 65))
        await go('en/works/bookshop/')
        await click('#part-2 summary')
        await click('.change-lang')
        await awaitURL(/zh\/works\/bookshop\/#part-2/)
        await wait('#part-2[open] p')
      })
      await test('draft', async () => {
        await go('zh/create/')
        await click('[data-tab="world"]')
        await p.locator('[data-pane="world"] input').fill('湾区邮局')
        await p.locator('[data-pane="world"] textarea').first().fill('test / <input> 这行不能离开页面。')
        await click('[data-pane=world] [data-print-text]')
        assert.match(await p.evaluate(() => window.testCopy), /这行不能/)
        const filePromise = p.waitForEvent('download', { timeout: 4000 }).catch(() => null)
        await click('[data-pane=world] [type=submit]')
        const f = await filePromise
        assert.ok(f)
        assert.match(await fs.readFile(await f.path(), 'utf8'), /湾区邮局/)
        assert.ok(!p.url().includes('test'))
        await go('en/developers/')
        await click('[data-tab="task2"]')
        await click('[data-clipboard="instruction2"]')
        assert.match(await p.evaluate(() => window.testCopy), /idea/)
        await click('[data-clipboard="sample"]')
        assert.match(await p.evaluate(() => window.testCopy), /summarizeNotes/)
      })
      await test('conditions', async () => {
        await go('zh/download/')
        await p.selectOption('[name=device]', 'phone')
        await check('.outcome', /手机/)
        await p.selectOption('[name=device]', 'windows')
        await p.selectOption('[name=version]', 'no')
        await check('.outcome', /低于/)
        await p.selectOption('[name=version]', 'yes')
        await check('.outcome', /符合/)
        await click('[name=offline]')
        await check('.outcome', /首次/)
        await go('zh/download/?app=voicestudio')
        await wait('#return-app a')
        await p.selectOption('[name=device]', 'mac')
        await p.selectOption('[name=version]', 'yes')
        await check('.outcome', /没有这个平台/)
        await go('en/platform/')
        await click('[data-route=cloud]')
        await click('[data-grant]')
        await check('.outcome', /this PDF/)
        await click('[data-grant]')
        await check('.outcome', /Revoked.*earlier translation/)
        await go('zh/home/')
        await click('[data-forget]')
        await check('.memory', /已删除/)
        await click('[data-restore]')
        await wait('.memory input')
        await go('zh/capabilities/')
        await p.fill('[name=q]', 'text.embed')
        await click('[data-item]:visible a[href*="apps/?cap="]')
        await awaitURL(/apps\/\?cap=text.embed/)
        await wait('.app-card:visible')
        assert.ok((await p.locator('.app-card:visible').count()) > 0)
      })
      await test('explore', async () => {
        await go('en/worlds/')
        assert.match(
          await p.locator('.feature:visible a').first().getAttribute('href'),
          /worlds\/whalebone-post/,
        )
        await click('[data-dir="1"]')
        assert.match(
          await p.locator('.feature:visible a').first().getAttribute('href'),
          /worlds\/carp-lanterns/,
        )
        await click('[data-dir="-1"]')
        await click('.feature:visible a')
        await awaitURL(/worlds\/whalebone-post/)
        await go('en/characters/?world=whalebone-post')
        assert.equal(await p.locator('.portrait-card:visible').count(), 2)
        await click('.change-lang')
        await awaitURL(/zh\/characters\/\?world=whalebone-post/)
        assert.equal(await p.locator('.portrait-card:visible').count(), 2)
        await go('zh/search/?q=Storybook')
        await wait('.results a')
        await click('.results a')
        await awaitURL(/apps\/storybook/)
      })
      await participate({ p, go, click, check, test, wait, awaitURL, mobile, name })
      if (events.length) fail.push([name, mobile, 'events', events])
      console.log(name, b.version(), mobile, records.length, 'finished', fail.length, 'failed')
      await p.close()
    }
  } finally {
    await b.close()
  }
}
await fs.writeFile(
  'output/journeys-' + (process.env.JOURNEY ? 'focused-' : '') +
    Object.keys(engines)
      .filter((k) => (process.env.ENGINES || 'chromium,webkit').includes(k))
      .join('-') +
    '.json',
  JSON.stringify({ records, fail }, null, 2),
)
assert.equal(fail.length, 0)
assert.ok(records.length, 'No journeys matched')
