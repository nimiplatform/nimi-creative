// Optional read-only HEAD checks for reviewed, public URLs. No account, browser cookies or bodies.
import fs from 'node:fs/promises'
import { promisify } from 'node:util'
import { execFile } from 'node:child_process'
const run = promisify(execFile)
const queue = (await fs.readFile('output/external.txt', 'utf8'))
  .trim()
  .split('\n')
  .filter(
    (s) => s.startsWith('https://') && !/^\/(account|login|register)(\/|$)/.test(new URL(s).pathname),
  )
// The two sites are shipped together. Audit every local Docs path and fragment
// with docs-audit.mjs. Avoid retrying the same unpublished page for every app slug.
for (let i = queue.length - 1; i >= 0; i--) {
  const u = new URL(queue[i])
  // Update gateways require GET plus signature verification in check-live.mjs.
  if (['docs.nimi.ai', 'install.nimi.ai'].includes(u.host)) queue.splice(i, 1)
}
const results = {}
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (queue.length) {
      const url = queue.shift()
      let code = '000'
      for (let i = 0; i < 3; i++) {
        const { stdout } = await run('curl', [
          '--disable',
          '--silent',
          '--proto',
          '=https',
          '--proto-redir',
          '=https',
          '-IL',
          '--max-redirs',
          '6',
          '--max-time',
          '15',
          '--output',
          '/dev/null',
          '--write-out',
          '%{http_code}',
          url,
        ]).catch(() => ({ stdout: '000' }))
        code = stdout
        if (code.startsWith('2') || code === '429') break
        await new Promise((r) => setTimeout(r, 850 * (i + 1)))
      }
      results[url] = code
      if (!code.startsWith('2')) console.log(code, url)
      if (Object.keys(results).length % 20 === 0) console.log(Object.keys(results).length)
    }
  }),
)
await fs.writeFile(
  'output/link-check.json',
  JSON.stringify(Object.fromEntries(Object.entries(results).sort()), null, 2),
)
console.log('Checked', Object.keys(results).length)
