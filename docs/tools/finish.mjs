// Machine-readable starting points are derived from the same prompts and version table.
import fs from 'node:fs';
import { sep } from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
const root = 'docs/.vitepress/dist/';
const origin = 'https://docs.nimi.ai';
const routes = fs
  .readdirSync(root, { recursive: true })
  .filter((x) => x.endsWith('.html') && x !== '404.html')
  .map((x) => x.split(sep).join('/'))
  .sort()
  .map((x) => {
    const pathname = '/' + x.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '');
    const html = fs.readFileSync(root + x, 'utf8');
    assert.ok(html.includes('rel="canonical" href="' + origin + pathname + '"'), x);
    for (const locale of ['en', 'zh-CN']) assert.ok(html.includes('hreflang="' + locale + '"'), x);
    assert.ok(
      !html.includes('localhost:3000') &&
        !html.includes('github.com/nimiplatform/nimi/edit/main/docs'),
      x,
    );
    return pathname;
  });
for (const r of routes)
  assert.ok(routes.includes(r.startsWith('/zh/') ? r.slice(3) : '/zh' + r), r);
const write = (path, text) => fs.writeFileSync(root + path, text);
write(
  'sitemap.xml',
  '<?xml version="1.0" encoding="utf-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    routes.map((r) => '<url><loc>' + origin + r + '</loc></url>').join('') +
    '</urlset>',
);
const anchors = {};
function headingMap(r) {
  const name = r.endsWith('/') ? r + 'index' : r;
  return [
    ...fs.readFileSync(root + name + '.html', 'utf8').matchAll(/<h([2-5])\b[^>]*?\bid="([^"]+)"/g),
  ].map((m) => [m[1], m[2]]);
}
for (const path of routes.filter((r) => !r.startsWith('/zh/'))) {
  const left = headingMap(path),
    right = headingMap('/zh' + path);
  if (left.length && left.map((h) => h[0]).join() === right.map((h) => h[0]).join()) {
    anchors[path] = Object.fromEntries(left.map((v, i) => [v[1], right[i][1]]));
    anchors['/zh' + path] = Object.fromEntries(right.map((v, i) => [v[1], left[i][1]]));
  }
}
write('sections.json', JSON.stringify(anchors));
write('robots.txt', 'User-agent: *\nAllow: /\nSitemap: ' + origin + '/sitemap.xml\n');
const machine = [];
for (const name of [
  'agent',
  'start/develop-with-ai',
  'guide/versions',
  'zh/agent',
  'zh/start/develop-with-ai',
  'zh/guide/versions',
  'build/independence',
  'zh/build/independence',
  'guide/continue',
  'zh/guide/continue',
  'guide/leave',
  'zh/guide/leave',
]) {
  const raw =
    fs
      .readFileSync('docs/' + name + '.md', 'utf8')
      .replace(/^---\n[\s\S]*?\n---\n/, '')
      .replace(/<!-- nimi-docs: .*?-->/g, '')
      .replace(
        '<KeepCheck />',
        name.startsWith('zh/')
          ? '逐项记录定稿、来源、原环境编辑、替换能力与迁入其他环境的实际结果。未测项目请留空。'
          : 'Record whether you can read the result, trace the source, edit the project, replace a capability and continue elsewhere. Leave untested items open.',
      )
      .replace(/<PromptBox[^>]*>|<\/PromptBox>/g, '')
      .replace(
        /\]\((\/|\.\.?\/|#)([^)]*)\)/g,
        (_, prefix, rest) => '](' + new URL(prefix + rest, origin + '/' + name).href + ')',
      )
      .trim() + '\n';
  write(name + '.md', raw);
  machine.push({
    url: origin + '/' + name + '.md',
    sha256: createHash('sha256').update(raw).digest('hex'),
  });
}
write(
  'versions.json',
  JSON.stringify(
    { packages: JSON.parse(fs.readFileSync('versions.json')), documents: machine },
    null,
    2,
  ) + '\n',
);
const llms = fs.readFileSync(root + 'llms.txt', 'utf8');
for (const [, url] of llms.matchAll(/\]\((https:\/\/docs\.nimi\.ai\/[^)]*)\)/g)) {
  const u = new URL(url);
  const route = u.pathname;
  assert.ok(routes.includes(route) || fs.existsSync(root + route.slice(1)), route);
}
console.log(routes.length + ' canonical pages, ' + machine.length + ' machine documents');
