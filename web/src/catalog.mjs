import { activities, taskList } from './activities.mjs'
import { t, url, apps, curatedApps, caps, formatSize } from './data.mjs'
import { I, thumb, esc, img, link, pill, line, actionLinks, join, back, banner, callout, details, section, control } from './view.mjs'

export const srcLink = (a) => a.upstream?.url || a.repository

function filterGroup(key, label, choices, descriptionId) {
  return `<div class="catalog-options" role="group" aria-label="${label}" data-filter="${key}"${descriptionId ? ` aria-describedby="${descriptionId}"` : ''}>
    <span>${label}</span><input type="hidden" name="${key}">
    <div>${join(Object.entries(choices), ([value, name]) => `<button type="button" data-value="${value}" aria-pressed="false">${name}</button>`)}</div>
  </div>`
}

function appFilters() {
  const policy = esc(t('精选与收录原则', 'Curation & listing policy'))
  const search = t('搜索应用或用途', 'Search apps')
  const families = {
    web: t('有网页版', 'Web edition'),
    guest: t('网页直开', 'Guest preview'),
    desktop: t('有桌面版', 'Desktop edition'),
    bundled: t('随 Nimi Home 提供', 'Included with Nimi Home'),
  }
  return `<form class="filters catalog-find" role="search" aria-label="${t('查找应用', 'Find apps')}">
 <div class="scene-pills" role="group" aria-label="${t('应用分类', 'App categories')}" data-filter="genre"></div>
 <div class="catalog-toolbar">
   <div class="query">
     <label for="app-query">${I('search')}<span class="sr">${search}</span></label>
     <div class="catalog-active" hidden></div>
     <div class="catalog-term">
       <input id="app-query" type="search" name="q" placeholder="${search}" maxlength="160" autocomplete="off" aria-describedby="app-scope">
       <button type="button" class="catalog-clear" hidden>${t('清除筛选', 'Clear filters')}</button>
     </div>
     <span id="app-scope" class="sr"></span>
   </div>
   <input type="hidden" name="genre">
   <button type="button" class="more-filters" aria-expanded="false" aria-controls="conditions">${I('filter')}${t('筛选', 'Filters')}<span hidden></span></button>
   <div class="list-meta">
     <span role="status" data-total></span>
     <div class="catalog-sort">
       ${control('sort', { updated: t('最近更新', 'Recently updated'), name: t('名称 A–Z', 'By name') }, t('推荐排序', 'Recommended'))}
       <a class="icon" href="${url('trust#directory')}" aria-label="${policy}">
         ${I('info')}<span class="catalog-tip" aria-hidden="true">${policy}</span>
       </a>
     </div>
     <button type="button" data-pick-mode aria-controls="catalog-apps" hidden>${t('挑选对比', 'Compare')}</button>
     <div class="layout-switch" role="group" aria-label="${t('显示方式', 'Layout')}"><button type="button" data-layout="grid">${t('封面', 'Covers')}</button><button type="button" data-layout="list">${t('列表', 'List')}</button></div>
   </div>
 </div>
 <div id="conditions" hidden>
   ${filterGroup('platform', t('使用方式', 'Edition'), families, 'edition-help')}
   ${filterGroup('os', t('桌面系统', 'Desktop OS'), { macos: 'macOS', windows: 'Windows' })}
   <button type="button" class="catalog-collapse">${t('收起筛选', 'Hide filters')}${I('chevron')}</button>
   <div class="catalog-facets">
     ${control('tag', {}, t('使用场景', 'Topic'))}
     ${control('cap', Object.fromEntries(Object.entries(caps).map(([key, value]) => [key, value.name])), t('AI 能力', 'AI capability'))}
     ${control('origin', { native: t('Nimi 原生', 'Nimi originals'), adapted: t('开源适配', 'Adaptations'), community: t('社区作品', 'Community') }, t('应用来源', 'Origin'))}
     <small id="edition-help">${t(
       '网页直开支持访客预览。使用个人 AI 能力时，需登录同一账号并连接在线的主电脑。',
       'Guest previews open without signing in. To use personal AI, sign in with the same account and connect to your primary PC while it’s online.',
     )}</small>
   </div>
 </div>
 </form>
 <p class="note" data-page-change hidden>${t('目录已更新。保留了有效筛选，从匹配结果的第一项开始显示。', 'The catalog has changed. Showing all matching results from the start.')}</p>
 <div class="empty" hidden><h3>${t('没有符合条件的应用', 'No matching apps')}</h3><button type="button" data-reset class="line">${t('撤销上一步', 'Undo last change')}</button></div>`
}

const badge = (a) => (a.sensitiveAdult ? '<b class="age">18+</b>' : '')
const pcReq = () => t('桌面版统一通过 Nimi Home 安装。', 'Install desktop apps through Nimi Home.')
const webReq = () =>
  t(
    '使用网页版的个人 AI 能力时，需登录同账号并连接在线的主电脑。',
    'Personal AI features on the web require signing in to the same account and connecting to an online primary PC.',
  )
function cardPlatforms(a) {
  const os = []
  if (a.platforms.includes('mac')) os.push('macOS')
  if (a.platforms.includes('windows')) os.push('Windows')
  if (!os.length && a.canOpenWeb) return t('仅网页版', 'Web only')
  if (os.length === 1) return t('仅 ' + os[0], os[0] + ' only')
  return os.join(' · ')
}
export const tray = () =>
  `<div class="tray" hidden><div data-picked></div><button class="clear-picks" aria-label="${t('清空对比', 'Clear selection')}">${I('close')}</button>${pill('compare', t('查看对比', 'Compare'), 'right')}</div>`
export function catalog() {
  const title = t('应用商店', 'Apps'),
    desc = t(
      '挑一款适合手头工作的应用。所有桌面版都可通过 Nimi Home 一键安装，共用你配好的 AI 模型。',
      'Pick a tool for what you are working on. Install any desktop edition through Nimi Home and reuse the AI models you already set up.',
    )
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
        pill('compare', t('对比应用', 'Compare apps'), '') +
          actionLinks(line('platform#lab', t('探索 AI 能力样例', 'Explore AI samples'))),
      ) +
      `<section class="wrap catalog-tasks catalog-tasks-top" id="tasks-guide">${section(t('任务指南', 'Task guides'), line('discover#tasks', t('全部任务指南', 'All task guides')))}${taskList({ showApps: true, limit: 4 })}</section>` +
      `<section id="browse" class="wrap block browse" data-browser>${appFilters()}
 <div class="grid app-grid" id="catalog-apps"></div>
 <div class="catalog-more" data-catalog-more hidden><button type="button" class="pill outline" data-load-page>${t('显示更多', 'Show more')}</button></div>
 ${tray()}</section>` +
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

const dl = (rows) =>
  `<dl class="spec">${join(rows.filter(Boolean), ([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>`
const repoLink = (href, name) =>
  link(href, name || href.replace('https://github.com/', ''), 'inline', 'out')
export function modelLinks(a) {
  return join(a.capabilities, (k) => link('capabilities#' + k, caps[k].name, 'tag', 'right'))
}
const accessPlain = (a) =>
  a.technical?.app_access?.map((key) => `<li>${access()[key] || key}</li>`).join('')
export function appTemplate() {
  return {
    path: 'apps/product',
    title: t('应用介绍', 'App details'),
    desc: t('了解应用和可用版本。', 'Explore this app and its available editions.'),
    body: `<section class="product-header">
      <div class="wrap">${back('apps')}
      <div class="product-intro">
      <div class="product-info">
      <div class="identity"><img data-store="icon" alt=""><div>
        <div class="eyebrow product-byline">
          <span>${t('', 'Published by ')}<span data-store="publisher"></span>${t('发行', '')}</span>
          <a class="product-origin" data-store="source" target="_blank" rel="noopener noreferrer">${t('开源适配', 'Open-source adaptation')}${I('out')}</a>
          <b class="age" data-store="age"></b>
        </div>
        <h1 data-store="name"></h1>
      </div></div>
      <p class="pitch" data-store="summary"></p>
      <p data-store="declaration"></p>
      <div class="actions product-editions">
        <div class="product-edition">
          <div>
            <div class="edition-label"><strong>${t('网页版', 'Web')}</strong><small data-web-access></small></div>
            <p id="web-instructions">${webReq()}</p>
          </div>
          <a class="pill" data-store="web" target="_blank" rel="noopener noreferrer" aria-describedby="web-instructions">${t('打开网页版', 'Open web app')}</a>
        </div>
        <div class="product-edition">
          <div>
            <div class="edition-label"><strong>${t('桌面版', 'Desktop')}</strong><small data-store="versions"></small></div>
            <p id="desktop-instructions">${t('打开 Nimi Home，在「应用」里搜索并安装。', 'In Nimi Home, search for the app under Apps and install it.')}</p>
          </div>
          <a class="pill" data-store="desktop" aria-describedby="desktop-instructions">${t('下载 Nimi Home', 'Download Nimi Home')}${I('right')}</a>
        </div>
        <div class="product-edition">
          <div>
            <div class="edition-label"><strong>${t('桌面版', 'Desktop')}</strong><small>${t('Nimi Home 内置', 'Included in Nimi Home')}</small></div>
            <p data-store="bundle"></p>
          </div>
          <a class="pill" data-store="included">${t('下载 Nimi Home', 'Download Nimi Home')}${I('right')}</a>
        </div>
      </div>
      <a hidden class="line bridge" data-store="return">${t('回到 Nimi Home 查看接入状态', 'Check access in Nimi Home')}${I('out')}</a></div>
      <div class="product-preview"><div class="hero-art"><img data-store="cover" alt=""></div></div>
      </div></div></section>
      <div class="wrap block reader-grid">
        <aside class="install" id="install">
          <h2 id="edition-title">${t('版本与声明', 'Versions & declarations')}</h2>
          <table class="edition-table" aria-labelledby="edition-title">
            <thead><tr>
              <th scope="col">${t('使用方式', 'Edition')}</th>
              <th scope="col">${t('版本号', 'Version')}</th>
              <th scope="col">${t('发行方声明', 'Publisher declaration')}</th>
            </tr></thead>
            <tbody><tr><td colspan="3" data-store="declaration"></td></tr></tbody>
          </table>
          ${link('#permissions', t('权限与数据', 'Permissions & data'), 'permissions-link', 'down')}
          <details id="source"><summary>${t('来源与许可', 'Source & license')}</summary>
          <p data-store="upstream"></p><p data-store="author"></p>
          <p data-store="identifier"></p><p data-store="license"></p>
          <a data-store="source" class="line" target="_blank" rel="noopener noreferrer">${t('查看源项目', 'Source project')}${I('out')}</a>
          </details>
        </aside>
        <div class="guide"><h2 data-store="tagline"></h2>
          <div class="prose" data-store="introduction"></div>
          ${details(t('使用指南', 'User guide'), '<div class="prose" data-store="guide"></div>', 'guide')}
          ${details(t('权限与数据', 'Permissions & data'), '<p data-store="permissions"></p><p data-store="capabilities"></p><p data-store="declaration"></p><pre data-store="profiles"></pre>', 'permissions')}
          ${details(t('发行说明', 'Release notes'), '<div class="prose" data-store="notes"></div>', 'notes')}
        </div>
      </div>
      <script type="application/json" id="store-product"></script>`,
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
    ],
    [
      'next-ai-draw-io,open-pencil,drawnix',
      t('流程图、白板与设计', 'Diagrams & design'),
    ],
    [
      'overtone,opendaw,voicestudio',
      t('音乐创作与声音工坊', 'Music & voice'),
    ],
  ]
  return {
    path: 'compare',
    title,
    desc,
    body: `<section class="wrap block compare">
 ${back('apps')}<h1>${title}</h1><p class="deck">${desc}</p>
 <div class="compare-bar">${control('add', Object.fromEntries(ordered.map((a) => [a.id, a.name + (a.sensitiveAdult ? ' (18+)' : '')])), t('添加一款应用', 'Add an app'))}</div>
 <div class="compare-presets" data-compare-presets><span class="eyebrow">${t('一键对比热门组合', 'Quick compare presets')}</span><div class="preset-chips">${join(presets, ([ids, label]) => `<button type="button" class="preset-chip" data-compare-preset="${ids}"><b>${esc(label)}</b></button>`)}</div></div>
 <div class="task-picker"><div><label>${t('我要做什么', 'My task')}${control('task', Object.fromEntries(activities().map((o) => [o.id, o.name])), t('自由对比', 'Compare freely'))}</label><label>${t('我的设备', 'My device')}${control('device', { mac: 'Mac · Apple silicon', windows: 'Windows x64', web: t('网页 · 已有主电脑', 'Web with host'), phone: t('只有手机', 'Phone only') }, t('不限制', 'Any device'))}</label></div><div data-options></div><div data-verdict aria-live="polite"></div></div>
 <details class="model-check" hidden><summary>${t('已有的模型，能接着用吗？', 'Can I keep using my models?')}${I('plus')}</summary>
<p>${t('勾选你已经准备好的能力，核对桌面必需项和所选任务用到的能力。勾选只保存在当前标签页。本页不会探测电脑或连接模型。', 'Select the capabilities you already have. Check desktop requirements and the selected task. Selections stay in this tab. No device scan or model connection.')}</p>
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
