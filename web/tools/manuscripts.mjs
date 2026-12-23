// Paired local previews. No account, external requests or real clipboard.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import MarkdownIt from 'markdown-it'
import { chromium, firefox, webkit } from 'playwright'

const web = (process.env.BASE_URL || 'http://localhost:4414').replace(/\/$/, ''),
  docs = (process.env.DOCS_URL || 'http://localhost:4417').replace(/\/$/, '')
const md = new MarkdownIt()
const git = 'https://github.com/nimiplatform/nimi/'
const langs = ['zh', 'en']
const webURL = (l, id) => web + '/' + l + '/' + id + '/'
const handbook = (l) => docs + (l === 'zh' ? '/zh/' : '/')
const oldPhilosophy =
  'thesis theses t1 t2 t3 t4 t5 t6 foundation late-binding continuity-dimensions delegation multi-party principles p1 p2 p3 p4 p5 p6 p7 p8 evolution layers open-tech self-test'.split(
    ' ',
  )
// Match the subject of published links independently of how the renderer assigns IDs.
const subjects = {
  'chapter-1': ['重新组织软件', 'Reorganizing Software'],
  'chapter-2': ['从个人电脑到物理世界', 'From the Personal Computer'],
  'chapter-3': ['共同经历与改变的世界', 'Shared Worlds'],
  'chapter-4': ['人与智能主体共生', 'Human-AI Society'],
  'chapter-5': ['如何建设这一切', 'How We Build'],
  'chapter-6': ['从今天出发', 'Starting From Today'],
  'chapter-7': ['已经发布的起点', 'What has shipped'],
  'chapter-8': ['接下来要做的事', 'What comes next'],
  'chapter-9': ['如何判断自己走在正轨上', 'How we measure progress'],
  'personal-environments': ['个人环境', 'personal computing environments'],
  'public-entry': ['公开的入口', 'public link'],
  'project-handoff': ['同一个工程', 'same project'],
  'new-experiences': ['彼此都有新的经历', 'both of us have news'],
  'character-relationship': ['一段关系', 'a relationship'],
  'playing-together': ['一同进入游戏', 'Playing together'],
  'architecture-in-progress': ['当前架构', 'Current architecture'],
  p5: ['公共协调权的中立行使', 'Neutrality in coordinating shared infrastructure'],
  p8: [
    '协调权的边界与无关事务的延续',
    'The limits of a coordinator’s authority and the continuity of unrelated work',
  ],
}
const record = []
for (const [engine, driver] of Object.entries({ chromium, webkit, firefox })) {
  if (process.env.ENGINES && !process.env.ENGINES.split(',').includes(engine)) continue
  const b = await driver.launch(
    engine === 'firefox' && process.env.EXE ? { executablePath: process.env.EXE } : {},
  )
  try {
    for (const mobile of engine === 'firefox' ? [false] : [false, true]) {
      const errors = []
      const p = await b.newPage({
        viewport: mobile ? { width: 375, height: 812 } : { width: 1366, height: 900 },
        hasTouch: mobile,
        isMobile: mobile,
        reducedMotion: 'reduce',
        acceptDownloads: true,
      })
      p.setDefaultTimeout(6500)
      p.on('pageerror', (e) => errors.push(e.message))
      await p.route('**/*', (r) => {
        const u = new URL(r.request().url())
        if (!/^https?:/.test(u.protocol) || [web, docs].includes(u.origin)) return r.continue()
        errors.push(u.host)
        return r.abort()
      })
      await p.addInitScript(() =>
        Object.defineProperty(navigator, 'clipboard', {
          value: { writeText: async (v) => (window.bookCopy = v) },
        }),
      )
      const at = (s) => p.locator(s).first()
      const click = (s) => at(s)[mobile ? 'tap' : 'click']()
      const go = async (u) => {
        await p.goto(u)
        await p.evaluate(() => document.fonts.ready)
      }
      const landed = async (h, l) => {
        await p.waitForURL((u) => u.hash === '#' + h)
        await p.evaluate(() => document.fonts.ready)
        await p
          .waitForFunction((id) => {
            const r = document.getElementById(id)?.getBoundingClientRect()
            return r && r.top >= 50 && r.top < innerHeight
          }, h)
          .catch(async (e) => {
            console.error(
              'Unsettled target',
              p.url(),
              await p.evaluate(() => [
                scrollY,
                document.querySelector(':target')?.getBoundingClientRect().top,
              ]),
            )
            throw e
          })
        assert.ok((await at('#' + h).textContent()).includes(subjects[h][langs.indexOf(l)]), p.url())
      }
      for (const l of langs) {
        const i = langs.indexOf(l),
          other = langs[1 - i]
        const index = JSON.parse(fs.readFileSync('dist/' + l + '/search.json'))
        for (const [id, manual] of [
          ['philosophy', false],
          ['vision', false],
          ['philosophy', true],
        ]) {
          const isVision = id === 'vision',
            base = manual ? handbook(l) + id : webURL(l, id)
          const anchor = isVision ? 'chapter-6' : 'p8'
          const raw = fs.readFileSync('content/' + l + '/' + id + '.md')
          if (manual)
            assert.deepEqual(raw, fs.readFileSync('../docs/docs/' + (i ? '' : 'zh/') + 'philosophy.md'))
          await go(base + '#' + anchor)
          await landed(anchor, l)
          const check = await p.evaluate(
            ({ html, manual }) => {
              const root = manual
                ? document.querySelector('.vp-doc h1').parentElement
                : document.querySelector('[data-doc]')
              const rendered = root.cloneNode(true)
              rendered.querySelectorAll('.header-anchor,.fragment').forEach((el) => el.remove())
              const clean = (s) => s.replace(/[\s\u200b]/gu, '')
              const ref = new DOMParser().parseFromString(html, 'text/html').body
              const actual =
                (manual ? '' : document.querySelector('.read-cover h1').textContent) +
                rendered.textContent
              return {
                exact: clean(actual) === clean(ref.textContent),
                tables: [rendered, ref].map((n) => n.querySelectorAll('table tr').length),
                width: document.documentElement.scrollWidth - innerWidth,
                links: [...root.querySelectorAll('a:not(.header-anchor,.fragment)')].map(
                  (a) => a.href.split('#')[0],
                ),
                heads: Object.fromEntries(
                  [...rendered.querySelectorAll('h2,h3')].map((h) => [h.id, h.textContent.trim()]),
                ),
              }
            },
            { html: md.render(raw.toString().replace(/ \{#[a-z0-9-]+\}$/gm, '')), manual },
          )
          assert(check.exact, base + ' rendered text changed')
          assert.equal(check.tables[0], check.tables[1])
          assert.ok(check.width <= 1, base + ' overflow')
          if (isVision) {
            assert.equal(await p.locator('[data-doc] h2').count(), 6)
            assert.equal(await p.locator('#chapter-9 + ol > li').count(), 7)
            for (const path of [
              'tree/main/.nimi/spec',
              'tree/main/apps/harness',
              'tree/main/examples',
              'blob/main/README' + (i ? '' : '.zh-CN') + '.md',
            ])
              assert(check.links.includes(git + path), path)
            assert(check.links.includes(webURL(l, 'philosophy')))
          } else {
            assert.deepEqual(Object.keys(check.heads), [
              ...oldPhilosophy,
              manual ? 'source-basis' : 'chapter-1',
            ])
            assert.match(check.heads.principles, /八项|Eight principles/)
            assert(check.links.includes((manual ? 'https://nimi.ai' : web) + '/' + l + '/vision/'))
          }
          for (const key of ['platform/', 'runtime/integrations', ...(isVision ? ['build/'] : [])]) {
            const dest = handbook(l) + key
            assert(
              check.links.includes(manual ? dest : dest.replace(docs, 'https://docs.nimi.ai')),
              dest,
            )
          }
          for (const [name, label] of Object.entries(check.heads)) {
            if (!isVision && name === 'chapter-1') assert.equal(label, 'Source Basis')
            else if (subjects[name]) assert(label.includes(subjects[name][i]), name + ' ' + label)
            if (!manual) assert.equal(index.find((x) => x.path === id + '#' + name)?.title, label)
          }
          if (manual) {
            if (mobile) await click('.VPLocalNav button:last-child')
            const toc = (mobile ? '.VPLocalNav' : '.VPDocAsideOutline') + ' a[href="#p5"]'
            await click(toc)
            await landed('p5', l)
            await click('.reading-tools button')
            await p.waitForFunction((uri) => window.bookCopy === uri, base + '#p5')
            await click('.inline-language')
            await p.waitForURL(handbook(other) + 'philosophy#p5')
            await landed('p5', other)
          } else {
            const toc = mobile ? '.mobile-toc' : '.margin'
            assert.equal(await p.locator(toc + ' .toc a').count(), Object.keys(check.heads).length)
            const target = isVision ? 'public-entry' : 'p8'
            if (mobile) await click('.mobile-toc summary')
            await click(toc + ' a[href="#' + target + '"]')
            await landed(target, l)
            await click('#' + target + ' .fragment')
            assert.equal(await p.evaluate(() => window.bookCopy), base + '#' + target)
            await click('.change-lang')
            await p.waitForURL(webURL(other, id) + '#' + target)
            await landed(target, other)
            await go(base)
            const [file] = await Promise.all([
              p.waitForEvent('download'),
              click('.read-actions a[download]'),
            ])
            assert.deepEqual(fs.readFileSync(await file.path()), raw)
            if (isVision) {
              await click('.reading-note a')
              await landed('chapter-6', l)
              await click('.change-lang')
              await p.waitForURL(webURL(other, id) + '#chapter-6')
              await landed('chapter-6', other)
            } else {
              assert.match(await at('.reading-note').innerText(), /八项原则|eight principles/)
              assert.match(
                await at('meta[name=description]').getAttribute('content'),
                /八项原则|eight principles/,
              )
            }
          }
        }
        for (const from of ['about', 'worlds', 'works/bookshop']) {
          await go(webURL(l, from))
          if (from === 'about')
            assert.match(await at('#reading').innerText(), /八项不可让步的原则|eight principles/)
          await click('main a[href$="/vision/#chapter-3"]')
          await landed('chapter-3', l)
        }
        for (const [q, key] of [
          [i ? 'Neutrality in coordinating' : '公共协调权的中立行使', 'philosophy/#p5'],
          [i ? 'P8' : '协调权的边界', 'philosophy/#p8'],
          [i ? 'public link' : 'Web 公共入口', 'vision/#public-entry'],
        ]) {
          await go(webURL(l, 'search') + '?q=' + encodeURIComponent(q))
          await click('.results a[href$="/' + key + '"]')
          await landed(key.split('#')[1], l)
        }
        await go(handbook(l))
        await click('.book-search')
        await at('#localsearch-input').fill('P8')
        await at('#doc-hits a').waitFor()
        await p.keyboard.press('Enter')
        await landed('p8', l)
        await click('.inline-language')
        await p.waitForURL(handbook(other) + 'philosophy#p8')
        await landed('p8', other)
        assert.deepEqual(errors, [])
        console.log(engine, mobile ? 'touch' : 'desktop', l, 'OK')
        record.push({ engine, version: b.version(), mobile, lang: l })
      }
      await p.close()
    }
  } finally {
    await b.close()
  }
}
fs.mkdirSync('output', { recursive: true })
fs.writeFileSync('output/manuscripts.json', JSON.stringify(record, null, 2) + '\n')
