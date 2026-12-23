import { lang, docs, t, caps, read } from './data.mjs'
import { esc, line, I, img, thumb } from './view.mjs'
const guestTasks = JSON.parse(read('content/guest-tasks.json'))
const ideas = JSON.parse(read('content/first-use.json'))
const unique = (arr) => [...new Set(arr)]
const named = (key) => caps[key]?.name || key
export const firstIdea = (a) => ideas[a.slug]?.[lang === 'zh' ? 0 : 1] || ''
export function webScope(a) {
  if (!a.web) return ''
  if (!a.canOpenWeb)
    return t(
      '此版网页入口暂未通过可用性复核。请查看其他版本和原项目。',
      'We could not verify this web entry. Check other editions or the original project.',
    )
  if (a.guest) {
    const entry = guestTasks[a.slug]
    if (entry?.version !== a.web.version || entry?.description?.length !== 2)
      throw Error('Review guest task for ' + a.slug)
    return t(...entry.description)
  }
  if (a.webInfo.mode === 'pc-app-tunnel')
    return t(
      '网页版需登录。保持主电脑上的应用运行，在 Home 确认浏览器连接。',
      'Sign in, keep the app running on your primary computer and approve the browser in Home.',
    )
  return t(
    '网页版需登录。调用个人 AI 时还要连接同一账号的在线主电脑。',
    'Sign in on the web. Personal AI also requires a connection to your online PC on the same account.',
  )
}
export function webLaunch(a, asButton = true) {
  if (!a.canOpenWeb) return ''
  const label = asButton
    ? a.guest
      ? t('直接体验网页版', 'Try guest access')
      : t('打开网页版', 'Open web app')
    : new URL(a.web.url).host
  return `<a class="${asButton ? 'pill ' + (!a.guest && a.pc_targets.length ? 'outline' : '') : 'line'}" href="${esc(a.web.url)}" rel="noopener noreferrer" target="_blank" data-live-until="${a.validUntil}">${esc(label)} ${I('out')}</a>`
}
export function taskData(a) {
  const required = unique(
    (a.pc_targets.length
      ? a.technical?.ai_slots?.filter((s) => s.required).map((s) => s.capability_contract)
      : a.webInfo?.slots.filter((s) => s.required).map((s) => s.capabilityContract)) || [],
  )
  const model = required.length
    ? required.map(named).join(' · ')
    : t('没有列出必需槽位，按具体功能检查。', 'Check individual features. No required slot is listed.')
  const authorization = a.technical?.app_access || []
  const conditions = [
    authorization.includes('runtime.consume') &&
      t('允许应用使用所选 AI 能力', 'Allow access to the selected AI capabilities'),
    authorization.includes('remote.tunnel') &&
      t('浏览器访问需另行授权', 'Approve browser access separately'),
    a.technical?.safety_profile?.data_practices?.third_party_account === 'required' &&
      t('另需第三方账号', 'Separate account required'),
  ].filter(Boolean)
  return {
    name: a.name,
    id: a.id,
    platforms: a.platforms,
    icon: a.icon,
    model,
    access: conditions.join(t('，', ', ')),
    goal: firstIdea(a),
    version: a.technical?.version || a.web?.version || '',
    guide:
      docs +
      'guide/' +
      (a.slug === 'open-notebook'
        ? 'notebook'
        : a.slug === 'open-pencil'
          ? 'continue#design'
          : 'first-app?app=' + a.id),
    scope: webScope(a),
    guest: a.guest && a.web.url,
    until: a.validUntil,
  }
}
export function firstTask(a) {
  const idea = firstIdea(a)
  const guide = taskData(a).guide
  return `<section id="first-task" class="wrap task-first"><span class="eyebrow">${esc(a.name)}</span><div><h2>${t('第一次打开，试试这件事', 'A first task to try')}</h2><p>${esc(idea || a.line)}</p><div class="actions">${line(guide, t('跟着步骤做', 'Follow the guide'))}${a.id === 'note-gen' ? line(docs + 'guide/second-app', t('用书店练习写一条笔记', 'Try the bookstore worksheet')) + line('works/paper-plane', t('另一份可导出正文的校样', 'A yearbook page you can export')) : a.id === 'open-notebook' ? line(docs + 'guide/continue#model', t('更换向量模型前', 'Before changing embeddings')) : ''}${line('#install', t('获取应用', 'Get app'), 'down')}${line('download?app=' + a.id + '#next', t('带走使用清单', 'Save a checklist'))}</div></div></section>`
}
export function editionInfo(a) {
  if (!a.web) return ''
  const config = a.webInfo
  return `<aside class="web-spec"><h3>${t('网页版', 'Web edition')} · v${esc(a.web.version)}</h3><p>${webScope(a)}</p>${config.slots.length ? '<ul>' + config.slots.map((slot) => `<li>${esc(named(slot.capabilityContract))} · ${slot.required ? t('必需', 'Required') : t('可选', 'Optional')} <code>${esc(slot.slotId)}</code></li>`).join('') + '</ul>' : ''}
 <p>${a.web.safety_profile ? t('网页数据声明见下方原文。', 'See the web data declaration below.') : t('此版未单独提供网页数据声明。桌面声明仅适用于桌面版。', 'A web data declaration is unavailable for this version. Desktop declarations apply to desktop only.')}</p></aside>`
}

const guestChoices = () => [
  ['note-gen', t('写一段 Markdown，下载原稿', 'Write Markdown and download your file')],
  ['storybook', t('翻开一篇分支短篇', 'Read an interactive story')],
  ['open-pencil', t('改一个文字图层，带走 .fig 工程', 'Edit a text layer and save the .fig project')],
]
export const guestOrder = (a) => (a.guest ? guestChoices().findIndex(([id]) => a.id === id) + 1 : 0)
export function guestShelf(apps) {
  const picks = guestChoices()
    .map(([id, why]) => ({ a: apps.find((app) => app.guest && app.id === id), why }))
    .filter((x) => x.a)
  if (!picks.length) return ''
  return `<aside class="wrap guest-focus" id="in-browser"><div><span class="eyebrow">${t('网页应用　/　访客开放', 'WEB APPS　/　GUEST ACCESS')}</span>
 <h2>${t('现在，就可以开始。', 'Start in your browser.')}</h2><p>${t('这些功能由应用本身提供。打开后无需登录。使用个人资料或模型时，再按提示连接自己的电脑。', 'These apps let you try specific features before signing in. Connect your computer when you need personal files or models.')}</p>
 ${line('apps?platform=guest#browse', t('查看访客应用', 'Browse guest apps'))}</div>
 <div class="guest-choices">${picks.map(({ a, why }) => `<article>${img(thumb(a.icon), '')}<div><a href="/${lang}/${a.path}/">${esc(a.name)} ↗</a><small>${why}</small></div><a class="pill" href="${esc(a.web.url)}" data-live-until="${a.validUntil}" target="_blank" rel="noopener noreferrer" aria-label="${esc(t('打开 ', 'Open ') + a.name)}">${t('打开', 'Open')} ${I('out')}</a></article>`).join('')}</div></aside>`
}
