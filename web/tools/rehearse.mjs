// File-level continuity and interruption checks. Uses isolated browser contexts and synthetic text.
import { chromium, webkit, firefox } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const web = (process.env.BASE_URL || 'http://localhost:4414').replace(/\/$/, ''),
  docs = (process.env.DOCS_URL || 'http://localhost:4417').replace(/\/$/, '')
const passed = [],
  fail = []
const base = process.env.REHEARSAL_OUTPUT || 'output'
fs.mkdirSync(base, { recursive: true })
const fileDir = fs.mkdtempSync(path.resolve(base, 'rehearsal-'))
const site = '/zh/works/paper-plane/'
const text = '散学那天，最后一架纸飞机落在了明年的教室里。\nA & B < 4 > 1. ✈'
const memo = 'Private note at desk 17.'
for (const [name, engine] of Object.entries({ chromium, webkit, firefox })) {
  if (process.env.ENGINES && !process.env.ENGINES.split(',').includes(name)) continue
  const browser = await engine.launch(
    name === 'firefox' && process.env.EXE ? { executablePath: process.env.EXE } : {},
  )
  try {
    for (const mobile of name === 'firefox' ? [false] : [false, true]) {
      const key = name + (mobile ? '-touch' : '-desktop')
      const opts = {
        viewport: mobile ? { width: 375, height: 830 } : { width: 1430, height: 930 },
        hasTouch: mobile,
        isMobile: mobile,
        acceptDownloads: true,
        reducedMotion: 'reduce',
        colorScheme: mobile ? 'dark' : 'light',
        serviceWorkers: 'block',
      }
      const p = await browser.newPage(opts)
      const errors = []
      const setup = async (q) => {
        q.setDefaultTimeout(6000)
        q.on('pageerror', (e) => errors.push(e.message.slice(0, 128)))
        q.on('request', (r) => {
          const u = new URL(r.url())
          if (/^https?:/.test(u.protocol) && ![web, docs].includes(u.origin)) errors.push(u.origin)
        })
        await q.addInitScript(() =>
          Object.defineProperty(navigator, 'clipboard', {
            value: { writeText: async (s) => (window.copied = s) },
          }),
        )
      }
      await setup(p)
      const go = async (target) => {
        await p.goto(target)
        await p.evaluate(() => document.fonts.ready)
      }
      const click = async (sel, page = p) => page.locator(sel).first()[mobile ? 'tap' : 'click']()
      const download = async (sel, page = p) => {
        const result = page.waitForEvent('download').catch(() => null)
        await click(sel, page)
        const item = await result
        assert.ok(item, 'download missing for ' + sel)
        const bytes = fs.readFileSync(await item.path())
        assert.ok(bytes.length > 30)
        return bytes
      }
      const test = async (task, fn) => {
        errors.length = 0
        try {
          await fn()
          assert.deepEqual(errors, [])
          passed.push([key, task])
        } catch (err) {
          const reason = err.message.slice(0, 200)
          fail.push([key, task, reason])
          console.error('FAIL', key, task, reason)
        }
      }
      await test('interruption and replacement', async () => {
        await go(web + site)
        await p.fill('#paper-text', text)
        await p.fill('#paper-note', memo)
        await click('#paper-check')
        for (const phase of ['off', 'local']) {
          await click('[data-toggle]')
          assert.equal(await p.getAttribute('#paper-work', 'data-service'), phase)
          assert.equal(await p.inputValue('#paper-text'), text)
          assert.ok(await p.isChecked('#paper-check'))
          assert.equal(await p.inputValue('#paper-note'), memo)
          assert.equal(await p.locator('.pw-new').isVisible(), phase === 'local')
        }
        await click('[data-append]')
        assert.ok(!(await p.isChecked('#paper-check')))
        assert.ok((await p.inputValue('#paper-text')).startsWith(text))
        await click('[data-undo]')
        assert.equal(await p.inputValue('#paper-text'), text)
        assert.ok(await p.isChecked('#paper-check'))
        await p.reload()
        await click('.press-heading [data-copy]')
        assert.equal(await p.evaluate(() => window.copied), web + site)
        await click('.change-lang')
        await p.waitForURL(web + '/en/works/paper-plane/')
        assert.equal(await p.inputValue('#paper-text'), text)
        assert.equal(await p.inputValue('#paper-note'), memo)
        await click('.change-lang')
        await p.waitForURL(web + site)
      })
      const file = path.join(fileDir, key + '.html')
      await test('two saves in a fresh offline profile', async () => {
        await go(web + site)
        await p.fill('#paper-text', text)
        await p.fill('#paper-note', memo)
        if (!(await p.isChecked('#paper-check'))) await click('#paper-check')
        const md = (await download('[data-markdown]')).toString()
        assert.ok(md.includes(text) && !md.includes(memo))
        const first = await download('[data-keep]')
        fs.writeFileSync(file, first)
        const q = await browser.newPage(opts)
        try {
          await setup(q)
          const http = []
          q.on('request', (r) => {
            if (/^https?:/.test(r.url())) http.push(r.url())
          })
          // Playwright WebKit's offline switch rejects even file: navigation.
          // Block HTTP(S) at the context boundary and assert there were zero attempts.
          await q.context().route(/^https?:/, (r) => r.abort())
          if (name !== 'webkit') await q.context().setOffline(true)
          await q.goto(pathToFileURL(file).href)
          assert.equal(await q.inputValue('#paper-text'), text)
          assert.equal(await q.inputValue('#paper-note'), memo)
          assert.ok(await q.isChecked('#paper-check'))
          assert.ok(await q.locator('.pw-picture').evaluate((img) => img.naturalWidth === 1440))
          assert.ok(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
          await q.fill('#paper-text', text + ' Second draft.')
          assert.ok(!(await q.isChecked('#paper-check')))
          const second = await download('[data-keep]', q)
          fs.writeFileSync(file, second)
          fs.writeFileSync(file + '.second.html', second)
          await q.goto(pathToFileURL(file + '.second.html').href)
          assert.equal(await q.inputValue('#paper-text'), text + ' Second draft.')
          assert.equal(await q.inputValue('#paper-note'), memo)
          await q.emulateMedia({ media: 'print' })
          assert.ok(!(await q.locator('#paper-note').isVisible()))
          assert.ok(await q.locator('.pw-print').isVisible())
          assert.ok((await q.locator('body').innerText()).includes('Second draft.'))
          if (name === 'chromium' && !mobile && process.env.REHEARSAL_OUTPUT)
            await q.pdf({
              path: path.join(base, 'printed-page.pdf'),
              format: 'A4',
              printBackground: true,
            })
          assert.deepEqual(http, [])
        } finally {
          await q.close()
        }
      })
      await test('recover, preserve current work, confirm import and clear', async () => {
        await go(web + site)
        await p.fill('#paper-text', 'Keep this.')
        await p.setInputFiles('[data-infile]', {
          name: 'test.html',
          mimeType: 'text/html',
          buffer: Buffer.from('not a saved page'),
        })
        await p.locator('[data-feedback]').filter({ hasText: /无法/ }).waitFor()
        assert.equal(await p.inputValue('#paper-text'), 'Keep this.')
        await p.setInputFiles('[data-infile]', file)
        await click('[data-cancel]')
        assert.equal(await p.inputValue('#paper-text'), 'Keep this.')
        await p.setInputFiles('[data-infile]', file)
        await click('[data-ok]')
        assert.equal(await p.inputValue('#paper-text'), text + ' Second draft.')
        assert.equal(await p.inputValue('#paper-note'), memo)
        await click('[data-clear]')
        await click('[data-ok]')
        await p.reload()
        assert.ok(!(await p.inputValue('#paper-text').then((v) => v.includes('Second draft.'))))
      })
      await test('leave and self-assess', async () => {
        await go(web + '/zh/trust/#change-shutdown')
        assert.ok(await p.locator('#change-shutdown').evaluate((d) => d.open))
        await click('#change-shutdown a')
        await p.waitForURL(docs + '/zh/guide/leave')
        await p.selectOption('#check-kind', '2')
        await p.selectOption('.verify-row:nth-of-type(2) select', '1')
        await p.locator('.verify-row select').nth(2).selectOption('2')
        await p.waitForFunction(() => document.querySelector('.try-next').textContent.includes('缺口'))
        await click('.inline-language')
        await p.waitForURL(docs + '/guide/leave')
        await p.waitForFunction(() => document.querySelector('#check-kind').value === '2')
        assert.equal(await p.locator('.verify-row select').nth(2).inputValue(), '2')
        const note = (await download('.save-check')).toString()
        assert.ok(
          note.includes('Gap found') && note.includes('Verified') && note.includes('Design or video'),
        )
        await p.selectOption('#check-kind', '3')
        assert.equal(await p.locator('.verify-row select').nth(2).inputValue(), '0')
        await p.selectOption('#check-kind', '2')
        await click('.check-actions button:last-child')
        await click('.check-actions+.check-actions button')
        assert.equal(await p.locator('.verify-row select').nth(2).inputValue(), '0')
      })
      await test('independent app and exit brief', async () => {
        await go(web + '/en/developers/')
        await click('.autonomy a')
        await p.waitForURL(docs + '/build/independence#cost')
        await p.locator('#cost').waitFor()
        assert.match(await p.locator('#cost').innerText(), /cost of one action/i)
        await click('.nimi-prompt-copy')
        await p.waitForFunction(() => window.copied?.includes('read-only'))
        assert.match(await p.evaluate(() => window.copied), /cost of reversing|removing the integration/)
        await go(web + '/zh/examples/open-pencil/')
        await click('main a[href$="/apps/open-pencil/"]')
        await p.waitForURL(web + '/zh/apps/open-pencil/')
        await click('#first-task a')
        await p.waitForURL(docs + '/zh/guide/continue#design')
        await p.locator('#design').waitFor()
      })
      if (name === 'chromium' && !mobile)
        await test('storage unavailable', async () => {
          await p.addInitScript(() =>
            Object.defineProperty(window, 'sessionStorage', {
              get() {
                throw new Error('Denied')
              },
            }),
          )
          await go(web + site)
          await p.fill('#paper-text', text)
          assert.match(await p.locator('[data-saved]').innerText(), /没有暂存/)
          assert.ok((await download('[data-keep]')).length > 100000)
          await go(docs + '/zh/guide/leave#test')
          await p.selectOption('#check-kind', '1')
          await p.locator('.verify-row select').first().selectOption('2')
          assert.ok((await download('.save-check')).toString().includes('有缺口'))
        })
      console.log(key, passed.length, 'passed', fail.length, 'failed')
      await p.close()
    }
  } finally {
    await browser.close()
  }
}
fs.mkdirSync('output', { recursive: true })
fs.writeFileSync(
  'output/continuity-' + (process.env.ENGINES || 'all') + '.json',
  JSON.stringify({ passed, fail }, null, 2),
)
fs.rmSync(fileDir, { recursive: true, force: true })
assert.equal(fail.length, 0)
