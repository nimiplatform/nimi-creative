import { desktopPlan } from './desktop.js'
// The app choice is a public slug. Device checks are purely advisory and never hide valid installers.
const $ = (q) => document.querySelector(q),
  zh = document.body.dataset.lang === 'zh',
  t = (z, e) => (zh ? z : e)
const meta = JSON.parse($('#installer-data').textContent)
const device = $('[name=device]'),
  version = $('[name=version]'),
  offline = $('[name=offline]'),
  out = $('[data-check] .outcome')
const picked = new URL(location.href).searchParams.get('app')
const requested = meta.apps.find((a) => a.id === picked)
const nextId = new URL(location.href).searchParams.get('next')
const candidate = meta.apps.find((a) => a.id === nextId)
const plan = desktopPlan(requested, candidate)
const next = plan.selected[1]
const pc = plan.common.map((k) => (k === 'mac' ? 'macOS' : 'Windows'))
const platforms = pc.join(t('、', ' and '))
const fitText = next
  ? !pc.length
    ? t('这两款应用没有共同的桌面平台。', 'These apps do not share a desktop platform.')
    : pc.length === 1
      ? t(
          '要同时安装这两款桌面应用，需要 ' + platforms + '。',
          'To install both desktop apps, use ' + platforms + '.',
        )
      : t('两款桌面版均支持 ' + platforms + '。', 'Both desktop apps support ' + platforms + '.')
  : pc.length
    ? t('桌面版支持 ' + platforms + '。', 'Desktop edition supports ' + platforms + '.')
    : ''
const unavailable =
  nextId && !next && nextId !== requested?.id
    ? t(
        '这组选择未匹配到两款桌面应用，以下只列第一款。',
        'This selection does not match two desktop apps. Only the first app is listed.',
      )
    : ''
const top = $('#return-app')
const first = out.textContent
function link(box, href, text) {
  const a = document.createElement('a')
  a.className = 'line'
  a.href = href
  a.textContent = text
  box.append(a)
}
function describe() {
  if (!picked) return
  top.hidden = false
  if (!requested) {
    top.textContent = t(
      '没有找到这款应用的发行资料，请先确认名称。',
      'There is no matching release here. Check the app name.',
    )
    link(top, meta.root + 'apps/', t('查目录', 'Find an app'))
    return
  }
  const title = document.createElement('b')
  title.textContent = requested.name + (next ? ' + ' + next.name : '')
  const body = document.createElement('span')
  const webOnly = !plan.selected.length
  const setup = webOnly
    ? requested.guest
      ? t(
          '该应用为网页版，浏览器免登录即可开始；这里下载的是 Nimi Home，供连接个人 AI 时使用。',
          'This is a web app you can start without signing in. Install Nimi Home here when you want personal AI.',
        )
      : t(
          '当前目录暂未列出这款应用的桌面安装包。这里提供的是主电脑所需的 Nimi Home。',
          'No desktop package is listed in the catalog for this app. This installer sets up Nimi Home on your computer.',
        )
    : t(
        '安装并打开 Nimi Home 后，在「应用」中搜索「' + requested.name + '」即可一键安装。',
        'Install and open Nimi Home, then search for “' + requested.name + '” in Apps to install it.',
      ) +
      (fitText ? ' ' + fitText : '')
  body.textContent = [unavailable, setup].filter(Boolean).join(' ')
  const image = new Image(46, 46)
  image.alt = ''
  image.src = requested.icon
  const group = document.createElement('div')
  group.append(title, body)
  top.append(image, group)
  if (next)
    link(
      top,
      meta.root + 'compare/?ids=' + requested.id + ',' + next.id,
      t('对照两款应用', 'Compare apps'),
    )
  else link(top, meta.root + 'apps/' + requested.id + '/', t('返回应用介绍', 'Back to app'))
  if (requested.guest) {
    const web = document.createElement('a')
    web.className = 'line'
    web.href = requested.guest
    web.target = '_blank'
    web.rel = 'noopener noreferrer'
    web.textContent = t('先打开网页版 ↗', 'Open web app ↗')
    top.append(web)
  }
}
function refresh() {
  const d = device.value,
    system = meta.requirements[d],
    valid = meta.available && Date.now() < meta.expiry
  $('#expired').hidden = valid
  $('[data-ver]').hidden = !system
  $('[data-ver] p').textContent = system || ''
  const { available, missing } = plan.bySystem[d] || { available: [], missing: [] }
  const mismatch = missing.length > 0
  const names = (apps) => apps.map((app) => app.name).join(t('、', ' and '))
  const blocked =
    offline.checked ||
    (!!d && !system) ||
    mismatch ||
    (!!system && version.value === 'no') ||
    (!!picked && !requested)
  const selected = system && !blocked && version.value === 'yes'
  for (const key of ['mac', 'windows']) {
    const card = $('#' + key),
      action = card.querySelector('[data-installer]')
    // Keep installers available whenever the release itself is valid; never hide all download options.
    if (action) action.hidden = !valid
    card.classList.toggle('compatible', !!selected && d === key)
    const absent = meta.requirements[key] ? plan.bySystem[key]?.missing || [] : []
    const reqNode = card.querySelector('[data-requirement]')
    if (reqNode)
      reqNode.textContent = absent.length
        ? t(
            '提示：' + names(absent) + ' 暂无此系统的桌面版（仍可下载 Nimi Home 用于其他应用）。',
            'Note: ' +
              names(absent) +
              (absent.length === 1 ? ' has' : ' have') +
              ' no desktop edition for this OS (you can still install Nimi Home for other apps).',
          )
        : ''
  }
  out.classList.toggle('mismatch', blocked)
  out.replaceChildren()
  const say = (z, e) => (out.textContent = t(z, e))
  if (!valid)
    say(
      '请先在发行页核对新版本与兼容性。',
      'Check release notes for a current version and requirements.',
    )
  else if (picked && !requested)
    say(
      '请先返回目录确认应用，或直接下载上方 Nimi Home 安装包。',
      'Check the catalog or download Nimi Home above.',
    )
  else if (offline.checked)
    say(
      '首次登录 Nimi Home 需要联网；登录并准备好本地模型后，部分本地任务可离线继续。',
      'First sign-in to Nimi Home requires internet. After setup, local tasks can run offline.',
    )
  else if (d === 'phone')
    say(
      '手机可以直接使用免登录网页应用和在线试玩。运行自己的本地 AI 环境需要一台支持的主电脑。',
      'Use web apps and online preview on your phone. A supported computer is needed for your own AI host.',
    )
  else if (d === 'other' || !d) out.textContent = first
  else if (!system)
    say(
      '当前系统暂未提供官方安装包，仍可为其他电脑下载上方安装包，或查看原项目支持的平台。',
      'No official installer is available for this OS yet. You can still download for another computer above.',
    )
  else if (mismatch) {
    out.textContent =
      names(missing) +
      t(
        ' 没有这个平台的桌面版。',
        missing.length === 1
          ? ' has no desktop edition for this system.'
          : ' have no desktop editions for this system.',
      )
    if (available.length) {
      const a = available[0]
      out.append(t(' ' + a.name + ' 有对应版本。', ' ' + a.name + ' is available on this platform.'))
      link(
        out,
        meta.root + 'download/?app=' + a.id + '#check',
        t('仅查看 ' + a.name + ' 的安装条件', 'Check ' + a.name + ' alone'),
      )
    }
  } else if (version.value === 'no')
    say(
      '当前系统低于最低版本要求，建议先升级系统后再安装。',
      'Your OS is below the minimum supported version. Upgrade your OS before installing.',
    )
  else if (selected) {
    say(
      '符合所列系统条件。还需核对所选本地模型的硬件要求。',
      'Your system meets these requirements. Check hardware needs for your chosen local models too.',
    )
    link(out, '#' + d, t('定位安装包', 'Jump to installer'))
  } else out.textContent = first
  if (valid && blocked) {
    if (requested) {
      if (mismatch && !offline.checked && version.value !== 'no') {
        for (const guide of meta.guides.filter((g) =>
          g.items.some((a) => missing.some((m) => m.id === a.id)),
        )) {
          const match = guide.items.find(
            (a) => a.systems.includes(d) && !available.some((item) => item.id === a.id),
          )
          if (!match) continue
          const node = document.createElement('div')
          node.className = 'other-choice'
          const subject = document.createElement('small')
          subject.textContent = guide.title
          node.append(subject)
          link(node, meta.root + 'apps/' + match.id + '/', match.name + ' →')
          const reason = document.createElement('p')
          reason.textContent = match.reason
          node.append(reason)
          out.append(node)
        }
        link(
          out,
          meta.root + 'apps/?os=' + (d === 'mac' ? 'macos' : 'windows') + '#browse',
          t('查看适用这台电脑的应用', 'Browse apps for this computer'),
        )
      }
      link(
        out,
        meta.root + 'apps/' + (missing[0] || requested).id + '/#install',
        next
          ? t('查看其他版本与来源', 'Other editions and sources') +
              ' · ' +
              (missing[0] || requested).name
          : t('回到应用介绍与来源', 'Back to app & sources'),
      )
    } else link(out, meta.root + 'home/#desktop', t('在线试玩 Nimi Home', 'Try Nimi Home online'))
  }
  const clear = $('[data-reset-check]')
  clear.hidden = !blocked && !d && !offline.checked && !picked
  clear.textContent = picked
    ? t('清除应用筛选', 'Clear app context')
    : t('重置核对条件', 'Reset check')
  clear.onclick = () => {
    if (picked) {
      location.assign(meta.root + 'download/')
      return
    }
    device.value = version.value = ''
    offline.checked = false
    refresh()
    device.focus()
  }
}
device.onchange = () => {
  version.value = ''
  refresh()
}
version.onchange = offline.onchange = refresh
describe()
refresh()
window.addEventListener('pageshow', refresh)
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) refresh()
})
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-installer]') && Date.now() >= meta.expiry) {
    e.preventDefault()
    refresh()
    $('#expired').scrollIntoView({ block: 'center' })
  }
})
