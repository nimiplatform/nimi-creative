import { t, read, curation, url } from './data.mjs'
import { esc, line, I, img, thumb } from './view.mjs'
const guestTasks = JSON.parse(read('content/guest-tasks.json'))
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
  if (!featured.length) return ''
  const card = (a) => `<article class="showcase-card" data-recommend="${a.id}" ${a.guest ? 'data-require-guest' : ''} hidden>
  <a class="showcase-main" href="${url(a.path)}">
    <div class="showcase-cover">${img(thumb(a.art, 680), a.name)}</div>
    <div class="showcase-head">${img(thumb(a.icon), '')}<div><h3>${esc(a.name)}</h3><small>${esc(a.kind)}${a.origin === 'nimi-official' ? ' · ' + t('Nimi 原生', 'Nimi original') : ''}</small></div></div>
    <p>${esc(notes[a.id] || a.line)}</p>
  </a>
  <div class="showcase-foot">
    <a class="line" href="${url(a.path)}">${t('查看详情', 'Details')}${I('right')}</a>
  </div>
</article>`
  return `<section class="wrap block home-showcase" id="apps-showcase">
  <div class="section-head">
    <div>
      <span class="eyebrow">${t('精选应用', 'FEATURED APPS')}</span>
      <h2>${t('装上之后，能拿来做什么？', 'What can you run inside Nimi Home?')}</h2>
      <p class="deck">${t('从研究笔记、会议转写、流程图、演示文稿到音乐创作，所有桌面版都可在 Nimi Home 里一键安装；部分应用也支持先在浏览器直接打开。', 'Research notebooks, meeting transcripts, diagrams, slides and music studios—install any desktop edition in Nimi Home, or open browser-ready editions right away.')}</p>
    </div>
    ${line('apps', t('浏览全部应用', 'Browse all apps'))}
  </div>
  <div class="grid showcase-grid">${featured.map(card).join('')}</div>
  <div class="showcase-strip" id="in-browser">
    <p>${t('想先在浏览器里试用？在应用商店筛选支持免登录体验的应用。', 'Want to try an app first? Filter the catalog for apps you can use without signing in.')}</p>
    <div class="actions">${line('apps?platform=guest#browse', t('查看网页直开应用', 'Browse browser-ready apps'))}</div>
  </div>
</section>`
}
