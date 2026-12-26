import { previewDirectory, previewProduct, productRoute } from './preview-storefront.mjs'
import { publicRoute, pageHeaders } from './public-routing.mjs'
import { createServer } from 'node:http'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { resolve, extname, sep } from 'node:path'
const root = resolve('dist')
const port = Number(process.env.PORT || 4414)
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.xml': 'application/xml',
  '.json': 'application/json',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.ttf': 'font/ttf',
  '.mp3': 'audio/mpeg',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
}
const exists = (path) => fs.existsSync(path) && fs.statSync(path).isFile()
createServer((req, res) => {
  try {
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(405).end()
      return
    }
    const u = new URL(req.url, 'http://localhost')
    const path = decodeURIComponent(u.pathname)
    const route = publicRoute(u, (p) => productRoute(p) || exists(root + p + 'index.html'))
    if (route.type === 'service') {
      const data = previewDirectory(u)
      if (data) {
        res.writeHead(200, { 'Cache-Control': 'no-store', 'Content-Type': 'application/json' })
        res.end(req.method === 'HEAD' ? undefined : JSON.stringify(data))
        return
      }
    }
    if (route.type === 'service' || route.type === 'gone') {
      res
        .writeHead(route.type === 'gone' ? 410 : 404, {
          'Cache-Control': 'no-store',
          'Content-Type': 'text/plain; charset=utf-8',
        })
        .end(route.type === 'gone' ? '410 · Gone' : 'Service route unavailable in public preview')
      return
    }
    if (route.type === 'redirect') {
      res.writeHead(route.status, { location: route.location, 'Cache-Control': 'no-cache' }).end()
      return
    }
    const product = productRoute(path)
    if (product) {
      const body = previewProduct(product[1], product[2])
      res.writeHead(200, {
        ...pageHeaders(path), 'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex',
      })
      res.end(req.method === 'HEAD' ? undefined : body)
      return
    }
    let file = resolve(root, '.' + path)
    if (!file.startsWith(root + sep) && file !== root) throw Error()
    if (exists(file + '/index.html')) {
      if (!path.endsWith('/')) {
        res.writeHead(308, { location: u.pathname + '/' + u.search }).end()
        return
      }
      file += '/index.html'
    }
    if (!exists(file)) {
      file = root + '/404.html'
      res.statusCode = 404
    }
    const size = fs.statSync(file).size
    res.setHeader('Content-Type', types[extname(file)] || 'application/octet-stream')
    res.setHeader('Cache-Control', 'no-cache')
    for (const [k, v] of Object.entries(pageHeaders(path))) res.setHeader(k, v)
    res.setHeader('X-Robots-Tag', 'noindex')
    // Only the opt-in local preview pairs these origins. Never rewrite account or app links.
    if (process.argv.includes('--pair') && extname(file) === '.html' && path !== '/window.html') {
      const docsOrigin = (process.env.DOCS_URL || 'http://localhost:4417').replace(/\/$/, '')
      const script = `<script>document.addEventListener('click',function(e){const a=e.target.closest('a[href]');if(!a||a.origin!=='https://docs.nimi.ai'||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;e.preventDefault();e.stopImmediatePropagation();location.assign(${JSON.stringify(docsOrigin)}+a.pathname+a.search+a.hash)},true)</script>`
      const body = Buffer.from(fs.readFileSync(file, 'utf8').replace('</body>', script + '</body>'))
      res.setHeader('Content-Length', body.length)
      res.end(req.method === 'HEAD' ? undefined : body)
      return
    }
    const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/)
    let start = 0,
      end = size - 1
    if (range) {
      start = Number(range[1])
      if (range[2]) end = Math.min(end, Number(range[2]))
      if (start > end) {
        res.writeHead(416).end()
        return
      }
      res.statusCode = 206
      res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`)
    }
    res.setHeader('Accept-Ranges', 'bytes')
    res.setHeader('Content-Length', end - start + 1)
    if (req.method === 'HEAD') res.end()
    else {
      // A scrub or sample switch can cancel a media range before EOF.
      const stream = fs.createReadStream(file, { start, end })
      res.once('close', () => stream.destroy())
      stream.on('error', () => res.destroy()).pipe(res)
    }
  } catch {
    res.writeHead(400).end()
  }
}).listen(port, 'localhost', () => console.log(`Nimi · http://localhost:${port}/`))
if (process.argv.includes('--watch')) {
  let timer
  for (const path of ['content', 'public', 'src', 'tools'])
    fs.watch(path, { recursive: true }, () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        try {
          execFileSync(process.execPath, ['tools/build.mjs'], { stdio: 'inherit' })
        } catch {}
      }, 200)
    })
}
