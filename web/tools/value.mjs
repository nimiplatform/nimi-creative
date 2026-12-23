// Follow intent through the actual pages. Never log in or make off-site requests.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { chromium, webkit, firefox } from 'playwright'
const web = (process.env.BASE_URL || 'http://localhost:4414').replace(/\/$/, ''),
  docs = (process.env.DOCS_URL || 'http://localhost:4417').replace(/\/$/, '')
const log = [],
  failures = []
const guests = JSON.parse(fs.readFileSync('content/editions.json'))
for (const [engine, api] of Object.entries({ chromium, webkit, firefox })) {
  if (process.env.ENGINES && !process.env.ENGINES.split(',').includes(engine)) continue
  const b = await api.launch(
    engine === 'firefox' && process.env.EXE ? { executablePath: process.env.EXE } : {},
  )
  try {
    for (const mobile of engine === 'firefox' ? [false] : [false, true]) {
      const p = await b.newPage({
        viewport: mobile ? { width: 360, height: 775 } : { width: 1280, height: 860 },
        colorScheme: mobile ? 'dark' : 'light',
        hasTouch: mobile,
        isMobile: mobile,
        reducedMotion: 'reduce',
        acceptDownloads: true,
      })
      p.setDefaultTimeout(6500)
      const id = engine + (mobile ? '-touch' : '-desktop')
      const errors = []
      p.on('pageerror', (e) => errors.push(e.message))
      await p.route('**/*', (r) => {
        const u = new URL(r.request().url())
        if (!/^https?:/.test(u.protocol) || [web, docs].includes(u.origin)) return r.continue()
        errors.push(u.host)
        return r.abort()
      })
      const at = (s) => p.locator(s).first()
      const click = async (s) => at(s)[mobile ? 'tap' : 'click']()
      const go = async (path) => {
        await p.goto((path.startsWith('/') ? web : docs) + path.replace(/^d/, ''))
        await p.evaluate(() => document.fonts.ready)
      }
      const getText = async (trigger) => {
        const [file] = await Promise.all([p.waitForEvent('download'), trigger()])
        return fs.readFileSync(await file.path(), 'utf8')
      }
      async function test(name, fn) {
        errors.length = 0
        try {
          await fn()
          assert.deepEqual(errors, [])
          assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
          log.push({ id, name })
        } catch (e) {
          const failure = { id, name, path: p.url(), error: e.message.slice(0, 340) }
          console.log(failure)
          failures.push(failure)
        }
      }
      await test('a second app, extra requirement and retained checklist', async () => {
        await go('/zh/')
        assert.equal(await at(mobile ? '.intro .to-web' : '.intro .to-desktop').isVisible(), true)
        await click('.intro [href="#reuse"]')
        await click('[data-pick=meetily]')
        assert.match(await at('[data-extra]').innerText(), /转写/)
        assert.match(await at('[data-work]').getAttribute('href'), /meetily/)
        await click('#reuse .actions .line')
        await at('#reuse[data-ready]').waitFor()
        assert.equal(await p.locator('#reuse select').nth(1).inputValue(), 'meetily')
        await click('.duet-toggle input')
        assert.match(await at('[data-rule]').innerText(), /空项/)
        await click('.change-lang')
        await p.waitForURL('**/en/home/**')
        assert.ok(await at('.duet-toggle input').isChecked())
        assert.match(await at('[data-extra]').innerText(), /transcri/i)
        await click('#reuse .duet-intro .pill')
        await at('[data-checklist]').waitFor()
        const md = await getText(() => click('[data-checklist]'))
        assert.ok(
          md.includes('Open Notebook') && md.includes('Meetily') && md.includes('/apps/meetily/'),
        )
      })
      await test('pick a task and follow the main action through a language change', async () => {
        for (const [i, slug] of [
          'meetily',
          'odd-bureau',
          'realm-persona-studio',
          'note-gen',
        ].entries()) {
          const locale = i % 2 ? 'en' : 'zh'
          await go('/' + locale + '/#reuse')
          await at('#reuse[data-ready]').waitFor()
          await click('[data-pick=' + slug + ']')
          const action = '#reuse .duet-intro .pill'
          const dest = (lang, manual = 'https://docs.nimi.ai') =>
            slug === 'note-gen'
              ? manual + (lang === 'zh' ? '/zh' : '') + '/guide/second-app'
              : web + '/' + lang + '/apps/' + slug + '/#first-task'
          assert.equal(await at(action).evaluate((a) => a.href), dest(locale))
          await click('.change-lang')
          const lang = locale === 'zh' ? 'en' : 'zh'
          await p.waitForURL(
            (u) => u.pathname === '/' + lang + '/' && u.searchParams.get('next') === slug,
          )
          await at('#reuse[data-ready] [data-pick=' + slug + '][aria-pressed=true]').waitFor()
          assert.equal(await at(action).evaluate((a) => a.href), dest(lang))
          await click(action)
          await p.waitForURL(dest(lang, docs))
          if (slug === 'note-gen') await at('.practice a[download]').waitFor()
          else {
            await at('#first-task').waitFor()
            assert.equal(
              await at('#first-task .eyebrow').innerText(),
              await at('.product-intro h1').innerText(),
            )
            assert.equal(await at('#first-task a[href="#install"]').count(), 1)
            assert.ok((await at('#first-task p').innerText()).trim().length > 8)
          }
          await p.goBack()
          await at('#reuse[data-ready] [data-pick=' + slug + '][aria-pressed=true]').waitFor()
        }
      })
      await test('different capabilities, invalid and old links', async () => {
        await go('/en/home/?first=voicestudio&next=meetily#reuse')
        assert.match(await at('[data-shared]').innerText(), /No overlap/)
        await go('/en/home/?first=not-listed&next=not-listed#reuse')
        await at('[data-unlisted]').waitFor()
        assert.equal(await at('#reuse select').inputValue(), 'open-notebook')
        const a = at('#reuse .duet-links a')
        assert.match(await a.getAttribute('href'), /ids=open-notebook,note-gen/)
        await a.click()
        await at('[data-compare=note-gen]:visible').waitFor()
      })
      await test('two app checklist allows only their shared platform', async () => {
        await go('/en/download/?app=open-notebook&next=voicestudio#next')
        await at('[data-checklist]').waitFor()
        assert.match(await at('#next h2').innerText(), /VoiceStudio/i)
        await at('[name=device]').selectOption('mac')
        assert.match(await at('.outcome').innerText(), /VoiceStudio/i)
        assert.ok(!(await at('#mac [data-installer]').isVisible()))
        await go('/zh/download/?app=open-notebook&next=note-gen#next')
        const md = await getText(() => click('[data-checklist]'))
        assert.ok(md.includes('guide/second-app') && md.includes('NoteGen') && md.includes('七位新顾客'))
      })
      await test('a Windows-only partner narrows either order, without hiding the Mac alternative', async () => {
        for (const lang of ['zh', 'en']) {
          for (const pair of [
            ['open-notebook', 'openwhispr'],
            ['openwhispr', 'open-notebook'],
            ['openwhispr', 'voicestudio'],
            ['open-notebook', 'note-gen'],
          ]) {
            await go('/' + lang + '/download/?app=' + pair[0] + '&next=' + pair[1])
            await at('[data-checklist]').waitFor()
            const intro = await at('#return-app span').innerText()
            const both = pair.includes('note-gen')
            assert.match(intro, /Windows/)
            assert.equal(intro.includes('macOS'), both)
            assert.equal(await at('#mac [data-installer]').isVisible(), both)
            assert.ok(await at('#windows [data-installer]').isVisible())
            await at('[name=device]').selectOption('mac')
            await at('[name=version]').selectOption('yes')
            assert.equal(await at('#mac [data-installer]').isVisible(), both)
            assert.equal(await at('#windows [data-installer]').isVisible(), false)
            if (!both) {
              assert.match(await at('.outcome').innerText(), /OpenWhispr/)
              if (pair.includes('voicestudio'))
                assert.match(await at('.outcome').innerText(), /VoiceStudio/)
            }
            await at('[name=device]').selectOption('windows')
            await at('[name=version]').selectOption('yes')
            assert.ok(await at('#windows [data-installer]').isVisible())
            assert.ok(!(await at('#mac [data-installer]').isVisible()))
            const md = await getText(() => click('[data-checklist]'))
            assert.ok(md.includes(intro.split(lang === 'zh' ? '。' : '.')[0]))
            assert.equal(md.includes('macOS'), both)
          }
        }
        await go('/zh/download/?app=openwhispr&next=open-notebook')
        await at('[name=device]').selectOption('mac')
        await click('.outcome a[href*="app=open-notebook"]')
        await p.waitForURL(web + '/zh/download/?app=open-notebook#check')
        await at('#mac [data-installer]').waitFor()
        assert.doesNotMatch(await at('#next h2').innerText(), /OpenWhispr/)
        for (const pair of [
          'deeptutor&next=open-notebook',
          'open-notebook&next=deeptutor',
          'open-notebook&next=retired',
        ]) {
          await go('/en/download/?app=' + pair)
          await at('[data-checklist]').waitFor()
          assert.match(await at('#return-app span').innerText(), /Only the first app/)
          assert.doesNotMatch(await at('#next h2').innerText(), /\+/)
          assert.ok(await at('#mac [data-installer]').isVisible())
        }
      })
      await test('task, topic and direct guest destination', async () => {
        await go('/zh/apps/#browse')
        const field = at('.catalog-find input')
        const ids = () => p.locator('.app-card:visible').evaluateAll((a) => a.map((v) => v.dataset.id))
        await field.fill('读懂一篇论文')
        assert.deepEqual(await ids(), ['open-notebook', 'deeptutor', 'paperless-ai'])
        await field.fill('读书')
        assert.equal((await ids())[0], 'open-notebook')
        await field.fill('笔记')
        const notes = await ids()
        assert.ok(notes.includes('note-gen'))
        await go('/zh/apps/?tag=notes#browse')
        assert.deepEqual((await ids()).sort(), notes.sort())
        await go('/zh/apps/?platform=guest#browse')
        const keys = await ids()
        assert.deepEqual(keys.slice(0, 3), ['note-gen', 'storybook', 'open-pencil'])
        assert.ok(keys.includes('note-gen') && !keys.includes('open-notebook'))
        for (const key of keys) {
          assert.equal(guests[key]?.access, 'guest-preview')
          assert.equal(
            await at('#app-' + key + ' .card-actions .quick').getAttribute('href'),
            'https://' + key + '.nimi.xyz/',
          )
        }
        await go('/zh/search/?q=读书')
        await at('.results a[href*="open-notebook"]').waitFor()
        await go('/zh/search/?q=离线')
        await click('.results a')
        await p.waitForURL(docs + '/zh/guide/connection#offline')
      })
      await test('scroll a selected tray past the floating control', async () => {
        await go('/en/apps/#browse')
        await click('[data-add=note-gen]')
        const tray = at('.tray a')
        await tray.waitFor()
        const hits = await p.evaluate(async () => {
          const clips = []
          const tray = document.querySelector('.tray a'),
            f = document.querySelector('.jump-filter')
          const end =
            document.querySelector('.app-grid').getBoundingClientRect().bottom + scrollY - innerHeight
          for (let n = 0; n < 342; n += 18) {
            scrollTo(0, end + n)
            await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
            const a = tray.getBoundingClientRect(),
              b = f.getBoundingClientRect()
            if (a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom)
              clips.push(n)
          }
          return clips
        })
        assert.deepEqual(hits, [])
        await click('.tray a')
        await at('[data-compare=note-gen]:visible').waitFor()
      })
      await test('two meanings of offline, retry and real passage', async () => {
        await go('d/zh/')
        await click('.book-search')
        const field = at('#localsearch-input')
        const expect = async (q, link) => {
          await field.fill(q)
          await p.waitForFunction(
            (link) => document.querySelector('#doc-hits a')?.getAttribute('href') === link,
            link,
          )
        }
        await expect('离线能用吗', '/zh/guide/connection#offline')
        await expect('能不能离线用', '/zh/guide/connection#offline')
        await expect('怎么安装', '/zh/guide/install#device')
        await expect('我没有显卡', '/zh/guide/models#hardware')
        await expect('如何使用本地模型', '/zh/guide/models')
        await expect('模型', '/zh/guide/models')
        await expect('macOS', '/zh/guide/install#device')
        await expect('离线', '/zh/guide/connection#offline')
        await click('dialog nav button:last-child')
        assert.ok(
          (await at('#doc-hits a').getAttribute('href')).startsWith('/zh/') &&
            !(await at('#doc-hits a').getAttribute('href')).includes('/guide/'),
        )
        await click('dialog nav button:first-child')
        await field.fill('xyz不存在的词')
        await at('dialog p')
          .filter({ hasText: /没找到/ })
          .waitFor()
        await expect('第二款应用', '/zh/guide/second-app')
        await field.press('Enter')
        await p.waitForURL(docs + '/zh/guide/second-app')
        const sheet = await getText(() => click('.practice a[download]'))
        assert.match(sheet, /五位/)
        await click('.copy-passage')
        await click('.inline-language')
        await p.waitForURL(docs + '/guide/second-app')
        await click('#local-search button')
        await expect('How do I use local models?', '/guide/models')
        await expect('Can I work offline?', '/guide/connection#offline')
        await expect('offline', '/guide/connection#offline')
        await field.press('Escape')
        await at('dialog').waitFor({ state: 'hidden' })
      })
      await test('readable inventory, preserved chapter', async () => {
        await go('d/zh/guide/leave#inventory')
        await at('.stack-small').waitFor()
        assert.ok(await at('.stack-small td').evaluate((el) => el.clientWidth >= 110))
        await click('.inline-language')
        await p.waitForURL(docs + '/guide/leave#inventory')
        await at('html[lang^=en] .stack-small').waitFor()
        assert.ok(await at('.stack-small td').evaluate((el) => el.clientWidth >= 110))
      })
      await test('a reply is my text, not a generated conversation', async () => {
        await go('/zh/characters/wen-xi/')
        await click('.bio [data-try]')
        const f = p.frameLocator('.preview-dialog iframe')
        await f.getByText('读开场白，写一句回信', { exact: true }).click()
        const field = f.locator('textarea:visible').first()
        const text = '我今天只看到一只海鸥。'
        await field.fill(text)
        await field.press('Enter')
        await f.getByText('仅本次可见 · 没有自动回复').waitFor()
        await p.waitForTimeout(950)
        assert.equal(await f.locator('.zhiyu-chat-canvas__stream-footer').count(), 0)
        const saved = await getText(() => f.locator('.private-line button').click())
        assert.equal(saved, text)
        assert.ok(!p.url().includes(encodeURIComponent(text)))
      })
      await test('early preview is labelled and guide stays outside workspace', async () => {
        await go('/en/play/?try=home')
        const f = p.frameLocator('iframe.live')
        await f.locator('.tour-strip').waitFor()
        for (let step = 0; step < 3; step++) {
          const buttons = f.locator('.story-continuity-tab')
          assert.equal(await buttons.count(), 3)
          assert.ok(
            await buttons.evaluateAll((a) =>
              a.every(
                (el) =>
                  el.getBoundingClientRect().right <= innerWidth + 1 &&
                  el.scrollWidth <= el.clientWidth + 2,
              ),
            ),
          )
          const win = await f.locator('.story-stage-window').boundingBox()
          const strip = await f.locator('.tour-strip').boundingBox()
          assert.ok(win.y + win.height <= strip.y + 2)
          await f.locator('.tour-strip button').first().click()
        }
        await f.locator('[data-guide-step=done]').waitFor()
      })
      console.log(id, log.length, 'passed', failures.length, 'failed')
      await p.close()
    }
  } finally {
    await b.close()
  }
}
fs.mkdirSync('output', { recursive: true })
fs.writeFileSync('output/value.json', JSON.stringify({ log, failures }, null, 2))
assert.equal(failures.length, 0)
