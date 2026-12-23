import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve('docs/.vitepress/dist');
const port = Number(process.env.PORT || 4417);
const file = (p) => fs.statSync(p, { throwIfNoEntry: false })?.isFile();
const types = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.txt': 'text/plain',
  '.md': 'text/markdown',
  '.xml': 'application/xml',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.avif': 'image/avif',
  '.mp4': 'video/mp4',
};
http
  .createServer((req, res) => {
    try {
      if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end();
      const url = new URL(req.url, 'http://localhost');
      const route = decodeURIComponent(url.pathname);
      let p = path.resolve(root, '.' + route);
      if (p !== root && !p.startsWith(root + path.sep)) return res.writeHead(404).end();
      if (!route.endsWith('/') && file(p + '/index.html'))
        return res.writeHead(308, { location: url.pathname + '/' + url.search }).end();
      if (file(p + '/index.html')) p += '/index.html';
      else if (!file(p) && file(p + '.html')) p += '.html';
      if (!file(p)) {
        p = root + '/404.html';
        res.statusCode = 404;
      }
      const type = types[path.extname(p)] || 'application/octet-stream';
      res.setHeader(
        'Content-Type',
        type + (/^(text|application\/(json|xml))/.test(type) ? '; charset=utf-8' : ''),
      );
      res.setHeader('X-Robots-Tag', 'noindex');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Referrer-Policy', 'no-referrer');
      res.setHeader(
        'Content-Security-Policy',
        "base-uri 'self'; object-src 'none'; frame-ancestors 'none'",
      );
      // Only the opt-in local preview pairs these origins. Never rewrite account or app links.
      if (process.argv.includes('--pair') && path.extname(p) === '.html' && true) {
        const webOrigin = (process.env.BASE_URL || 'http://localhost:4414').replace(/\/$/, '');
        const script = `<script>document.addEventListener('click',function(e){const a=e.target.closest('a[href]');if(!a||a.origin!=='https://nimi.ai'||!/^\\/(?:zh|en)\\//.test(a.pathname)||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;e.preventDefault();e.stopImmediatePropagation();location.assign(${JSON.stringify(webOrigin)}+a.pathname+a.search+a.hash)},true)</script>`;
        const body = Buffer.from(fs.readFileSync(p, 'utf8').replace('</body>', script + '</body>'));
        res.setHeader('Content-Length', body.length);
        res.end(req.method === 'HEAD' ? undefined : body);
        return;
      }
      res.setHeader('Content-Length', fs.statSync(p).size);
      if (req.method === 'HEAD') res.end();
      else
        fs.createReadStream(p)
          .on('error', () => res.destroy())
          .pipe(res);
    } catch {
      res.writeHead(400).end();
    }
  })
  .listen(port, 'localhost', () => console.log('Nimi Docs · http://localhost:' + port));
