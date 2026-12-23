// Start with a single public URL, no repository or site content imports.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
const initial = process.env.DOCS_URL || 'http://localhost:4417'
const get = async (path) => {
  const res = await fetch(initial + path, { redirect: 'error', credentials: 'omit' })
  assert.ok(res.ok, path)
  assert.ok(
    res.headers
      .get('content-type')
      .includes(
        path.endsWith('.txt')
          ? 'text/plain'
          : path.endsWith('.md')
            ? 'text/markdown'
            : path.endsWith('.json')
              ? 'application/json'
              : 'text/html',
      ),
  )
  return res.text()
}
const index = await get('/llms.txt')
const links = [...index.matchAll(/\]\((https:\/\/docs\.nimi\.ai\/[^)]+)\)/g)].map(
  (m) => new URL(m[1]).pathname,
)
assert.ok(links.includes('/versions.json'))
const data = JSON.parse(await get('/versions.json'))
for (const { url, sha256 } of data.documents) {
  const path = new URL(url).pathname
  assert.ok(links.includes(path))
  const copy = await get(path)
  assert.equal(createHash('sha256').update(copy).digest('hex'), sha256)
  const article = path.slice(0, -3)
  const html = await get(article)
  if (article.endsWith('/agent')) {
    for (const [name, v] of Object.entries(data.packages)) {
      if (name === 'peer') continue
      assert.ok(copy.includes(v), name)
    }
    for (const term of ['AGENTS.md', 'nimi-app-lifecycle', 'audit.md', 'create.md', 'release.md'])
      assert.ok(copy.includes(term), term)
  } else if (article.includes('/develop-with-ai')) {
    for (const id of ['audit', 'adapt', 'create', 'iterate', 'ship', 'troubleshoot', 'upgrade-sync']) {
      assert.ok(html.includes('id="' + id + '"') && copy.includes('{#' + id + '}'), id)
    }
    assert.ok(!copy.includes('<PromptBox'))
  }
}
console.log(data.documents.length, 'markdown routes checked via llms.txt and versions.json')
