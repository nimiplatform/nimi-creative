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
      '此版网页入口暂未开放，请查看桌面版或源项目。',
      'This web edition is currently unavailable. Check the desktop edition or source project.',
    )
  if (a.guest) {
    const entry = guestTasks[a.slug]
    if (entry?.description?.length !== 2) throw Error('Review guest task for ' + a.slug)
    return t(...entry.description)
  }
  if (a.webInfo.mode === 'pc-app-tunnel')
    return t(
      '网页版需登录 Nimi，并保持主电脑上的应用运行。',
      'Web edition requires signing in and keeping the app running on your primary computer.',
    )
  return t(
    '网页版需登录 Nimi，并连接已安装 Nimi Home 的主电脑。',
    'Web edition requires signing in and connecting to your computer running Nimi Home.',
  )
}
export function webLaunch(a, asButton = true, outline = false) {
  if (!a.canOpenWeb) return ''
  const label = asButton ? t('打开网页版', 'Open web app') : new URL(a.web.url).host
  return `<a class="${asButton ? 'pill' + (outline ? ' outline' : '') : 'line'}" href="${esc(a.web.url)}" rel="noopener noreferrer" target="_blank">${esc(label)} ${I('out')}</a>`
}
export function taskData(a) {
  const required = unique(
    (a.pc_targets.length
      ? a.technical?.ai_slots?.filter((s) => s.required).map((s) => s.capability_contract)
      : a.webInfo?.slots.filter((s) => s.required).map((s) => s.capabilityContract)) || [],
  )
  const model = required.length
    ? required.map(named).join(' · ')
    : t('按具体功能选择模型。', 'Choose models per feature.')
  const authorization = a.technical?.app_access || []
  const conditions = [
    authorization.includes('runtime.consume') &&
      t('允许应用使用所选 AI 能力', 'Allow access to selected AI capabilities'),
    authorization.includes('remote.tunnel') &&
      t('浏览器访问需在电脑端确认授权', 'Approve browser access on your computer'),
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
  }
}
export function editionInfo(a) {
  if (!a.web) return ''
  const config = a.webInfo
  return `<aside class="web-spec"><h3>${t('网页版', 'Web edition')} · v${esc(a.web.version)}</h3><p>${webScope(a)}</p>${config.slots.length ? '<ul>' + config.slots.map((slot) => `<li>${esc(named(slot.capabilityContract))} · ${slot.required ? t('必需', 'Required') : t('可选', 'Optional')} <code>${esc(slot.slotId)}</code></li>`).join('') + '</ul>' : ''}
 <p>${a.web.safety_profile ? t('网页数据声明见下方原文。', 'See the web data declaration below.') : t('此版未单独提供网页数据声明。桌面声明仅适用于桌面版。', 'A web data declaration is unavailable for this version. Desktop declarations apply to desktop only.')}</p></aside>`
}

const guestChoices = () => [
  ['note-gen', t('免登录编辑和导出 Markdown', 'Edit and export Markdown without signing in')],
  ['open-pencil', t('免登录编辑设计，保存 .fig 文件', 'Edit a design and save a .fig file')],
  ['storybook', t('免登录翻开内置分支短篇', 'Read a built-in interactive story')],
  ['drawnix', t('打开白板，直接开始绘制', 'Open the whiteboard and start drawing')],
]
export const guestOrder = (a) => (a.guest ? guestChoices().findIndex(([id]) => a.id === id) + 1 : 0)
export function guestShelf(apps) {
  const picks = guestChoices()
    .map(([id, why]) => ({ a: apps.find((app) => app.guest && app.id === id), why }))
    .filter((x) => x.a)
  if (!picks.length) return ''
  return `<aside class="wrap guest-focus" id="in-browser"><div><span class="eyebrow">${t('现在就能用　/　网页应用', 'START NOW　/　WEB APPS')}</span>
 <h2>${t('不用安装，先用起来。', 'Try real apps in your browser.')}</h2><p>${t('这些正式网页应用支持免登录直接上手。先写一段笔记、画一张图或读一篇故事；需要调用自己的模型或使用桌面版时，再配合 Nimi Home。', 'Start with real web apps right away—no sign-in or install needed. Connect Nimi Home later when you want your own models or desktop editions.')}</p>
 <div class="actions">${line('apps?platform=guest#browse', t('全部免登录网页应用', 'All no-login web apps'))}${line('apps', t('浏览全部应用', 'Browse all apps'))}</div></div>
 <div class="guest-choices">${picks.map(({ a, why }) => `<article>${img(thumb(a.icon), '')}<div><a href="/${lang}/${a.path}/">${esc(a.name)}</a><small>${why}</small></div><a class="pill" href="${esc(a.web.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(t('打开网页版 ', 'Open web app ') + a.name)}">${t('打开网页版', 'Open web')} ${I('out')}</a></article>`).join('')}</div></aside>`
}
