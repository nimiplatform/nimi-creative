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
        assert.equal(await p.locator('.bio-copy [data-i="link"]').count(), 0)
        await click('.locality')
        await awaitURL(/worlds\/whalebone-post/)
        assert.equal(await p.locator('.world-title [data-i="link"]').count(), 0)
        await click('.duo article:nth-child(2) .portrait-link')
        await awaitURL(/characters\/nora/)
        await check('h1', /Nora/)
        await p.goBack()
        await awaitURL(/worlds\/whalebone-post/)
        await click('.change-lang')
        await awaitURL(/zh\/worlds\/whalebone-post/)
        await check('h1', /鲸骨邮局/)
      })
      await test('search', async () => {
        for (const lang of ['zh', 'en']) {
          const zh = lang === 'zh'
          await go(lang + '/')
          await click('[data-finder]')
          await click('.finder [data-more]')
          const summary = '[data-index] .search-summary'
          const results = p.locator('[data-index] .results a:not(.line)')
          const more = '[data-index] .search-more'
          await wait(more)
          assert.equal(await text(summary), zh ? '常用入口与精选' : 'Quick links and highlights')
          const label = zh ? '显示更多' : 'Show more'
          assert.ok(await p.getByRole('button', { name: label, exact: true }).isVisible())
          assert.equal(await p.getByRole('button', { name: /^(显示全部|Show all)$/ }).count(), 0)
          assert.equal(await results.count(), 24)
          await click(more)
          assert.equal(await results.count(), 48)
          assert.doesNotMatch(await text(summary), /\d/)
          await click('[data-group=""]')
          assert.equal(await results.count(), 48)
          await click('[data-group="site"]')
          assert.doesNotMatch(await text(summary), /\d/)
          await click('[data-group=""]')
          assert.equal(await results.count(), 24)
          await p.fill('[data-index] input', 'Nimi')
          await p.locator(summary).filter({ hasText: /\d/ }).waitFor()
          const matches = await text(summary)
          assert.match(matches, zh ? /^(至少)?找到 \d+ 项相关结果$/ : /^(At least )?\d+ results$/)
          assert.equal(await results.count(), 24)
          await click(more)
          assert.equal(await text(summary), matches)
          assert.equal(await results.count(), 48)
          await p.fill('[data-index] input', 'zz-no-such-result-729')
          await p.locator(summary).filter({ hasText: zh ? /未找到/ : /No results/ }).waitFor()
          assert.equal(await results.count(), 0)
          assert.equal(await p.locator(more).isVisible(), false)
        }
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
      await test('catalog-filters', async () => {
        await go('zh/capabilities/')
        await p.fill('#list [name=q]', '图像向量')
        await click('[id="text.embed"] [data-cap-apps]')
        const chips = p.locator('.catalog-toolbar .query .catalog-chip')
        const search = p.locator('#app-query')
        const cards = p.locator('.app-card:visible')
        const matches = appFiles.filter((app) => app.capabilities?.includes('text.embed'))
        await cards.nth(matches.length - 1).waitFor()
        assert.equal(await cards.count(), matches.length)
        assert.equal(await chips.count(), 1)
        assert.equal(await chips.first().getAttribute('data-facet'), 'cap')
        assert.equal(await search.inputValue(), '')
        assert.equal(await search.getAttribute('placeholder'), '在结果中搜索应用')

        await search.fill('  NoteGen  ')
        await awaitURL((url) => url.searchParams.get('q') === 'NoteGen')
        await wait('#app-note-gen')
        assert.equal(await cards.count(), 1)
        await click('.more-filters')
        await click('[data-filter=platform] [data-value=guest]')
        await click('[data-filter=os] [data-value=windows]')
        await p.selectOption('[name=tag]', 'notes')
        await p.selectOption('[name=origin]', 'adapted')
        await wait('#app-note-gen')
        assert.equal(await chips.count(), 5)
        await click('.more-filters')
        await click('#app-note-gen > a')
        await click('.product-header .back')
        await awaitURL(/#app-note-gen$/)
        await wait('#app-note-gen')
        const applied = {
          platform: 'guest',
          os: 'windows',
          tag: 'notes',
          cap: 'text.embed',
          origin: 'adapted',
        }
        for (const [key, value] of Object.entries(applied)) {
          assert.equal(new URL(p.url()).searchParams.get(key), value)
          await wait('.query [data-facet="' + key + '"]')
        }
        assert.equal(await search.inputValue(), 'NoteGen')
        assert.equal(await cards.count(), 1)
        await click('.more-filters')
        await p.selectOption('[name=origin]', 'native')
        await wait('.empty')
        await check('[data-reset]', /撤销上一步/)
        await click('[data-reset]')
        await wait('#app-note-gen')
        assert.equal(await p.inputValue('[name=origin]'), 'adapted')
        await click('.query [data-facet=cap]')
        await wait('#app-note-gen')
        assert.equal(await chips.count(), 4)
        assert.equal(await p.inputValue('[name=cap]'), '')
        assert.equal(await search.inputValue(), 'NoteGen')
        await click('.catalog-clear')
        await wait('#app-note-gen')
        assert.equal(await chips.count(), 0)
        assert.equal(await search.inputValue(), 'NoteGen')
        assert.equal(await search.getAttribute('placeholder'), '搜索应用或用途')
        assert.equal(await cards.count(), 1)
        for (const key of Object.keys(applied)) assert.ok(!new URL(p.url()).searchParams.has(key))

        // A matching result alone won't reveal chips pushing the search field out of reach.
        await go('en/apps/?cap=text.embed&origin=adapted&sort=updated#browse')
        await wait('#app-note-gen')
        await click('.more-filters')
        assert.equal(await chips.count(), 2)
        await search.fill('NoteGen')
        await awaitURL((url) => url.searchParams.get('q') === 'NoteGen')
        await wait('#app-note-gen')
        assert.equal(await cards.count(), 1)
        assert.ok(
          await search.evaluate((input) => {
            const box = input.closest('.query').getBoundingClientRect()
            const field = input.getBoundingClientRect()
            return (
              field.width >= 150 &&
              field.left >= box.left &&
              field.right <= box.right &&
              document.documentElement.scrollWidth <= innerWidth
            )
          }),
        )
        await search.fill('')
        await click('[data-language]')
        await awaitURL((url) => url.pathname === '/zh/apps/' && !url.searchParams.has('q'))
        await wait('#app-open-notebook')
        assert.equal(await chips.count(), 2)
        assert.equal(await search.inputValue(), '')
        await search.fill('NoteGen')
        await click('[data-language]')
        await awaitURL((url) => url.pathname === '/en/apps/' && url.searchParams.get('q') === 'NoteGen')
        await wait('#app-note-gen')
        assert.equal(await chips.count(), 2)
        assert.equal(await cards.count(), 1)
      })
      await test('product-markdown', async () => {
        await go('zh/apps/')
        await p.fill('#app-query', 'Storybook')
        await click('#app-storybook > a')
        await awaitURL(/zh\/apps\/storybook\//)
        const intro = p.locator('[data-store="introduction"]')
        await check('[data-store="introduction"] h3', /^Storybook 使用指南$/)
        await check('[data-store="introduction"] hr + h4', /快速开始/)
        await check('[data-store="introduction"] ul li strong', /桌面版/)
        const web = intro.getByRole('link', { name: 'Storybook 网页版' })
        assert.equal(await web.getAttribute('href'), 'https://storybook.nimi.xyz/')
        assert.equal(await web.getAttribute('rel'), 'noopener noreferrer')
        assert.equal(await p.locator('h1').count(), 1)
        await click('#guide summary')
        await wait('#guide[open] .prose ul li strong')
        await click('#notes summary')
        await wait('#notes[open] .prose li')
        assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
        await click('.change-lang')
        await awaitURL(/en\/apps\/storybook\//)
        await check('[data-store="introduction"] h3', /^Storybook User Guide$/)
        await wait('[data-store="introduction"] code')

        await go('zh/apps/open-notebook/')
        await check('.product-header h1', /^Open Notebook$/)
        await check('[data-store="introduction"] > p:first-child', /^把文章、文档或访谈录音/)
        await check('[data-store="introduction"] h4', /^从第一份资料开始$/)
        await click('.change-lang')
        await awaitURL(/en\/apps\/open-notebook\//)
        await check('[data-store="introduction"] > p:first-child', /^Keep your sources/)
      })
      await test('compare', async () => {
        await go('zh/apps/')
        if (mobile) await click('[data-layout=grid]')
        await wait('[data-pick-mode]')
        await wait('#app-note-gen .quick')
        assert.equal(await p.locator('#app-note-gen [data-add]').isVisible(), false)
        assert.equal(await p.locator('#app-note-gen .app-meta > span').isVisible(), false)
        await check('#app-note-gen p', /Markdown/)
        await check('#app-meetily .edition-note', /仅桌面版/)
        await click('[data-pick-mode]')
        assert.equal(await p.locator('#app-note-gen .quick').isVisible(), false)
        await click('[data-add="note-gen"]')
        await wait('[data-add="note-gen"][aria-pressed=true]')
        await click('[data-add="open-notebook"]')
        await p.waitForFunction(() => document.querySelectorAll('[data-add][aria-pressed=true]').length === 2)
        await click('[data-pick-mode]')
        await wait('#app-note-gen .quick')
        assert.equal(await p.locator('.tray').isVisible(), false)
        await click('[data-layout=list]')
        await wait('#app-note-gen .app-meta > span')
        await wait('[data-add="note-gen"][aria-pressed=true]')
        await wait('.tray a')
        await click('[data-layout=grid]')
        await click('[data-pick-mode]')
        await click('#app-note-gen > a')
        await click('.product-header .back')
        await wait('#app-note-gen > a:focus')
        await wait('[data-add="note-gen"][aria-pressed=true]')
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
        const permissionsLink = '#install a[href="#permissions"]'
        await click(permissionsLink + ' [data-i="down"]')
        await awaitURL(/#permissions$/)
        await wait(permissionsLink + ' [data-i="right"]')
        await wait('#permissions[open] [data-store=profiles]')
        assert.ok(await p.locator('#permissions summary').evaluate((el) => {
          const rect = el.getBoundingClientRect()
          return rect.top >= 0 && rect.bottom <= innerHeight
        }))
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
        assert.match(await p.evaluate(() => window.testCopy), /summarizePassage\(selectedPassage/)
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
      await test('capabilities', async () => {
        await go('zh/platform/')
        await click('a[href="/zh/capabilities/#list"]')
        await wait('#list [name=q]')
        const results = p.locator('[data-item]:visible')
        const searchFor = async (term, expected) => {
          await p.fill('#list [name=q]', term)
          await wait('[data-item][id="' + expected + '"]:visible')
          assert.equal(await results.count(), 1, term)
        }
        await searchFor('video.transform', 'video.transform')
        assert.doesNotMatch(await results.locator('.cap-id').innerText(), /video\.transform/)
        await searchFor('扫描件', 'document.ocr')
        await click('[data-item]:visible .cap-id h2 a')
        await awaitURL(/#document\.ocr$/)
        await searchFor('OCR', 'document.ocr')
        assert.equal(new URL(p.url()).hash, '')
        await p.selectOption('[name=family]', 'image')
        await searchFor('图像向量', 'text.embed')
        await p.selectOption('[name=family]', 'text')
        assert.equal(await results.count(), 1)
        await p.selectOption('[name=family]', 'music')
        await click('[data-widen]')
        await wait('[id="text.embed"]:visible')
        assert.equal(await p.inputValue('[name=q]'), '图像向量')
        assert.equal(await results.count(), 1)
        await searchFor('Jev Search', 'text.decide')
        await check('[data-item]:visible .cap-uses', /Jev Search/)
        await searchFor('Framework', 'text.decide')
        assert.doesNotMatch(await results.innerText(), /演示任务|Framework/)
        await searchFor('阅读难度', 'text.decide')
        await check('[data-item]:visible .cap-match', /暂无应用.*阅读难度/)
        await click('[data-try="text.decide"]')
        const decision = p.frameLocator('.preview-dialog iframe').locator('[data-sample="text.decide"]')
        await decision.waitFor()
        assert.match(await decision.innerText(), /Jev Search[\s\S]*Framework/)
        await decision.locator('.nt-options button').last().click()
        assert.match(await decision.locator('output').innerText(), /94%/)
        await check('.preview-dialog [data-task-app]', /Jev Search/)
        await click('[data-back-to-list]')
        await p.locator('.preview-dialog').waitFor({ state: 'hidden' })
        assert.equal(await p.inputValue('[name=q]'), '阅读难度')
        assert.equal(await results.count(), 1)
        await click('[data-try="text.decide"]')
        await click('.preview-dialog [data-detail]')
        await awaitURL(/apps\/\?cap=text\.decide#browse/)
        await wait('.app-card:visible')
        await go('en/capabilities/')
        await searchFor('reading difficulty', 'text.decide')
        await check('[data-item]:visible .cap-match', /No listed app.*reading difficulty/)
        await searchFor('OCR', 'document.ocr')
        await searchFor('Nomic', 'text.embed')
        await click('[data-option="text.embed"]')
        await check('#model-drawer .model-lines', /nomic/i)
        await p.keyboard.press('Escape')
        await p.locator('#model-drawer').waitFor({ state: 'hidden' })
        await click('.filters .reset')
        await p.selectOption('[name=available]', 'no')
        await wait('.reserved-caps[open] [data-item]:visible')
        assert.equal(await p.locator('[data-cap-apps]:visible').count(), 0)
        assert.equal(await p.locator('.reserved-caps [data-try]:visible').count(), await results.count())
        assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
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
