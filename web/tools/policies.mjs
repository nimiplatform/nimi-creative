import { chromium } from 'playwright'
import fs from 'node:fs/promises'
const b = await chromium.launch()
try {
  await Promise.all(
    ['en', 'zh'].map(async (l) => {
      const page = await b.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
      page.setDefaultTimeout(25000)
      const out = process.argv[2]
      if (!out) throw Error('Use a separate review folder')
      await fs.mkdir(out + '/' + l, { recursive: true })
      for (const route of ['privacy', 'terms', 'code-signing']) {
        const response = await page.goto('https://nimi.ai/' + route + '?lang=' + l, {
          waitUntil: 'domcontentloaded',
        })
        if (response.status() !== 200) throw Error(route + ' ' + response.status())
        const title = await page.locator('main h1').innerText()
        const body = page.locator('main [data-doc]')
        await body.locator('h2').first().waitFor()
        await body.evaluate((el) => el.querySelectorAll('details').forEach((d) => (d.open = true)))
        const tree = await body.evaluate((root) => {
          function flatten(el) {
            if (el.nodeType === 3) return el.textContent
            if (!el.getClientRects().length && getComputedStyle(el).display === 'none') return null
            let tag = el.tagName.toLowerCase()
            if (
              ![
                'main',
                'div',
                'section',
                'p',
                'aside',
                'span',
                'strong',
                'article',
                'h2',
                'ul',
                'li',
                'a',
                'h3',
                'pre',
                'code',
                'details',
                'summary',
                'ol',
                'br',
                'em',
                'table',
                'thead',
                'tbody',
                'tr',
                'th',
                'td',
              ].includes(tag)
            )
              throw Error('Unsupported tag ' + tag)
            const attrs = {}
            if (el.id && el.tagName === 'SECTION') attrs.id = el.id
            if (el.tagName === 'A') attrs.href = el.getAttribute('href')
            if (tag === 'th' && el.hasAttribute('scope')) attrs.scope = el.scope
            if (tag === 'div' && el.classList.contains('table-wrap')) {
              attrs.class = 'table-wrap'
              for (const name of ['tabindex', 'role', 'aria-label'])
                if (el.hasAttribute(name)) attrs[name] = el.getAttribute(name)
            }
            return [tag, attrs, [...el.childNodes].map(flatten).filter((x) => x != null)]
          }
          return flatten(root)[2]
        })
        const doc = { title, tree }
        if (!doc.title || !doc.tree.length) throw Error(route)
        await fs.writeFile(out + '/' + l + '/' + route + '.json', JSON.stringify(doc, null, 1))
        console.log(route, l, doc.title)
      }
    }),
  )
} finally {
  await b.close()
}
