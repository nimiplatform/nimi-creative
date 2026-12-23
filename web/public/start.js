import { desktopPlan } from './desktop.js'
// The app choice is a public slug. Device answers stay on this page.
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
    ? t('桌面版支持 ' + platforms + '。', 'Available on ' + platforms + '.')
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
          '访客可以先在网页上试用。使用个人 AI 时再准备主电脑。',
          'Try the guest features first. Set up a primary PC for personal AI.',
        )
      : t(
          '这款应用仅有网页版。这里提供的是主电脑需要的 Nimi。',
          'Web edition only. This installer sets up the host computer.',
        )
    : fitText + (pc.length ? t('在 Home 的「应用」里安装。', ' Install from Apps in Home.') : '')
  body.textContent = [unavailable, setup].filter(Boolean).join(' ')
  const image = new Image(46, 46)
  image.alt = ''
  image.src = requested.icon
  const headline = document.querySelector('.package-title p')
  headline.textContent = next
    ? t(
        '在主电脑上安装一次 Home，就能分别添加应用。首次登录需要联网。',
        'Install Home once on your primary computer, then add each app. First sign-in requires internet.',
      )
    : pc.length
      ? t(
          '为使用 ' + requested.name + '，先在主电脑安装 Nimi Home。首次登录需要联网。',
          'To use ' +
            requested.name +
            ', install Home on your primary computer. First sign-in needs internet.',
        )
      : t(
          '这是主电脑运行所需的 Home 安装包。' + requested.name + ' 通过网页使用。',
          'This installer prepares your primary computer. ' +
            requested.name +
            ' runs through its web entry.',
        )
  const group = document.createElement('div')
  group.append(title, body)
  top.append(image, group)
  if (next && !pc.length) {
    for (const a of plan.selected) link(top, meta.root + 'download/?app=' + a.id, a.name)
    return
  }
  link(top, '#next', t('已有 Home？继续', 'Already installed? Continue'))
  if (next)
    link(
      top,
      meta.root + 'compare/?ids=' + requested.id + ',' + next.id,
      t('对照两款应用', 'Compare apps'),
    )
  else link(top, meta.root + 'apps/' + requested.id + '/', t('返回详情', 'Back to app'))
  if (webOnly && requested.guest) {
    headline.textContent = t(
      '浏览器就能试用 ' + requested.name + '。这里只下载 Home，供连接个人 AI 时使用。',
      'You can try ' + requested.name + ' in the browser. This download is Home for personal AI.',
    )
  }
  const card = $('#next')
  card.hidden = false
  const make = (tag, text, holder = card) => {
    const el = document.createElement(tag)
    el.textContent = text
    holder.append(el)
    return el
  }
  const intro = make('div', '')
  make('small', t('安装之后　/　使用清单', 'AFTER SETUP　/　CHECKLIST'), intro)
  make('h2', title.textContent, intro)
  const bookstore = requested.id === 'open-notebook' && next?.id === 'note-gen'
  const tasks = make('ol', '')
  const lines = [
    pc.length
      ? t(
          '打开 Home → 应用，搜索「' + requested.name + '」。核对发布者、版本和权限，再选择安装。',
          'In Home → Apps, search for “' +
            requested.name +
            '”. Check the publisher, version and permissions before installing.',
        )
      : requested.scope,
    t('模型要求　', 'Model requirements · ') +
      requested.model +
      t(
        '。在「AI 能力」准备本地模型，或按应用允许的范围连接云服务。在 Nimi Center 核对本次选择。云服务可能收到选中的内容并计费。',
        '. Set up a local model in AI capabilities or connect a cloud provider if the app allows it. Check your selection in Nimi Center. Providers can receive selected content and charge for use.',
      ),
    [requested.access, pc.length && !next ? requested.scope : ''].filter(Boolean).join(t('。', '. ')),
    requested.goal,
  ].filter(Boolean)
  if (unavailable) make('p', unavailable, card)
  if (next)
    lines.push(
      t('下一款，在 Home 搜索 ', 'Next, search Home for ') +
        next.name +
        ' · ' +
        next.version +
        ' · ' +
        next.model,
      t(
        '检查 Nimi Center 的选择，逐项核对权限。文档需自行移交。',
        'Review choices in Nimi Center and permissions for this app. Transfer documents yourself.',
      ),
      [
        next.access,
        bookstore
          ? t(
              '只带入自己选中的书店引文，检查「七位新顾客」是否有依据，保存笔记。',
              'Bring the bookstore quote you chose, check the claim about seven new customers and save the note.',
            )
          : next.goal,
      ]
        .filter(Boolean)
        .join(' '),
    )
  lines.forEach((s) => make('li', s, tasks))
  const actions = make('div', '')
  actions.className = 'actions'
  const save = make('button', t('下载清单 .md', 'Save checklist .md'), intro)
  save.className = 'pill'
  save.dataset.checklist = ''
  save.onclick = () => {
    const publicPage = 'https://nimi.ai' + meta.root + 'apps/' + requested.id + '/'
    const text = [
      '# ' +
        requested.name +
        ' · ' +
        requested.version +
        (next ? ' + ' + next.name + ' · ' + next.version : ''),
      'Nimi Home ' + meta.home + ' Beta',
      ...(fitText ? [fitText] : []),
      ...(unavailable ? [unavailable] : []),
      ...lines.map((s, i) => i + 1 + '. ' + s),
      publicPage,
      ...(next
        ? [
            'https://nimi.ai' + meta.root + 'apps/' + next.id + '/',
            bookstore ? meta.docs + 'guide/second-app' : next.guide,
          ]
        : []),
      requested.guide,
      meta.docs + 'guide/connection',
    ].join('\n\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/markdown;charset=utf-8' }))
    a.download = 'Nimi-' + requested.id + (next ? '-' + next.id : '') + '.md'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 8000)
  }
  if (next)
    link(
      actions,
      bookstore ? meta.docs + 'guide/second-app' : meta.root + 'apps/' + next.id + '/#first-task',
      bookstore ? t('跟着书店练习做', 'Bookstore exercise') : next.name,
    )
  if (next)
    link(
      actions,
      meta.root + 'home/?first=' + requested.id + '&next=' + next.id + '#reuse',
      t('核对组合', 'Review pair'),
    )
  link(actions, requested.guide, t('跟着步骤做', 'Step-by-step guide'))
  link(actions, meta.docs + 'guide/connection', t('连接排障', 'Connection help'))
  link(actions, meta.root + 'apps/' + requested.id + '/#permissions', t('核对权限', 'Permissions'))
  if (requested.guest && Date.now() < requested.until) {
    link(actions, requested.guest, t('先试网页版', 'Try as guest'))
    actions.lastElementChild.dataset.liveUntil = requested.until
  }
  if (location.hash === '#next') requestAnimationFrame(() => card.scrollIntoView())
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
    if (action) action.hidden = !valid
    card.classList.toggle('compatible', !!selected && d === key)
    const absent = plan.bySystem[key].missing
    const extra = absent.length > 0
    card.querySelector('[data-requirement]').textContent = extra
      ? t(
          names(absent) + ' 没有此系统的桌面发行。',
          names(absent) +
            (absent.length === 1 ? ' has' : ' have') +
            ' no desktop edition for this system.',
        )
      : ''
    if (action && valid) {
      action.hidden = extra || blocked || (!!d && key !== d)
    }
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
      '请先返回目录确认应用，或仅查看 Nimi 安装包。',
      'Check the catalog or view the Nimi installer on its own.',
    )
  else if (offline.checked)
    say('先不要安装。首次使用必须联网登录。', 'Wait to install. First sign-in requires internet access.')
  else if (d === 'phone')
    say(
      '手机可以浏览和试玩。要使用自己的 AI 环境，还需一台支持的主电脑。',
      'Browse and try samples on your phone. You need a supported computer for your own AI environment.',
    )
  else if (d === 'other' || !d) out.textContent = first
  else if (!system)
    say(
      '目前没有适用的官方安装包。可以查询原项目支持的设备。',
      'No installer is available for this system. Check the upstream app for alternatives.',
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
      out.append(t(a.name + ' 有对应版本。', ' ' + a.name + ' is available on this platform.'))
      link(
        out,
        meta.root + 'download/?app=' + a.id + '#check',
        t('仅查看 ' + a.name + ' 的安装条件', 'Check ' + a.name + ' alone'),
      )
    }
  } else if (version.value === 'no')
    say('当前系统低于最低版本，请先不要安装。', 'Your OS is below the minimum supported version.')
  else if (selected) {
    say(
      '符合所列系统条件。还需核对模型的硬件要求。',
      'Your system meets these requirements. Check the hardware needs of your model too.',
    )
    link(out, '#' + d, t('查看安装包', 'View installer'))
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
          : t('回到原应用与来源', 'Original app & sources'),
      )
    } else link(out, meta.root + 'play/', t('免安装试玩', 'Try a demo'))
  }
  const clear = $('[data-reset-check]')
  clear.hidden = !blocked && !d && !offline.checked && !picked
  clear.textContent = picked
    ? t('查看全部 Nimi 安装包', 'All Nimi installers')
    : t('为另一台电脑下载', 'Choose another computer')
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
