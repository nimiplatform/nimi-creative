import { lang, docs, t, caps, read, curation, url } from './data.mjs'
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
export function webLaunch(a, asButton = true, outline = false, customLabel = '') {
  if (!a.canOpenWeb) return ''
  const label = customLabel || (asButton ? t('打开网页版', 'Open web app') : new URL(a.web.url).host)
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

const guestChoices = () => {
  const copy = {
    'note-gen': t('浏览器直接写 Markdown 并导出', 'Write and export Markdown in browser'),
    'next-ai-draw-io': t('起草流程图描述、查看结构示例', 'Draft flowcharts and inspect examples'),
    'open-pencil': t('编辑界面设计，保存 .fig 文件', 'Edit UI designs and save .fig files'),
    drawnix: t('打开白板，直接画思维导图与流程图', 'Draw mind maps and flowcharts directly'),
  }
  return (curation.guestTop || ['note-gen', 'next-ai-draw-io', 'open-pencil', 'drawnix']).map(
    (id) => [id, copy[id] || t('浏览器直接打开', 'Open directly in browser')],
  )
}
export const guestOrder = (a) => (a.guest ? guestChoices().findIndex(([id]) => a.id === id) + 1 : 0)

const showcaseCopy = () => ({
  'open-notebook': t(
    '导入论文与资料，带引用溯源问答，还能生成播客。',
    'Research papers and sources with cited answers and audio overviews.',
  ),
  'note-gen': t(
    '本地优先的 AI Markdown 笔记，记录、整理与写作一体。',
    'Local-first AI Markdown notebook for capturing, organizing and writing.',
  ),
  meetily: t(
    '本机会议录音转文字，按时间回听原话并自动整理纪要。',
    'Local meeting transcription with timestamps and editable summaries.',
  ),
  'next-ai-draw-io': t(
    '用自然语言生成并微调专业流程图、架构图与原型草图。',
    'Turn plain descriptions into editable draw.io diagrams and flowcharts.',
  ),
  presenton: t(
    '输入主题或文档，直接生成可逐页编辑的 PPT 与 PDF。',
    'Turn a brief or document into editable slides and export PPTX or PDF.',
  ),
  overtone: t(
    'Nimi 原生音乐工作台：编词曲、改乐谱、对比多版声音效果。',
    'Nimi original music studio for lyrics, scores, takes and audio stems.',
  ),
  nextchat: t(
    '清爽顺手的多模态个人对话客户端，支持读图、绘图与语音。',
    'Clean multimodal AI chat client with vision, image creation and voice.',
  ),
  parentos: t(
    'Nimi 原生成长底稿：记录孩子身高曲线、里程碑与日常点滴。',
    'Nimi original family journal for growth curves, milestones and daily notes.',
  ),
  shijing: t(
    'Nimi 原生时镜：确定性四柱紫微排盘，结合 AI 梳理个人节律。',
    'Nimi original personal rhythm journal combining deterministic charts with AI.',
  ),
})

export function homeShowcase(apps) {
  const notes = showcaseCopy()
  const featured = (curation.homeShowcase || [])
    .map((id) => apps.find((a) => a.id === id))
    .filter(Boolean)
  const guestCount = apps.filter((a) => a.guest && a.canOpenWeb).length
  if (!featured.length) return ''
  const card = (a) => `<article class="showcase-card">
  <a class="showcase-main" href="${url(a.path)}">
    <div class="showcase-cover">${img(thumb(a.art, 680), a.name)}</div>
    <div class="showcase-head">${img(thumb(a.icon), '')}<div><h3>${esc(a.name)}</h3><small>${esc(a.kind)}${a.origin === 'nimi-official' ? ' · ' + t('Nimi 原生', 'Nimi original') : ''}</small></div></div>
    <p>${esc(notes[a.id] || a.line)}</p>
  </a>
  <div class="showcase-foot">
    <span>${a.guest && a.canOpenWeb ? t('桌面版 · 网页直开', 'Desktop · Browser-ready') : t('通过 Nimi Home 安装', 'Install via Nimi Home')}</span>
    ${a.guest && a.canOpenWeb ? `<a class="line quick-web" href="${esc(a.web.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(t('打开网页版 ', 'Open web app ') + a.name)}">${t('打开网页版', 'Open web app')}${I('out')}</a>` : `<a class="line" href="${url(a.path)}">${t('查看详情', 'Details')}${I('right')}</a>`}
  </div>
</article>`
  return `<section class="wrap block home-showcase" id="apps-showcase">
  <div class="section-head">
    <div>
      <span class="eyebrow">${t('精选应用', 'FEATURED APPS')}</span>
      <h2>${t('装上之后，能拿来做什么？', 'What can you run inside Nimi Home?')}</h2>
      <p class="deck">${t('从研究笔记、会议转写、流程图、演示文稿到音乐创作，所有桌面版都可在 Nimi Home 里一键安装；部分应用也支持先在浏览器直接打开。', 'Research notebooks, meeting transcripts, diagrams, slides and music studios—install any desktop edition in Nimi Home, or open browser-ready editions right away.')}</p>
    </div>
    ${line('apps', t('浏览全部 ' + apps.length + ' 款应用', 'Browse all ' + apps.length + ' apps'))}
  </div>
  <div class="grid showcase-grid">${featured.map(card).join('')}</div>
  <div class="showcase-strip" id="in-browser">
    <p>${t('不想先装软件？目录中有 ' + guestCount + ' 款应用可先在浏览器免登录体验基础功能。', 'Want to try without installing first? ' + guestCount + ' catalog apps open directly in your browser without signing in.')}</p>
    <div class="actions">${line('apps?platform=guest#browse', t(guestCount + ' 款应用支持浏览器免登录直开', guestCount + ' browser-ready apps (no sign-in)'))}${line('apps', t('浏览全部 ' + apps.length + ' 款应用', 'Browse all ' + apps.length + ' apps'))}</div>
  </div>
</section>`
}
