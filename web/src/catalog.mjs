import { purpose } from './find.mjs'
import { guestOrder, editionInfo, webScope, webLaunch } from './first-task.mjs'
import { activities, connections, taskList } from './activities.mjs'
import { profile as safety, quickChecks, dataRows, setupClass } from './practices.mjs'
import {
  lang,
  t,
  url,
  read,
  apps,
  curatedApps,
  genres,
  caps,
  deviceNames,
  formatSize,
  related,
  account,
  revision,
} from './data.mjs'
import {
  I,
  thumb,
  esc,
  img,
  link,
  pill,
  line,
  copy,
  join,
  back,
  banner,
  callout,
  details,
  section,
  tiles,
  panel,
  control,
  field,
  empty,
  gallery,
} from './view.mjs'
import { markdown } from './reader.mjs'

export const srcLink = (a) => a.upstream?.url || a.repository

export const platforms = (a) => a.platforms.map((k) => deviceNames()[k]).join(' · ')
const capNames = () => Object.fromEntries(Object.entries(caps).map(([k, v]) => [k, v.name]))
const mode = (a) => (a.origin === 'community' ? 'community' : a.upstream ? 'adapted' : 'native')
const taxonomy = JSON.parse(read('content/taxonomy.json'))
const scenePills = () => [
  ['all', t('全部精选', 'Featured'), ''],
  ['research-learning', t('研究与学习', 'Research & learning'), 'genre=research-learning'],
  ['creative-studio', t('创作与设计', 'Creative & design'), 'genre=creative-studio'],
  ['audio-music', t('音频与音乐', 'Audio & music'), 'genre=audio-music'],
  ['video-media', t('视频与影像', 'Video & media'), 'genre=video-media'],
  ['lifestyle', t('生活与个人', 'Everyday life'), 'genre=lifestyle'],
  ['companions-chat', t('伙伴与对话', 'Companions & chat'), 'genre=companions-chat'],
  ['guest', t('网页直开', 'Browser-ready'), 'platform=guest'],
]
function appFilters() {
  const tags = Object.fromEntries(taxonomy.tags.map((x) => [x.id, x.label[lang]]))
  const families = {
    guest: t('网页直开', 'Browser-ready'),
    web: t('支持网页版', 'Web edition'),
    desktop: t('电脑桌面版', 'Desktop edition'),
  }
  return `<div class="scene-pills" role="group" aria-label="${t('按常见场景筛选', 'Filter by scene')}">${join(
    scenePills(),
    ([id, label, filter]) =>
      `<button type="button" class="scene-pill" data-scene="${id}" data-scene-filter="${filter}" aria-pressed="${id === 'all'}">${esc(label)}</button>`,
  )}</div>
 <form class="filters catalog-find" role="search">
 ${field(t('按名称、用途或场景搜索', 'Search by app, task or topic'))}
 ${control('platform', families, t('全部方式', 'All editions'))}
 ${control('genre', genres, t('全部分类', 'All categories'))}
 <button type="button" class="line more-filters" aria-expanded="false" aria-controls="conditions">${I('filter')}${t('更多筛选', 'More filters')} <span></span></button>
 ${control('sort', { updated: t('最近更新', 'Recently updated'), name: t('名称 A–Z', 'By name') }, t('精选推荐', 'Featured'))}
 <button type="reset" class="reset" aria-label="${t('清空所有筛选', 'Clear all filters')}">${I('refresh')}</button>
 <div id="conditions">
 ${control('os', { macos: 'macOS', windows: 'Windows' }, t('电脑系统', 'Desktop OS'))}
 ${control('tag', tags, t('使用场景', 'Topics'))}
 ${control('cap', capNames(), t('全部能力', 'All capabilities'))}
 ${control('origin', { native: t('Nimi 原生', 'Nimi originals'), adapted: t('开源适配', 'Adaptations'), community: t('社区作品', 'Community') }, t('所有来源', 'All origins'))}
 ${control('setup', { text: t('桌面仅需文字模型', 'Text required only'), optional: t('桌面未列必需项', 'No required desktop models'), noaccount: t('无需第三方账号', 'No third-party account'), needaccount: t('需第三方账号', 'Needs third-party account') }, t('使用条件', 'Requirements'))}
 </div></form>
 <p class="note" data-page-change hidden>${t('目录已更新。保留了有效筛选，从匹配结果的第一项开始显示。', 'The catalog has changed. Showing all matching results from the start.')}</p>
 <p class="guest-find-note note">${t('以下应用支持在浏览器免登录直接打开体验基础功能；如需连接自己的 AI 模型或使用桌面版，可搭配 Nimi Home。', 'These web apps open directly without signing in. Connect Nimi Home later for your own models or desktop editions.')}</p>
 <div class="list-meta"><span aria-live="polite" data-total></span>${line('trust#directory', t('精选与收录原则', 'Curation & listing policy'))}</div>${empty()}`
}

const badge = (a) => (a.sensitiveAdult ? '<b class="age">18+</b>' : '')
const pcReq = () => t('桌面版统一通过 Nimi Home 安装。', 'Install desktop apps through Nimi Home.')
const webReq = () =>
  t(
    '使用网页版的个人 AI 能力时，需登录同账号并连接在线的主电脑。',
    'Personal AI features on the web require signing in to the same account and connecting to an online primary PC.',
  )
const tags = (a) =>
  [
    a.name,
    a.alias,
    a.id,
    a.summary,
    a.line,
    a.upstream?.name,
    a.upstream?.url,
    a.technical?.author,
    a.app_id,
    a.license,
    ...a.capabilities,
    a.kind,
    ...a.capabilities.map((k) => caps[k]?.name),
    ...a.tag_ids,
    purpose(a),
  ].join(' ')
function cardPlatforms(a) {
  const os = []
  if (a.platforms.includes('mac')) os.push('macOS')
  if (a.platforms.includes('windows')) os.push('Windows')
  if (!os.length && a.guest) return t('仅网页版', 'Web only')
  if (!os.length && a.canOpenWeb) return t('桌面包准备中', 'Desktop package in progress')
  if (os.length === 1) return t('仅 ' + os[0], os[0] + ' only')
  return os.join(' · ')
}
function cardCondition(a) {
  if (a.guest)
    return `<b class="guest-mark">${t('网页直开', 'Browser-ready')}</b><small class="scope-preview">${esc(webScope(a))}</small>`
  if (!a.pc_targets.length && a.canOpenWeb && a.webInfo.mode === 'pc-app-tunnel')
    return `<b class="card-cond">${t('网页版（需电脑端运行）', 'Web edition (host app required)')}</b>`
  return `<b class="card-cond">${t('通过 Nimi Home 安装', 'Install via Nimi Home')}</b>`
}
export const appCard = (
  a,
) => `<article class="app-card" id="app-${a.id}" data-tier="${a.tier}" data-curated-rank="${a.curatedRank}" data-sensitive="${a.sensitiveAdult ? 'true' : 'false'}" data-guest-order="${guestOrder(a)}" data-tag="${a.tag_ids.join(' ')}" data-updated="${esc(a.updated_at)}" data-os="${a.platforms
  .filter((k) => k !== 'web')
  .map((k) => (k === 'mac' ? 'macos' : k))
  .join(
    ' ',
  )}" data-item data-text="${esc(tags(a))}" data-setup="${setupClass(a)}" data-name="${esc(a.name + ' ' + a.alias)}" data-genre="${[a.primary_genre, ...a.secondary_genres].join(' ')}" data-platform="${[a.pc_targets.length ? 'desktop' : '', a.canOpenWeb ? 'web' : '', a.guest ? 'guest' : ''].join(' ')}" data-origin="${mode(a)}" data-cap="${a.capabilities.join(' ')}" data-id="${a.id}">
<a href="${url(a.path)}"><div class="cover">${img(thumb(a.art, 680), a.media.capsule_wide.alt?.[lang] || '')}${badge(a)}</div>
<div class="ap-name">${img(thumb(a.icon))}<div><h3>${esc(a.name)}</h3><small>${a.kind} · ${a.originLabel}</small></div></div><p>${esc(a.line)}</p>${cardCondition(a)}</a>
<div class="app-meta"><span>${cardPlatforms(a)}</span><div class="card-actions">${a.canOpenWeb && a.guest ? `<a class="launch quick" target="_blank" rel="noopener noreferrer" href="${esc(a.web.url)}" aria-label="${esc(t('打开网页版 ', 'Open web app ') + a.name)}">${t('打开网页版', 'Open web app')} ${I('out')}</a>` : ''}<button data-add="${a.id}" aria-pressed="false" aria-label="${esc(t('对比 ', 'Compare ') + a.name)}">${I('plus')}${I('check')}${t('对比', 'Compare')}</button></div></div></article>`
export const tray = () =>
  `<div class="tray" hidden><div data-picked></div><button class="clear-picks" aria-label="${t('清空对比', 'Clear selection')}">${I('close')}</button>${pill('compare', t('查看对比', 'Compare'))}</div>`
export function catalog() {
  const title = t('应用商店', 'Apps'),
    desc = t(
      '挑一款适合手头工作的应用。默认按精选推荐排序，所有桌面版均可通过 Nimi Home 一键安装并共用你配好的 AI 模型。',
      'Pick a tool for what you are working on. Sorted by curated quality—install any desktop edition through Nimi Home and reuse the AI models you already set up.',
    )
  const ordered = curatedApps(apps)
  return {
    path: 'apps',
    title,
    desc,
    cover: '/art/kit.webp',
    body:
      banner(
        'butter compact',
        'kit',
        t('Nimi 应用', 'Nimi apps'),
        title,
        desc,
        line('platform#lab', t('体验 20 项 AI 能力', 'Explore 20 AI capabilities')) +
          line('compare', t('对比应用', 'Compare apps')),
      ) +
      `<section class="wrap catalog-tasks catalog-tasks-top" id="tasks-guide">${section(t('按任务挑应用', 'Pick by task'), line('discover#tasks', t('全部任务指南', 'All task guides')))}${taskList()}</section>` +
      `<section id="browse" class="wrap block browse" data-browser>${appFilters()}
 <div class="layout-switch" role="group" aria-label="${t('显示方式', 'Layout')}"><button data-layout="list">${t('紧凑列表', 'List')}</button><button data-layout="grid">${t('封面', 'Covers')}</button></div>
 <div class="grid app-grid">${join(ordered, appCard)}</div>
 <div class="catalog-more" data-catalog-more hidden><button type="button" class="pill outline" data-show-all-apps>${t('展开全部 ' + ordered.length + ' 款应用', 'Show all ' + ordered.length + ' apps')}</button></div>${tray()}<div class="note">${t('目录快照更新于', 'Reviewed catalog snapshot')} · ${revision.date}（<code>${revision.revision.slice(0, 8)}</code>）　${pcReq()}${webReq()}</div></section>` +
      callout(
        t('正在做自己的应用？', 'Building an app?'),
        t(
          '从一次模型调用开始，保留自己的界面、服务和仓库。',
          'Try one model call. Keep your interface, services and repository.',
        ),
        pill('developers'),
        'lavender',
      ),
  }
}
const byCopyright = {
  'bolt-diy': 'StackBlitz, Inc. and bolt.diy contributors',
  moneyprinterturbo: 'Harry',
  'io-github-nimiplatform-ai-pose-gallery-zh': 'Anhao',
}
const access = () => ({
  'runtime.consume': t('调用 Nimi AI 能力', 'Uses AI models via Nimi'),
  'remote.tunnel': t('支持浏览器远程连回主电脑', 'Remote access to your PC'),
  'integration.provide': t('向其他应用提供工具', 'Provides tools to other apps'),
  'integration.consume': t('调用其他应用工具', 'Calls other app tools'),
  'app.activity': t('应用动态提醒', 'Activity & reminders'),
  'realm.data': t('Realm 账号数据', 'Realm account data'),
})
const releases = (a) =>
  Object.entries(a.pc_target_releases || {})
    .map(([k, v]) => [
      {
        'macos-aarch64': 'macOS · Apple Silicon',
        'windows-x86_64': 'Windows · x64',
        'desktop-universal': 'macOS · Windows',
      }[k] || k,
      'v' + v.version + '　' + formatSize(v.size),
    ])
    .concat(a.web ? [[t('网页版', 'Web'), 'v' + a.web.version]] : [])
const storage = (a) =>
  a.technical?.storage_policy?.kind === 'app-owned-os-storage'
    ? t('应用管理本机存储', 'Managed by the app')
    : a.technical?.storage_policy?.kind === 'nimi-mediated-default'
      ? t('由 Nimi 管理', 'Managed by Nimi')
      : t('未单独声明', 'No separate declaration')

// Unified honest action hierarchy:
// 1. Guest Web (30): primary = Open web, secondary = Desktop install (if desktop)
// 2. Desktop + Host-Required Web (Direct Auth or PC-App Tunnel, 16): primary = Desktop install,
//    secondary = outline Web app (requires PC online)
// 3. Desktop-less PC-App Tunnel (1, DeepTutor): muted status "桌面包准备中",
//    secondary outline Web app (requires desktop app) + Source project link
// 4. Desktop Only (4): primary = Desktop install
function firstUse(a) {
  const desk = a.pc_targets.length > 0
  const isTunnel = a.canOpenWeb && a.webInfo.mode === 'pc-app-tunnel'
  const isDirectAuth = a.canOpenWeb && !a.guest && a.webInfo.mode === 'direct'
  let actions = ''
  let note = ''
  if (a.guest) {
    actions =
      webLaunch(a, true, false) +
      (desk ? pill('#install', t('桌面版安装', 'Desktop install'), 'down', 'outline') : '')
    note =
      webScope(a) +
      (desk
        ? t(' 需要完整本机能力时，可通过 Nimi Home 安装桌面版。', ' Install the desktop edition through Nimi Home for full local features.')
        : t(' 使用 AI 辅助功能时需连接 Nimi。', ' Connect Nimi when using AI features.'))
  } else if ((isDirectAuth || isTunnel) && desk) {
    actions =
      pill('#install', t('桌面版安装', 'Desktop install'), 'down') +
      webLaunch(a, true, true, t('网页版（需电脑在线）', 'Web app (requires PC online)'))
    note = isTunnel
      ? t(
          '通过 Nimi Home 安装桌面版；网页版需登录 Nimi 并保持主电脑上的应用运行。',
          'Install the desktop edition in Nimi Home. The web edition requires signing in and keeping the desktop app running on your PC.',
        )
      : t(
          '通过 Nimi Home 安装桌面版；网页版需登录 Nimi 并连接在线的主电脑。',
          'Install the desktop edition in Nimi Home. The web edition requires signing in and connecting to your online PC.',
        )
  } else if (isTunnel && !desk) {
    actions =
      `<span class="status-pill">${t('桌面包准备中', 'Desktop package in progress')}</span>` +
      webLaunch(a, true, true, t('打开网页版（需电脑端运行）', 'Open web app (requires desktop app)')) +
      link(a.repository, t('查看源项目', 'Source project'), 'line', 'out')
    note = t(
      '当前目录暂未上架桌面安装包，请先查看源项目了解获取方式。网页版需登录 Nimi 并连接主电脑上运行的 ' + a.name + '。',
      'No desktop installer is listed in this catalog yet—check the source project first. The web edition requires signing in and connecting to ' +
        a.name +
        ' running on your PC.',
    )
  } else if (isDirectAuth) {
    actions = webLaunch(a, true, true, t('网页版（需电脑在线）', 'Web app (requires PC online)'))
    note = webScope(a)
  } else if (desk) {
    actions = pill('#install', t('桌面版安装', 'Desktop install'), 'down')
    note = t(
      '桌面应用（支持 ' + platforms(a) + '），通过 Nimi Home 安装。',
      'Desktop app (' + platforms(a) + '), installed through Nimi Home.',
    )
  } else {
    note = webScope(a) || t('暂未提供可用入口。', 'No launch entry currently available.')
  }
  return `<div class="start-spec"><strong>${cardPlatforms(a) || t('暂无已核实入口', 'No verified entry')}</strong>
 <p>${esc(note)}</p></div>
 <div class="actions">${actions}${copy()}</div>
 ${a.canOpenWeb ? `<a class="line bridge" hidden data-home-return="${esc(a.slug)}" href="${new URL(account).origin}/account/apps/${encodeURIComponent(a.slug)}?lang=${lang}">${t('回到 Nimi Home 查看接入状态', 'Check access in Nimi Home')}${I('out')}</a>` : ''}
 `
}
function trial(a) {
  return `<div class="product-preview"><div class="hero-art">${img(thumb(a.art, 1050), a.media.capsule_wide?.alt?.[lang] || a.name, '', true)}</div></div>`
}

const dl = (rows) =>
  `<dl class="spec">${join(rows.filter(Boolean), ([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>`
const repoLink = (href, name) =>
  link(href, name || href.replace('https://github.com/', ''), 'inline', 'out')
function sourceTable(a) {
  const tech = a.technical
  return dl([
    !a.upstream && [
      t('发行方', 'Publisher'),
      esc(a.publisher.display_name[lang]) + ' · ' + a.originLabel,
    ],
    a.upstream && [t('上游项目', 'Upstream project'), repoLink(a.upstream.url)],
    [
      t('发行资料中的署名', 'Credit in this release'),
      esc(
        tech?.author ||
          (a.id === 'open-pencil' &&
            t('Danila Poyarkov 与 OpenPencil 贡献者', 'Danila Poyarkov and OpenPencil contributors')) ||
          t('未单独列出。可查原项目和许可。', 'No separate credit. See the project and license.'),
      ),
    ],
    byCopyright[a.slug] && [t('许可中的版权署名', 'Copyright notice'), byCopyright[a.slug]],
    a.upstream && [t('适配与发行', 'Adapted and published by'), esc(a.publisher.display_name[lang])],
    [t('本版源码', 'Source for this edition'), repoLink(a.repository)],
    [t('许可证', 'License'), esc(a.license)],
    [t('本机存储', 'Local storage'), storage(a)],
    [t('目录更新', 'Listing updated'), esc(a.updated_at.slice(0, 10)) + ' UTC'],
    [t('应用标识', 'Application ID'), `<code>${a.app_id}</code>`],
    [
      t('问题反馈', 'Support'),
      repoLink(
        tech?.support_url || a.publisher?.support_url || a.repository,
        t('联系项目维护者', 'Project support'),
      ),
    ],
  ])
}
export function modelLinks(a) {
  return join(a.capabilities, (k) => link('capabilities#' + k, caps[k].name, 'tag', 'right'))
}
const accessText = (a) =>
  a.technical?.app_access?.map((key) => `<li>${access()[key] || key} <code>${key}</code></li>`).join('')
const accessPlain = (a) =>
  a.technical?.app_access?.map((key) => `<li>${access()[key] || key}</li>`).join('')
const disclosure = (name, o) => (o ? details(name, `<pre>${esc(JSON.stringify(o, null, 2))}</pre>`) : '')
function threeThings(a) {
  const tech = a.technical
  const data = safety(a)
  const unknown = t('未提供此项', 'Not specified')
  const reqCaps = (tech?.ai_slots || [])
    .filter((s) => s.required)
    .map((s) => caps[s.capability_contract]?.name || s.capability_contract)
  const accountLabel =
    {
      optional: t('可选（不强求）', 'Optional'),
      none: t('不需要', 'Not needed'),
      required: t('需要另行配置', 'Required'),
    }[data?.data_practices?.third_party_account] || unknown
  return `<aside class="three-things">
 <div class="three-things-head"><span class="eyebrow">${t('使用前先看这三件事', 'Three things to know first')}</span>${line('#permissions', t('查看完整权限与数据声明', 'Full permissions & data'), 'down')}</div>
 <dl class="three-things-grid">
  <div><dt>${t('需要的 AI 能力', 'AI capability needed')}</dt><dd>${reqCaps.length ? esc([...new Set(reqCaps)].join(' · ')) : t('按功能按需选用，不强求预先配齐', 'Optional per feature')}</dd></div>
  <div><dt>${t('数据存在哪里', 'Where data stays')}</dt><dd>${storage(a)}</dd></div>
  <div><dt>${t('是否要另注册账号', 'Separate account')}</dt><dd>${accountLabel}</dd></div>
 </dl></aside>`
}
function declaration(a) {
  const tech = a.technical
  const data = safety(a)
  const unknown = t('未提供此项', 'Not specified')
  return `<div class="copybody">
 ${quickChecks(a)}
 <h3>${t('模型与能力', 'Models & capabilities')}</h3><div class="tags">${modelLinks(a)}</div>
 <p>${t('安装和授权是分开的，应用只能调用你批准的能力；使用云模型时按服务商规则计费。', 'Installation and permission stay separate—apps only use capabilities you approve. Cloud models are billed by your provider.')} ${line('help#model-cost', t('费用说明', 'Costs'))}</p>
 </div>
 ${editionInfo(a)}
 ${details(
   t('查阅权限明细与原始技术声明', 'Inspect permissions & original declarations'),
   `
 ${accessText(a) ? `<h4>${t('声明的访问范围', 'Declared access')}</h4><ul>${accessText(a)}</ul>` : ''}
 ${tech?.ai_slots?.length ? `<h4>${t('模型槽位明细', 'Model slots')}</h4>` + dl(tech.ai_slots.map((v) => [esc(v.slot_id), esc(caps[v.capability_contract]?.name || v.capability_contract) + ' · ' + (v.required ? t('必需', 'Required') : t('可选', 'Optional'))])) : ''}
 <h4>${t('数据与服务细节', 'Data & service details')}</h4>
 ${dl([[t('发行方直接外联', 'Direct publisher network access'), data?.data_practices?.publisher_direct_external_network == null ? unknown : data.data_practices.publisher_direct_external_network ? t('声明有', 'Declared') : t('声明无', 'Declared absent')], ...dataRows(a)])}
 ${disclosure(t('本机存储声明', 'Storage declaration'), tech?.storage_policy)}
 ${disclosure(t('桌面安全声明', 'Desktop safety declaration'), tech?.safety_profile)}
 ${disclosure(t('网页安全声明', 'Web safety declaration'), a.web?.safety_profile)}
 ${disclosure(t('模型配置声明', 'Model slot declarations'), tech?.ai_slots)}`,
 )}`
}
function install(a) {
  const desktop = a.pc_targets.length > 0
  return `<aside class="install" id="install">
 <div class="edition-list"><h2>${t('获取与安装', 'Get started')}</h2>
 ${dl(releases(a))}<small class="fine">${t(`目录快照 ${revision.date} · 实时版本以 Nimi Home 应用目录及网页端当前发布为准。`, `Snapshot ${revision.date} · Nimi Home and web editions serve the latest approved release.`)}</small>${copy(t('复制应用地址', 'Copy app link'))}</div>
 <div class="routes">
 ${
   desktop
     ? `<div><h3>${t('桌面版安装（通过 Nimi Home）', 'Desktop install via Nimi Home')}</h3>
 <p>${t('1. 还没装 Nimi Home？先下载并登录。2. 打开 Nimi Home →「应用」，搜索 ', '1. Install and sign in to Nimi Home. 2. Open Apps in Home and search for ')}<b>${esc(a.name)}</b>${t('，确认权限后一键安装。', ' to install.')}</p>${pill('download?app=' + a.id, t('下载 Nimi Home', 'Download Nimi Home'), 'download')}</div>`
     : ''
 }
 ${
   a.canOpenWeb
     ? `<div><h3>${t('网页版', 'Web edition')}</h3>
 <p>${webScope(a)}</p>${webLaunch(a, false)} ${line('help#network', t('连接帮助', 'Connection help'))}</div>`
     : ''
 }
 ${a.upstream ? `<div><h3>${t('原版软件', 'Original project')}</h3><p>${t('原项目有自己的发行方式和使用条件。', 'The original project sets its own terms and distribution options.')}</p>${line(a.upstream.url, a.upstream.name, 'out')}</div>` : ''}
 </div></aside>`
}
// Storefront copy can predate withdrawal of one edition. Replace affected
// instructions as a paragraph, never leave an embedded launch link behind.
function editionCopy(value) {
  const allowed = new Set(apps.filter((a) => a.canOpenWeb).map((a) => new URL(a.web.url).origin))
  return value
    .split(/\n\n+/)
    .map((paragraph) => {
      const links = paragraph.match(/https:\/\/[a-z0-9.-]+\.nimi\.xyz\b/gi) || []
      return links.some((h) => !allowed.has(new URL(h).origin))
        ? t(
            '此段涉及当前目录未列出的网页版本。可用版本请以本页获取入口为准。',
            'This part refers to an unlisted web edition. See the available versions on this page.',
          )
        : paragraph
    })
    .join('\n\n')
}
export function appDetail(a) {
  const local = a.local,
    tech = a.technical
  const guide = markdown(
    editionCopy(local.introduction_markdown)
      .replace('[Chatbox connection guide]', '[Chatbox documentation]')
      .replace('[官方接入说明]', '[官方文档]')
      .replace(/^# .+\n/, '')
      .trim(),
    2,
  )
  const notes = editionCopy(tech?.release_notes_markdown || '')
  return {
    path: a.path,
    title: a.name,
    desc: a.line,
    cover: a.art,
    cls: 'product',
    body: `
 <section class="product-header" style="--brand:${/^#[a-f0-9]{6}$/i.test(a.accent_color) ? a.accent_color : '#5197ec'}">
 <div class="wrap">${back('apps')}<div class="product-intro">
 <div><div class="identity">${img(thumb(a.icon), '', '', true)}<div><div class="eyebrow">${a.kind} · ${a.originLabel} ${badge(a)}${!a.sensitiveAdult && safety(a)?.intended_audience === 'adult' ? ' · ' + (a.id === 'parentos' ? t('面向家长', 'For parents') : t('面向成年人', 'For adults')) : ''}</div><h1>${esc(a.name)}</h1></div></div>
 <p class="pitch">${esc(a.summary)}</p><div class="provenance">${esc(a.publisher.display_name[lang])} ${a.upstream ? t('适配 · 开源软件', 'adaptation · Open source') : t('原生应用', 'original app')} · <a href="#source">${t('查看源码与许可', 'Source & license')}</a></div>
 ${firstUse(a)}</div>
 ${trial(a)}
 </div></div></section>
 <div class="wrap jump">${line('#tour', t('看应用', 'Tour'), 'down')}${line('#install', t('获取与安装', 'Get started'), 'down')}${line('#guide', t('使用指南', 'Guide'), 'down')}${line('#permissions', t('权限与数据', 'Permissions'), 'down')}${line('#source', t('来源与版本', 'Provenance'), 'down')}${link('compare?ids=' + a.id, t('添加对比', 'Compare'), '', 'plus')}</div>
 <section id="tour" class="wrap block split-story"><div><h2>${esc(a.line)}</h2>${join(local.highlights || [], (h, i) => `<div class="highlight"><b>0${i + 1}</b><div><h3>${esc(h.title)}</h3><p>${esc(h.description)}</p></div></div>`)}</div>
 ${gallery(a.shots, a.name)}</section>
 <div class="wash"><div class="wrap block">${threeThings(a)}<div class="reader-grid">${install(a)}<div class="guide"><h2>${t('了解这款应用', 'About this app')}</h2>
 <details id="guide" class="product-fold"><summary><span>${t('使用指南', 'User guide')}<small>${t('工作步骤、配置与限制', 'Workflow, setup and limitations')}</small></span>${I('plus')}</summary><div class="prose">${guide}</div></details>
 <details id="permissions" class="product-fold"><summary><span>${t('权限与数据', 'Permissions & data')}<small>${t('需要的模型、数据存储和对外连接', 'Models, storage and network access')}</small></span>${I('plus')}</summary>${declaration(a)}</details>
 <details id="source" class="product-fold"><summary><span>${t('来源与版本', 'Provenance')}<small>${t('作者、适配、许可与反馈', 'Credits, license and support')}</small></span>${I('plus')}</summary>${sourceTable(a)}
 ${tech?.license?.text ? details(t('查看许可原文', 'Full license'), `<pre>${esc(tech.license.text)}</pre>`) : ''}
 ${notes ? details(t('发行说明 · 原文', 'Release notes · original'), `<div class="prose">${markdown(notes, 2)}</div>`) : ''}
 ${line('sources', t('资料与更新方式', 'About this catalog'))}</details>
 </div></div></div></div>
 ${connections(a)}
 ${related(a).length ? panel('near', t('相关工具', 'Related tools'), '', tiles(related(a))) : ''}`,
  }
}
export function comparison() {
  const title = t('对比应用', 'Compare apps')
  const desc = t(
    '最多选三款。比较安装条件、原作者、模型和权限，再决定要用哪一款。',
    'Pick up to three apps to compare requirements, origins, models and permissions.',
  )
  const ordered = curatedApps(apps)
  const presets = [
    [
      'open-notebook,note-gen,paperless-ai',
      t('读论文与整理笔记', 'Papers & notes'),
      'Open Notebook · NoteGen · Paperless-AI',
    ],
    [
      'next-ai-draw-io,open-pencil,drawnix',
      t('流程图、白板与设计', 'Diagrams & design'),
      'Next AI Draw.io · OpenPencil · Drawnix',
    ],
    [
      'overtone,opendaw,voicestudio',
      t('音乐创作与声音工坊', 'Music & voice'),
      'Overtone · openDAW · VoiceStudio',
    ],
  ]
  return {
    path: 'compare',
    title,
    desc,
    body: `<section class="wrap block compare">
 ${back('apps')}<h1>${title}</h1><p class="deck">${desc}</p>
 <div class="compare-bar">${control('add', Object.fromEntries(ordered.map((a) => [a.id, a.name + (a.sensitiveAdult ? ' (18+)' : '')])), t('添加一款应用', 'Add an app'))}${copy(t('分享这组对比', 'Share comparison'))}</div>
 <div class="compare-presets" data-compare-presets><span class="eyebrow">${t('一键对比热门组合', 'Quick compare presets')}</span><div class="preset-chips">${join(presets, ([ids, label, sub]) => `<button type="button" class="preset-chip" data-compare-preset="${ids}"><b>${esc(label)}</b><small>${esc(sub)}</small></button>`)}</div></div>
 <div class="task-picker"><div><label>${t('我要做什么', 'My task')}${control('task', Object.fromEntries(activities().map((o) => [o.id, o.name])), t('自由对比', 'Compare freely'))}</label><label>${t('我的设备', 'My device')}${control('device', { mac: 'Mac · Apple silicon', windows: 'Windows x64', web: t('网页 · 已有主电脑', 'Web with host'), phone: t('只有手机', 'Phone only') }, t('不限制', 'Any device'))}</label></div><div data-options></div><div data-verdict aria-live="polite"></div></div>
 <details class="model-check" hidden><summary>${t('已有的模型，能接着用吗？', 'Can I keep using my models?')}${I('plus')}</summary>
<p>${t('勾选你已经准备好的能力，核对桌面必需项和所选任务用到的能力。勾选仅在本标签页暂存，不会加入分享链接。本页不会探测电脑或连接模型。', 'Select the capabilities you already have. Check desktop requirements and the selected task. Selections stay in this tab and out of shared links. No device scan or model connection.')}</p>
<div class="slot-options"></div><button class="line slot-clear" type="button" hidden>${t('清空本标签页的勾选', 'Clear selections in this tab')}</button><div class="matches" aria-live="polite"></div>
<small>${t('同类能力可能对输入格式、上下文长度或硬件有不同要求。请按具体模型和版本复核。', 'Check input formats, context length and hardware for each model and release.')}</small>
 <div class="sheet-export"><button type="button" class="line" data-save-fit>${I('download')}${t('下载核对清单', 'Download checklist')}</button><span>${t('Markdown 文件包含上面的勾选与版本信息。', 'The Markdown file includes your checks and release versions.')}</span></div></details>
 <p class="deck" data-common aria-live="polite"></p>
 <div class="compare-tools"></div>
 <div class="matrix" hidden><div class="table-wrap" tabindex="0"><table></table></div>
 <small>${t('按发行方声明对比。未列必需能力不等于所有操作都能离线完成。', 'Based on publisher declarations. An empty required list does not mean every feature works offline.')}</small></div>
<div class="comparison">${join(
      ordered,
      (
        a,
      ) => `<article hidden data-compare="${a.id}"><button class="icon" aria-label="${esc(t('移除 ', 'Remove ') + a.name)}" data-remove>${I('close')}</button>
 ${img(thumb(a.icon))}<h2>${esc(a.name)}${a.sensitiveAdult ? ' ' + badge(a) : ''}</h2><p>${esc(a.line)}</p>${line(a.path, t('查看应用', 'View app'))}
 ${dl([
   [t('平台', 'Platforms'), cardPlatforms(a)],
   [t('来源', 'Origin'), a.originLabel],
   [
     t('版本', 'Versions'),
     releases(a)
       .map((v) => v.join(' '))
       .join('<br>'),
   ],
   [t('存储', 'Storage'), storage(a)],
   [t('授权', 'Access'), `<ul>${accessPlain(a) || '—'}</ul>`],
   [t('许可', 'License'), esc(a.license)],
   [t('原作', 'Origin project'), repoLink(srcLink(a))],
 ])}<div class="tags">${modelLinks(a)}</div></article>`,
    )}</div>
 <p class="note">${pcReq()} ${webReq()}</p></section>`,
  }
}
