import { desktopPlan, readApp } from './desktop.js'
// The app choice is a public slug. Device checks are purely advisory and never hide valid installers.
const $ = (q) => document.querySelector(q),
  zh = document.body.dataset.lang === 'zh',
  t = (z, e) => (zh ? z : e),
  reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const meta = JSON.parse($('#installer-data').textContent)
const device = $('[name=device]'),
  version = $('[name=version]'),
  offline = $('[name=offline]'),
  out = $('[data-check] .outcome')
const picked = new URL(location.href).searchParams.get('app')
const nextId = new URL(location.href).searchParams.get('next')
const lookup = Promise.allSettled([readApp(picked), readApp(picked && nextId !== picked ? nextId : null)])
let requested, plan = desktopPlan()
const top = $('#return-app')
const first = out.textContent
async function describe() {
  if (!picked) return
  const [primary, secondary] = await lookup
  requested = primary.value
  plan = desktopPlan(requested, secondary.value)
  lastSig = ''
  refresh()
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
  top.hidden = false
  if (!requested) {
    top.textContent = primary.status === 'rejected'
      ? t('暂时无法读取应用资料，请稍后重试。', 'App details are unavailable. Try again shortly.')
      : t('这款应用目前未上架。', 'This app is currently unlisted.')
    link(top, meta.root + 'apps/', t('查目录', 'Find an app'))
    return
  }
  const appList = next ? requested.name + t('、', ' and ') + next.name : requested.name
  const title = document.createElement('b')
  title.textContent = t('已为你记下想安装的应用：' + appList, 'Saved for after install: ' + appList)
  const body = document.createElement('span')
  const webOnly = !plan.selected.length
  const setup = webOnly
    ? requested.guest
      ? t(
          '该应用支持浏览器免登录直开；装好 Nimi Home 后可在电脑上连接自己的 AI 模型。',
          'This app is browser-ready without signing in. Install Nimi Home here when you want to connect your own AI models.',
        )
      : t(
          '当前目录暂未列出这款应用的桌面安装包。这里下载的是电脑端 Nimi Home。',
          'No desktop package is listed in the catalog for this app yet. This installer sets up Nimi Home on your computer.',
        )
    : next
      ? t(
          '装好 Nimi Home 后，在「应用」里搜索「' +
            requested.name +
            '」和「' +
            next.name +
            '」即可一键安装。',
          'After installing Nimi Home, search for “' +
            requested.name +
            '” and “' +
            next.name +
            '” in Apps for one-click install.',
        ) + (fitText ? ' ' + fitText : '')
      : t(
          '装好 Nimi Home 后，在「应用」里搜索「' + requested.name + '」即可一键安装。',
          'After installing Nimi Home, search for “' + requested.name + '” in Apps for one-click install.',
        ) + (fitText ? ' ' + fitText : '')
  const bundles = plan.selected.flatMap(app => app.installers.map(item => {
    const os = item.target === 'macos-arm64' ? 'macOS arm64' : 'Windows x64'
    const version = os + ' · Nimi Home v' + item.version
    return t(version + ' 已内置「' + app.name + '」。', version + ' includes ' + app.name + '.')
  }))
  body.textContent = [unavailable, ...(bundles.length ? [...bundles, fitText] : [setup])].filter(Boolean).join(' ')
  const image = new Image(46, 46)
  image.alt = ''
  if (requested.icon) image.src = requested.icon
  const group = document.createElement('div')
  group.append(title, body)
  if (requested.icon) top.append(image)
  top.append(group)
  if (next)
    link(
      top,
      meta.root + 'compare/?ids=' + requested.id + ',' + next.id,
      t('对比两款应用', 'Compare apps'),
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
  fetch(meta.root + 'previews.json')
    .then((r) => (r.ok ? r.json() : null))
    .then((previews) => {
      if (!previews || !top.isConnected) return
      const match = Object.entries(previews).find(
        ([, entry]) => entry?.type === 'app' && entry.path === 'apps/' + requested.id,
      )
      if (match) {
        link(
          top,
          meta.root + 'home/?try=home&app=' + encodeURIComponent(match[0]) + '#desktop',
          t('先看界面演示', 'Preview in Nimi Home'),
        )
      } else {
        link(top, meta.root + 'home/#desktop', t('看 Nimi Home 界面演示', 'See Nimi Home UI tour'))
      }
    })
    .catch(() => {})
}
function link(box, href, text) {
  const a = document.createElement('a')
  a.className = 'line'
  a.href = href
  a.textContent = text
  box.append(a)
}
const verBox = $('[data-ver]'),
  verText = $('[data-ver] p'),
  clearBtn = $('[data-reset-check]')
let lastSig = ''
clearBtn.onclick = () => {
  if (picked) {
    location.assign(meta.root + 'download/')
    return
  }
  device.value = version.value = ''
  offline.checked = false
  refresh()
  device.focus()
}
function differentInstaller(system) {
  const mac = system === 'mac'
  const link = $('#' + system + ' [data-installer]')
  return plan.selected.some(app => app.platforms.includes(system) &&
    !app.releases['desktop-universal'] && !app.releases[mac ? 'macos-aarch64' : 'windows-x86_64'] &&
    !app.installers.some(item => item.target === (mac ? 'macos-arm64' : 'windows-amd64') &&
      item.version === meta.home && item.url === link?.href))
}
function refresh() {
  const d = device.value,
    system = meta.requirements[d],
    valid = meta.available && Date.now() < meta.expiry
  const sig = JSON.stringify([valid, d, version.value, offline.checked, picked, nextId])
  if (sig === lastSig) return
  lastSig = sig
  $('#expired').hidden = valid
  if (system) {
    if (verText.textContent !== system) verText.textContent = system
    if (verBox.hidden) verBox.hidden = false
  } else {
    if (!verBox.hidden) verBox.hidden = true
    if (verText.textContent) verText.textContent = ''
  }
  const next = plan.selected[1]
  const { available, missing } = plan.bySystem[d] || { available: [], missing: [] }
  const mismatch = missing.length > 0
  const names = (apps) => apps.map((app) => app.name).join(t('、', ' and '))
  const otherVersion = system && differentInstaller(d)
  const blocked =
    otherVersion ||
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
    if (reqNode) {
      const nextReq = absent.length
        ? t(
            '提示：' + names(absent) + ' 暂无此系统的桌面版（仍可下载 Nimi Home 用于其他应用）。',
            'Note: ' +
              names(absent) +
              (absent.length === 1 ? ' has' : ' have') +
              ' no desktop edition for this OS (you can still install Nimi Home for other apps).',
          )
        : ''
      const warning = differentInstaller(key)
        ? t('此安装包与应用所列的内置版本不符。请前往应用介绍核对版本。', 'This installer does not match the listed bundle. Check the version on the app page.')
        : nextReq
      if (reqNode.textContent !== warning) reqNode.textContent = warning
    }
  }
  out.classList.toggle('mismatch', blocked)
  const frag = document.createDocumentFragment()
  const say = (z, e) => frag.append(t(z, e))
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
      '手机可以直接打开网页直开应用，或查看 Nimi Home 界面演示。运行自己的本地 AI 环境需要一台支持的电脑。',
      'Open browser-ready web apps or explore the Nimi Home UI tour on your phone. A supported computer is needed to run your own local AI host.',
    )
  else if (d === 'other' || !d) frag.append(first)
  else if (!system)
    say(
      '当前系统暂未提供官方安装包，仍可为其他电脑下载上方安装包，或查看原项目支持的平台。',
      'No official installer is available for this OS yet. You can still download for another computer above.',
    )
  else if (otherVersion) {
    say('当前安装包与所选应用的内置版本不符。', 'This installer does not match the selected app bundle.')
  } else if (mismatch) {
    frag.append(
      names(missing) +
        t(
          ' 没有这个平台的桌面版。',
          missing.length === 1
            ? ' has no desktop edition for this system.'
            : ' have no desktop editions for this system.',
        ),
    )
    if (available.length) {
      const a = available[0]
      frag.append(t(' ' + a.name + ' 有对应版本。', ' ' + a.name + ' is available on this platform.'))
      link(
        frag,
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
    const jump = document.createElement('a')
    jump.className = 'line'
    jump.href = '#' + d
    jump.textContent = t('定位安装包', 'Jump to installer')
    jump.onclick = (e) => {
      const target = $('#' + d)
      if (!target) return
      e.preventDefault()
      target.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' })
    }
    frag.append(jump)
  } else frag.append(first)
  if (valid && blocked) {
    if (requested) {
      if (mismatch && !offline.checked && version.value !== 'no') {
        link(
          frag,
          meta.root + 'apps/?os=' + (d === 'mac' ? 'macos' : 'windows') + '#browse',
          t('查看适用这台电脑的应用', 'Browse apps for this computer'),
        )
      }
      link(
        frag,
        meta.root + 'apps/' + (missing[0] || requested).id + '/#install',
        next
          ? t('查看其他版本与来源', 'Other editions and sources') +
              ' · ' +
              (missing[0] || requested).name
          : t('回到应用介绍与来源', 'Back to app & sources'),
      )
    } else link(frag, meta.root + 'home/#desktop', t('查看 Nimi Home 界面演示', 'Explore the Nimi Home UI tour'))
  }
  out.replaceChildren(frag)
  clearBtn.hidden = !blocked && !d && !offline.checked && !picked
  clearBtn.textContent = picked
    ? t('清除应用筛选', 'Clear app context')
    : t('重置核对条件', 'Reset check')
}
device.onchange = () => {
  version.value = ''
  refresh()
}
version.onchange = offline.onchange = refresh
describe()
refresh()
window.addEventListener('pageshow', event => {
  if (event.persisted && picked) location.reload()
  else refresh()
})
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
