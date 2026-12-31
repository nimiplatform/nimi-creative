import { purpose, vocabulary, characterWords, guides } from '../src/find.mjs'
import { folio } from '../src/folio.mjs'
import { interactiveSections } from '../src/sections.mjs'
import { optionsLabel } from '../src/access.mjs'
import { checkCatalog, checkLanguage } from '../src/check-content.mjs'
import { activities, taskPage } from '../src/activities.mjs'
import { experiences, hasPreview } from '../src/experiences.mjs'
import { comparisonRows } from '../src/practices.mjs'
import fs from 'node:fs'
import { sep } from 'node:path'
import {
  select,
  sampleVersions,
  apps,
  lang,
  langs,
  translate,
  t,
  labels,
  all,
  worlds,
  people,
  caps,
  examples,
  read,
} from '../src/data.mjs'
import { html, thumb } from '../src/view.mjs'
import { book, legal } from '../src/reader.mjs'
import { home, collections, collection, discover, fiction } from '../src/journal.mjs'
import { atlas, characters, world, character } from '../src/worlds.mjs'
import { appTemplate, catalog, comparison } from '../src/catalog.mjs'
import { create, developers, platform } from '../src/builders.mjs'
import { capabilities } from '../src/capabilities.mjs'
import { capabilityGuide } from '../src/capability-guide.mjs'
import { homeTour, download, help } from '../src/use.mjs'
import { search, about, trust, sources } from '../src/nimi.mjs'

const origin = (process.env.SITE_ORIGIN || 'https://nimi.ai').replace(/\/$/, '')
const baseURL = new URL(origin)
if (baseURL.origin !== origin || !['https:', 'http:'].includes(baseURL.protocol))
  throw Error('SITE_ORIGIN must be an origin with no path')
checkCatalog()
// Render both languages in a fresh directory. A failed validation must never
// expose a partial catalog or a mixture of old and new demo chunks.
fs.mkdirSync('output', { recursive: true })
const out = fs.mkdtempSync('output/assemble-')
process.on('exit', () => fs.rmSync(out, { recursive: true, force: true }))
const written = new Set()
function write(file, text) {
  fs.mkdirSync(out + file.slice(0, file.lastIndexOf('/')), { recursive: true })
  fs.writeFileSync(out + file, text)
  written.add(file)
}
const assetPaths = (root) =>
  fs.readdirSync(root, { recursive: true }).map((file) => file.split(sep).join('/'))
write('/icons.js', read('src/icons.mjs'))
// Storefront copy arrives after the static build, when the portal fills the product template.
const markdownAsset = (file) => read(new URL(import.meta.resolve('markdown-it/' + file)))
write('/markdown-it.js', `/*!\n${markdownAsset('LICENSE')}*/\n${markdownAsset('dist/markdown-it.min.js')}`)
for (const file of assetPaths('public')) {
  if (!fs.statSync('public/' + file).isFile()) continue
  const target = out + '/' + file
  fs.mkdirSync(target.slice(0, target.lastIndexOf('/')), { recursive: true })
  fs.copyFileSync('public/' + file, target, fs.constants.COPYFILE_FICLONE)
  written.add('/' + file)
}
// The island exports only the demo window and its lazy chunks. Keep asset URLs
// from the original products; the build must fail if they shadow a site file.
for (const file of assetPaths('engine/dist')) {
  const from = 'engine/dist/' + file
  if (!fs.statSync(from).isFile()) continue
  if (written.has('/' + file)) throw Error('Overlapping experience asset: ' + file)
  const dest = out + '/' + file
  fs.mkdirSync(dest.slice(0, dest.lastIndexOf('/')), { recursive: true })
  fs.copyFileSync(from, dest, fs.constants.COPYFILE_FICLONE)
  written.add('/' + file)
}
write('/demo/nimi-web-license.txt', read('engine/apps/web/LICENSE'))
const paths = []
const both = {}
for (const code of langs) {
  select(code)
  write('/_storefront/' + code + '.tpl', html(appTemplate(), origin))
  const pages = [
    home(),
    ...activities().map(taskPage),
    discover(),
    catalog(),
    atlas(),
    characters(),
    comparison(),
    create(),
    developers(),
    platform(),
    capabilities(),
    download(),
    homeTour(),
    help(),
    trust(),
    about(),
    book('philosophy'),
    book('vision'),
    legal('privacy'),
    legal('terms'),
    legal('code-signing'),
    sources(),
    search(),
    fiction(),
    folio(),
    ...collections().map(collection),
    ...worlds.map(world),
    ...people.map(character),
  ]
  write(
    '/' + lang + '/inspiration.json',
    JSON.stringify(
      Object.fromEntries(
        [...people, ...worlds, ...apps, fiction()].map((obj) => [obj.path, obj.name || obj.title]),
      ),
    ),
  )
  const demoIndex = experiences()
  checkLanguage({ apps, people, worlds, examples, caps, previews: demoIndex })
  write('/' + lang + '/previews.json', JSON.stringify(demoIndex))
  const index = []
  const shortcuts = interactiveSections()
  for (const p of pages) {
    const path = translate(p.path)
    if (paths.includes(path)) throw Error(path)
    paths.push(path)
    const markup = html(p, origin)
    if (/(href|src)="(undefined|http:\/\/localhost:3000)/.test(markup))
      throw Error(path + ' invalid link')
    if (/href="https:\/\/[a-z0-9.-]+\.nimi\.xyz\b/i.test(markup))
      throw Error('Static web launch in ' + path + '. Link to the app detail instead.')
    write(path + 'index.html', markup)
    if (!p.path && lang === 'zh') write('/index.html', markup)
    if (p.path === 'search') continue
    if (p.manuscript) write('/texts/' + lang + '/' + p.path + '.md', p.manuscript)
    if (p.lookup) index.push(...p.lookup)
    for (const result of shortcuts.filter((x) => x.path.startsWith(p.path + '#'))) {
      const fragment = result.path.split('#')[1]
      if (!markup.includes('id="' + fragment + '"'))
        throw Error('Unresolved search destination ' + result.path)
      if (result.path === 'platform#lab') {
        result.tags = [
          result.tags,
          'AI 能力 能力实验室 能力体验 多模态 视觉 图像 视频 语音 音乐 文本 ai capabilities capability lab multimodal vision image video speech music text',
        ]
          .filter(Boolean)
          .join(' ')
      }
      index.push(result)
    }
    const key = p.path.split('/')[0]
    const group =
      {
        apps: 'apps',
        characters: 'characters',
        worlds: 'worlds',
        collections: 'reading',
        works: 'reading',
        philosophy: 'reading',
        vision: 'reading',
      }[key] || 'site'
    const a = all[p.path]
    index.push({
      path: p.path,
      title: a?.name || p.title,
      kind: a?.kind || labels[key] || t('阅读', 'Reading'),
      group,
      ...(a?.app_id
        ? {
            sensitiveAdult: Boolean(a.sensitiveAdult),
            curatedRank: typeof a.curatedRank === 'number' ? a.curatedRank : 2000,
          }
        : {}),
      desc: p.desc,
      art: thumb(a?.icon || p.cover),
      tags: [
        a?.app_id ? purpose(a) : characterWords(a),
        p.path === 'download'
          ? '安装 下载 安装包 最低配置 兼容性 硬件要求 系统要求 macOS Windows install installer download compatibility requirements'
          : p.path === 'developers'
            ? 'API SDK AI coding 接入 适配 开发 app tools 接入应用 开发新应用 新建应用'
            : p.path === 'home'
              ? '试玩 演示 试玩间 免登录 demo trial preview playground 登录 login sign in 主机 账号 注册 home'
              : p.path === 'platform'
                ? 'AI 能力 能力实验室 多模态 模型切换 权限控制 平台 capabilities lab multimodal switch permission platform'
                : p.path === 'capabilities'
                  ? 'AI 能力 能力目录 能力列表 capabilities contracts'
                  : p.path === 'compare'
                    ? '对比 比较 应用对比 compare apps'
                    : undefined,
        a?.app_id,
        a?.license,
        a?.upstream?.url,
        key === 'tasks' ? vocabulary[p.id] : null,
        a?.alias,
        a?.summary,
        a?.worldName,
        a?.upstream?.name,
        a?.technical?.author,
        a?.capabilities?.map((c) => caps[c].name).join(' '),
        a?.tag,
        a?.people?.map((c) => c.name).join(' '),
        a?.originLabel,
      ]
        .filter(Boolean)
        .join(' '),
    })
  }
  const guide = capabilityGuide()
  for (const [id, c] of Object.entries(caps))
    index.push({
      path: 'capabilities#' + id,
      title: c.name,
      desc: c.body,
      tags: [id, guide[id].outcome, guide[id].terms, guide[id].unconfirmed?.terms, guide[id].demo, ...c.examples, c.localSetup, optionsLabel(id)].filter(Boolean).join(' '),
      group: 'caps',
      kind: labels.capabilities,
    })
  for (const result of shortcuts)
    if (!index.includes(result)) throw Error('Missing public section ' + result.path)
  index.push(...guides(t))
  if (new Set(index.map((i) => i.path)).size !== index.length)
    throw Error('Duplicate search destination')
  both[code] = index
  write(
    '/' + lang + '/compare.json',
    JSON.stringify({
      tasks: activities().map((o) => ({
        name: o.name,
        id: o.id,
        options: o.options.map(({ app, reason, requires }) => ({ id: app.id, reason, requires })),
      })),
      caps: Object.fromEntries(Object.entries(caps).map(([k, v]) => [k, v.name])),
      apps: apps.map((a) => ({
        id: a.id,
        name: a.name,
        icon: thumb(a.icon),
        demo: hasPreview(a.path) ? a.app_id : null,
        ...sampleVersions(a),
        caps: a.capabilities,
        platforms: a.platforms,
        checks: comparisonRows(a),
        required:
          a.technical?.ai_slots
            ?.filter((slot) => slot.required)
            .map((slot) => slot.capability_contract) ?? null,
      })),
    }),
  )
  console.log(code, pages.length, 'pages', index.length, 'search records')
}
for (const code of langs) {
  const other = both[code === 'zh' ? 'en' : 'zh']
  for (const row of both[code]) {
    const translation = other.find((i) => i.path === row.path)
    if (!translation) throw Error('Translation missing for ' + row.path)
    row.alias = translation.title
    if (row.path.startsWith('help#')) row.tags += ' ' + translation.title
  }
  write('/' + code + '/search.json', JSON.stringify(both[code]))
}
write('/routes.json', JSON.stringify(paths))
write(
  '/sitemap.xml',
  '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    paths
      .filter((p) => !p.endsWith('/search/'))
      .map((p) => '<url><loc>' + origin + p + '</loc></url>')
      .join('') +
    '</urlset>',
)
write('/robots.txt', 'User-agent: *\nAllow: /\nSitemap: ' + origin + '/sitemap.xml\n')
write(
  '/404.html',
  `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>404 · Nimi</title><link rel="stylesheet" href="/site.css"><link rel="stylesheet" href="/public-site.css"><link rel="stylesheet" href="/scrollbars.css"></head><body>
  <main class="lost wrap"><div><b class="eyebrow">Nimi　 /　404</b>
  <h1>没找到这一页。</h1><p>链接可能已经失效。你可以用作品名、作者或关键词再找一次。</p>
  <div class="actions"><a class="pill" href="/zh/search/">站内搜索</a><a class="line" href="/zh/">返回首页</a></div>
  <div lang="en"><h2>Page not found</h2><p>The link may have expired. Try searching by title, creator or keyword.</p>
  <div class="actions"><a class="line" href="/en/search/">Search Nimi</a><a class="line" href="/en/">Home</a></div></div></div>
  <img src="/art/island-2.webp" alt=""></main></body></html>`,
)
const prior = out + '-prior'
const replacing = fs.existsSync('dist')
if (replacing) fs.renameSync('dist', prior)
try {
  fs.renameSync(out, 'dist')
} catch (error) {
  if (replacing) fs.renameSync(prior, 'dist')
  throw error
}
if (replacing) fs.rmSync(prior, { recursive: true })
