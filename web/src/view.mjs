import { t, url, translate, labels, lang, alt, docs, account, homeRepo, discord, all } from './data.mjs'
import { I } from './icons.mjs'
import { existsSync } from 'node:fs'
export const thumb = (path, w = 124) => {
  if (!path) return path
  const spec = '/thumb/' + w + '-' + path.split('/').pop() + '.webp'
  return existsSync('public' + spec) ? spec : path
}
export { I }
export const esc = (s) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
export const join = (list, fn) => list.map(fn).join('')
export const img = (src, alt = '', cls = '', eager = false) =>
  `<img class="${cls}" src="${esc(src)}" alt="${esc(alt)}" ${eager ? 'loading="eager"' : 'loading="lazy"'} decoding="async">`
export const link = (id, label = labels[id], cls = '', icon = '') =>
  `<a class="${cls}" href="${esc(url(id))}">${esc(label)}${icon ? I(icon) : ''}</a>`
export const pill = (id, label = labels[id], icon = '', style = '') =>
  link(id, label, 'pill ' + style, icon)
export const line = (id, label = labels[id], icon = 'right') => link(id, label, 'line', icon)
export const actionLinks = (...links) => `<div class="action-links">${links.join('')}</div>`
export const art = (name, alt = '') => img('/art/' + name + '.webp', alt, 'art', true)
export const anchor = (id, label, icon = 'right') =>
  `<a class="circle" aria-label="${esc(label)}" href="${url(id)}">${I(icon)}</a>`
export const section = (title, action = '') =>
  `<div class="section-head"><h2>${esc(title)}</h2>${action}</div>`
export const back = (path, title = labels[path]) =>
  `<a href="${url(path)}" class="back">${I('left')}${esc(title)}</a>`
export const lead = (eyebrow, title, body = '', actions = '') =>
  `<div class="lead"><span class="eyebrow">${eyebrow}</span><h1>${title}</h1>${body ? `<p>${body}</p>` : ''}${actions ? `<div class="actions">${actions}</div>` : ''}</div>`
export const banner = (theme, image, ...text) =>
  `<section class="banner ${theme}"><div class="wrap split">${lead(...text)}<div class="ornament">${art(image)}${I('star')}${I('star')}</div></div></section>`
export const callout = (headline, p, links, cls = 'mint') =>
  `<aside class="closing ${cls}"><div class="wrap"><div><h2>${headline}</h2><p>${p}</p></div><div class="actions">${links}</div></div></aside>`
export const details = (name, content, id = '', open = false) =>
  `<details ${id ? 'id="' + id + '"' : ''} ${open ? 'open' : ''}><summary>${name}${I('plus')}</summary><div class="fold-body">${content}</div></details>`
export const row = (id, title, body, kicker = '') =>
  `<a href="${url(id)}" class="row">${kicker ? `<span class="eyebrow">${esc(kicker)}</span>` : ''}<div><h3>${esc(title)}</h3><p>${esc(body)}</p></div>${I(id.startsWith('http') ? 'out' : 'right')}</a>`
export const tile = (obj, options = '') => {
  const a = typeof obj === 'string' ? all[obj] : obj
  if (!a) throw Error('Missing ' + obj)
  return `<a ${a.app_id ? `data-recommend="${a.slug}" hidden` : ''} class="tile ${a.worldId ? 'person-tile' : ''}" href="${url(a.path)}" ${options}><div class="pic">${img(thumb(a.art, a.worldId ? 400 : 680))}</div><div><small>${esc(a.worldName || a.kind)}</small><h3>${esc(a.name)}${I('right')}</h3><p>${esc(a.line)}</p></div></a>`
}
export const tiles = (items, cls = '') => `<div class="grid ${cls}">${join(items, (o) => tile(o))}</div>`
export const panel = (id, heading, desc, body) =>
  `<section id="${id}" class="block wrap">${section(heading)}${desc ? `<p class="deck">${desc}</p>` : ''}${body}</section>`
export const control = (key, values, label) =>
  `<label class="choice"><span class="sr">${label}</span><select aria-label="${label}" name="${key}"><button type="button"><selectedcontent></selectedcontent></button><option value="">${label}</option>${join(Object.entries(values), ([v, s]) => `<option value="${esc(v)}">${esc(s)}</option>`)}</select>${I('chevron')}</label>`
export const field = (placeholder, extra = '') =>
  `<label class="query">${I('search')}<input type="search" name="q" aria-label="${placeholder}" placeholder="${placeholder}" autocomplete="off" ${extra}></label>`
export const empty = () =>
  `<div class="empty" hidden><h3>${t('没找到符合条件的内容', 'No matches for this selection')}</h3><button data-reset class="line">${t('清除条件', 'Clear filters')}${I('refresh')}</button></div>`
export const filters = (fields, label, placeholder) =>
  `<form class="filters" role="search">${field(placeholder)}${fields}<button type="reset" class="reset" aria-label="${t('重置', 'Reset')}">${I('refresh')}</button></form><div class="list-meta"><span aria-live="polite" data-total></span>${label}</div>${empty()}`
export const gallery = (
  items,
  title,
  lab = false,
) => `<div class="gallery" data-gallery role="region" aria-label="${esc(title)}">
<div class="slides">${join(
  items,
  (
    item,
    i,
  ) => `<figure ${i ? 'hidden' : ''}><button data-zoom aria-label="${esc(t('放大', 'Enlarge') + ' ' + item.title)}">${img(item.image, item.alt || item.title, '', !i)}${I('expand')}</button>
<figcaption><div class="eyebrow">${lab ? t('演示画面', 'Demonstration') : (item.target === 'hosted-web' ? t('网页版', 'Web') : item.target === 'desktop' ? t('桌面版', 'Desktop') : t('应用画面', 'Application')) + (item.sample ? t(' · 示例资料', ' · Sample data') : '')}</div><h3>${esc(item.title)}</h3><p>${esc(item.caption)}</p></figcaption></figure>`,
)}</div>
${items.length > 1 ? `<div class="frames"><button class="circle" data-dir="-1" aria-label="${t('上一幅', 'Previous image')}">${I('left')}</button><div class="thumbs">${join(items, (s, i) => `<button aria-pressed="${i === 0}" data-frame="${i}" aria-label="${esc(s.title)}">${img(s.image)}</button>`)}</div><button class="circle" data-dir="1" aria-label="${t('下一幅', 'Next image')}">${I('right')}</button></div>` : ''}</div>`
const brand = () =>
  `<a class="logo" href="${url('')}" aria-label="${t('Nimi 首页', 'Nimi homepage')}"><img src="/nimi.svg" alt="" width="45" height="38">Nimi</a>`
const locale = (path) =>
  `<a href="${translate(path, alt)}" hreflang="${alt}" class="change-lang" data-language lang="${alt}" aria-label="${t('Switch to English', '切换到中文')}">${t('EN', '中文')}</a>`
function header(page) {
  const first = page.path.split('/')[0],
    section =
      page.path === 'works/paper-plane'
        ? 'about'
        : {
            characters: 'worlds',
            collections: 'worlds',
            works: 'worlds',
            discover: 'worlds',
            tasks: 'apps',
            compare: 'apps',
            capabilities: 'platform',
            platform: 'platform',
            trust: 'about',
            philosophy: 'about',
            vision: 'about',
            sources: 'about',
            terms: 'about',
            privacy: 'about',
            'code-signing': 'about',
            help: 'home',
          }[first] || first
  const nav = join(
    ['apps', 'home', 'platform', 'worlds', 'developers', 'about'],
    (key) =>
      `<a href="${url(key)}" ${section === key ? 'aria-current="page"' : ''}>${key === 'home' ? 'Nimi Home' : labels[key]}</a>`,
  )
  const menuKeys = new Set([
    'apps',
    'home',
    'platform',
    'capabilities',
    'worlds',
    'characters',
    'discover',
    'create',
    'developers',
    'help',
    'trust',
    'about',
  ])
  const menuItem = (key, label = key === 'home' ? 'Nimi Home' : labels[key], cls = '') => {
    const active = menuKeys.has(first) ? first === key : section === key
    return `<a${cls ? ' class="' + cls + '"' : ''} href="${esc(url(key))}" ${active ? 'aria-current="page"' : ''}>${esc(label)}</a>`
  }
  const menuGroups = [
    [
      t('产品', 'Products'),
      [
        menuItem('apps'),
        menuItem('home', 'Nimi Home'),
        menuItem('platform', labels.platform),
        menuItem('capabilities'),
      ],
    ],
    [
      t('探索', 'Explore'),
      [menuItem('worlds'), menuItem('characters'), menuItem('discover'), menuItem('create')],
    ],
    [
      t('支持与关于', 'Support & about'),
      [
        menuItem('developers'),
        menuItem(docs, t('使用文档', 'Docs'), 'menu-ext'),
        menuItem('help'),
        menuItem('trust'),
        menuItem('about'),
        menuItem(account, t('登录 Nimi', 'Sign in'), 'menu-ext'),
      ],
    ],
  ]
  return `<a class="skip" href="#main">${t('跳至正文', 'Skip to content')}</a><header class="mast"><div class="wide top">${brand()}<nav aria-label="${t('主导航', 'Primary')}">${nav}</nav>
 <div class="tools"><a class="icon" href="${url('search')}" aria-label="${labels.search}" data-finder>${I('search')}</a>${locale(page.path)}${link(docs, t('文档', 'Docs'), 'head-help')}${link(account, t('登录', 'Sign in'), 'head-login')}${pill('download', labels.download, '', 'get')}
 <button class="icon menu" aria-label="${t('导航菜单', 'Navigation menu')}" aria-controls="menu" aria-expanded="false">${I('menu')}${I('close')}</button></div></div>
 <div id="menu" hidden>${join(menuGroups, ([heading, items]) => `<div class="menu-group"><span class="menu-group-label">${esc(heading)}</span>${items.join('')}</div>`)}</div></header>`
}
function footer() {
  const groups = [
    [
      t('探索', 'Explore'),
      ['apps', 'capabilities', 'compare', 'worlds', 'characters', 'create', 'discover', 'search'],
    ],
    [
      t('参与', 'Participate'),
      [
        'developers',
        [docs, t('技术文档', 'Documentation')],
        [homeRepo, 'GitHub'],
        [discord, 'Discord'],
      ],
    ],
    [
      t('使用', 'Get started'),
      [
        'download',
        ['home', 'Nimi Home'],
        ['platform', labels.platform],
        [account, t('登录账号中心', 'Account & devices')],
        'help',
      ],
    ],
    [
      t('认识 Nimi', 'Meet Nimi'),
      ['about', 'philosophy', 'vision', 'trust', 'sources', 'code-signing', 'terms', 'privacy'],
    ],
  ]
  return `<footer><div class="wrap"><div class="foot-grid">${brand()}${join(groups, ([k, list]) => `<div><h3>${k}</h3>${join(list, (i) => (Array.isArray(i) ? link(...i) : link(i)))}</div>`)}</div><div class="colophon"><span>© Nimi Network Limited</span>${link(homeRepo + '/security/advisories/new', t('安全漏洞反馈', 'Report a vulnerability'), '', 'out')}${link('#main', t('回到顶部', 'Top'), '', 'up')}</div></div></footer>`
}
export function html(page, origin) {
  const { path, title, desc, cover, cls = '', body } = page
  const name = esc(title) + (path ? ' · Nimi' : '')
  const canonical = origin + url(path),
    image = origin + (cover || '/art/day-s.webp')
  return `<!DOCTYPE html><html lang="${t('zh-CN', 'en')}"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${name}</title><meta name="description" content="${esc(desc)}"><meta name="theme-color" content="${path ? '#fffaf0' : '#9fceff'}"><link rel="icon" href="/nimi.svg"><link rel="canonical" href="${canonical}">
${join(['zh', 'en'], (l) => `<link rel="alternate" hreflang="${l === 'zh' ? 'zh-CN' : l}" href="${origin + translate(path, l)}">`)}<meta property="og:type" content="${path.includes('/') ? 'article' : 'website'}"><meta property="og:site_name" content="Nimi"><meta property="og:url" content="${canonical}"><meta property="og:title" content="${name}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${image}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${name}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${image}">
<link rel="preload" as="font" href="/fonts/dm.woff2" type="font/woff2" crossorigin>
${lang === 'zh' ? '<link rel="preload" as="font" href="/fonts/900.woff2" type="font/woff2" crossorigin>' : ''}
<link rel="stylesheet" href="/site.css"><link rel="stylesheet" href="/edition.css">${path === 'collections/fieldnotes' ? '<link rel="stylesheet" href="/fieldnotes.css"><script type="module" src="/fieldnotes.js"></script>' : ''}<link rel="stylesheet" href="/participate.css"><link rel="stylesheet" href="/finish.css"><link rel="stylesheet" href="/public-site.css">${!path ? '<link rel="stylesheet" href="/coast.css">' : ''}
<link rel="stylesheet" href="/scrollbars.css">
<link rel="stylesheet" href="/controls.css">
${body.includes('<select') ? '<link rel="stylesheet" href="/select.css">' : ''}
${path === 'apps/product' ? '<link rel="modulepreload" href="/markdown-it.js"><script type="module" src="/product.js"></script><script type="module" src="/product-markdown.js"></script>' : ''}
${path === 'home' ? '<link rel="stylesheet" href="/reuse.css"><script type="module" src="/reuse.js"></script>' : ''}
${['developers', 'home'].includes(path) ? '<link rel="stylesheet" href="/exhibits.css"><script type="module" src="/exhibits.js"></script>' : ''}
${['', 'platform', 'capabilities'].includes(path) ? '<link rel="stylesheet" href="/access.css"><script type="module" src="/access.js"></script>' : ''}
${path === 'capabilities' ? '<link rel="stylesheet" href="/capabilities.css">' : ''}
${path === 'worlds' ? '<link rel="stylesheet" href="/atlas.css"><script type="module" src="/atlas.js"></script>' : ''}
${['works/paper-plane', 'create'].includes(path) ? `<link rel="stylesheet" href="/paper.css"><link rel="stylesheet" href="/writing.css"><script type="module" src="/${path === 'create' ? 'writing' : 'opening'}.js"></script>` : ''}
<noscript><link rel="stylesheet" href="/read-only.css"></noscript>
</head><body data-lang="${lang}" data-page="${esc(path)}" class="${cls}">${header(page)}<main id="main"><noscript><div class="wrap script-note">${t('当前可阅读和访问公开链接。站内筛选、界面演示和草稿编辑需要 JavaScript。', 'Read pages and follow public links here. Filters, interactive tours and drafts require JavaScript.')} ${link('apps')} · ${link('download')} · ${link('help')}</div></noscript>${body}</main>${footer()}
<dialog id="modal" aria-labelledby="dialog-name"></dialog><div role="status" id="notice"></div>
<script type="module" src="/ui.js"></script><script type="module" src="/participate.js"></script>${path === 'create' ? '<script type="module" src="/cards.js"></script>' : ''}${!path ? '<script type="module" src="/scene.js"></script>' : ''}</body></html>`
}
