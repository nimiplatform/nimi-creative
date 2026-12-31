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
      await test('second app model reuse on /home/ and non-blocking download context', async () => {
        await go('/zh/')
        assert.equal(await at(mobile ? '.intro .to-web' : '.intro .to-desktop').isVisible(), true)
        await click('#why-nimi a[href*="/home/#reuse"]')
        await at('#reuse[data-ready]').waitFor()
        await p.locator('#reuse select').nth(1).selectOption('meetily')
        await at('#reuse[data-ready]').waitFor()
        assert.match(await at('[data-extra]').innerText(), /转写/)
        await click('.duet-toggle input')
        await at('#reuse[data-ready]').waitFor()
        assert.match(await at('[data-rule]').innerText(), /空项/)
        await click('.change-lang')
        await p.waitForURL('**/en/home/**')
        await at('#reuse[data-ready]').waitFor()
        assert.ok(await at('.duet-toggle input').isChecked())
        assert.match(await at('[data-extra]').innerText(), /transcri/i)
        await click('#reuse .duet-intro .pill')
        await at('#return-app').waitFor()
        assert.match(await at('#return-app').innerText(), /Open Notebook/)
        assert.match(await at('#return-app').innerText(), /Meetily/)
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
      await test('Windows-only compatibility notice stays non-blocking on /download/', async () => {
        await go('/en/download/?app=open-notebook&next=voicestudio')
        await at('#return-app').waitFor()
        assert.match(await at('#return-app').innerText(), /VoiceStudio/i)
        assert.ok(await at('#mac [data-installer]').isVisible())
        assert.ok(await at('#windows [data-installer]').isVisible())
        assert.match(await at('#mac [data-requirement]').innerText(), /VoiceStudio/i)
        await at('[name=device]').selectOption('mac')
        assert.match(await at('.outcome').innerText(), /VoiceStudio/i)
        assert.ok(await at('#mac [data-installer]').isVisible())
        await go('/zh/download/?app=openwhispr&next=open-notebook')
        await at('[name=device]').selectOption('mac')
        await click('.outcome a[href*="app=open-notebook"]')
        await p.waitForURL(web + '/zh/download/?app=open-notebook#check')
        assert.doesNotMatch(await at('#return-app').innerText(), /OpenWhispr/)
      })
      await test('task, topic and direct guest destination', async () => {
        await go('/zh/apps/#browse')
        await click('.task-list a[href*="/tasks/paper/"]')
        for (const slug of ['open-notebook', 'note-gen', 'paperless-ai'])
          await at('[data-recommend="' + slug + '"]').waitFor()
        await go('/zh/apps/#browse')
        const field = at('.catalog-find input[type=search]')
        const ids = () => p.locator('.app-card:visible').evaluateAll((a) => a.map((v) => v.dataset.id))
        await at('#app-note-gen').waitFor()
        await field.fill('笔记')
        await at('.catalog-suggest').waitFor()
        await at('#app-open-notebook').waitFor()
        assert.equal((await ids())[0], 'open-notebook')
        assert.equal(new URL(p.url()).searchParams.get('q'), '笔记')
        await click('.catalog-suggest')
        await at('#app-note-gen').waitFor()
        assert.equal(await field.inputValue(), '')
        assert.equal(new URL(p.url()).searchParams.get('tag'), 'notes')
        const notes = await ids()
        assert.ok(notes.includes('note-gen'))
        await go('/zh/apps/?tag=notes#browse')
        await at('#app-note-gen').waitFor()
        assert.deepEqual((await ids()).sort(), notes.sort())
        await go('/zh/apps/?platform=guest#browse')
        await at('#app-note-gen').waitFor()
        const keys = await ids()
        assert.deepEqual(keys.slice(0, 4), ['note-gen', 'next-ai-draw-io', 'nextchat', 'prompt-optimizer'])
        assert.ok(keys.includes('note-gen') && !keys.includes('open-notebook'))
        for (const key of keys) {
          assert.equal(guests[key]?.access, 'guest-preview')
          assert.equal(
            await at('#app-' + key + ' .card-actions .quick').getAttribute('href'),
            'https://' + key + '.nimi.xyz/',
          )
        }
        await go('/zh/search/?q=读书')
        await click('.results a')
        await p.waitForURL(web + '/zh/tasks/paper/')
        await click('[data-recommend="open-notebook"] a')
        await p.waitForURL(web + '/zh/apps/open-notebook/')
        await go('/zh/search/?q=离线')
        await click('.results a')
        await p.waitForURL(docs + '/zh/guide/connection#offline')
      })
      await test('scroll a selected tray past the floating control', async () => {
        await go('/en/apps/#browse')
        if (!mobile) await click('[data-pick-mode]')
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
      await test('Home preview is free-explore without forced Zhiyu guide', async () => {
        await go('/en/home/?try=home')
        const f = p.frameLocator('iframe.live')
        await f.locator('.demo-home-frame').waitFor()
        assert.equal(await f.locator('.tour-strip').count(), 0)
        assert.equal(await f.locator('.story-continuity-bar').count(), 0)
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
