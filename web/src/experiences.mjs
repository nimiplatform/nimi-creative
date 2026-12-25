import {
  lang,
  t,
  url,
  labels,
  read,
  all,
  apps,
  featuredAppsForCapability,
  examples,
  caps,
  people,
} from './data.mjs'
import { I, thumb, join, img, line, link, pill, esc, section, control, filters } from './view.mjs'
const source = JSON.parse(read('engine/preview-map.json'))
const appsByRoute = Object.fromEntries(
  Object.entries(source.previews).map(([id, p]) => [p.slice(0, -1), id]),
)
export const playable = (key) => Object.hasOwn(source.capabilities, key)
export const hasPreview = (path) => Object.hasOwn(appsByRoute, path)
export const demoID = (path) => appsByRoute[path] || path
export const launch = (path, label = t('查看界面演示', 'Explore the UI tour'), cls = 'pill', joiner = '') => {
  if (path.startsWith('apps/') && !hasPreview(path)) return ''
  const id = demoID(path)
  return `<button class="launch ${cls}" type="button" data-try="${esc(id)}" aria-haspopup="dialog" ${joiner ? 'aria-label="' + esc(joiner) + '"' : ''}>${I('play')}<span>${esc(label)}</span></button>`
}
export const hints = () => ({
  'bolt-diy': t(
    '批准一处示例修改，再看差异和预览。',
    'Approve a sample edit, check the diff and inspect the preview.',
  ),
  chatbox: t(
    '在「我的助手」里选旅行规划师，看看对话方式。',
    'Choose the travel planner in My assistants and try a conversation.',
  ),
  'data-formulator': t(
    '在电影表里更换字段，比较制作预算和全球票房。',
    'Pick fields from the movie table and compare budget with worldwide gross.',
  ),
  deeptutor: t('从示例问题打开推导过程，查看引用。', 'Open the worked example and trace its sources.'),
  'deer-flow': t(
    '在研究工作区切换报告和计数表，回到原始材料。',
    'Switch between the field brief and its source table.',
  ),
  inscape: t(
    '试着从两个角度看待同一个选择。请用虚构材料。',
    'Use a fictional decision to explore two perspectives.',
  ),
  'io-github-nimiplatform-ai-pose-gallery-zh': t(
    '18+ · 为同一个人像换姿势和服装，核对参考组合。',
    '18+ · Change pose and outfit and review the reference set.',
  ),
  'jev-search': t(
    '查看示例搜索结果，再去查它的出处。',
    'Open the example results and inspect the sources.',
  ),
  'jev-ultrafast': t(
    '点「开始」，在执行前审阅下一步。',
    'Start the example and review the next action.',
  ),
  meetily: t(
    '切换转录和摘要，对照决定与当时的原话。',
    'Compare the summary with the wording in the transcript.',
  ),
  moneyprinterturbo: t(
    '对照脚本与制作参数，看看一次任务会用到什么。',
    'Review the script and the settings used for this production.',
  ),
  'next-ai-draw-io': t(
    '添加示例步骤，再查看流程图的不同版本。',
    'Add a sample step, then compare diagram revisions.',
  ),
  nextchat: t(
    '先选一张面具，观察它怎样影响一段对话。',
    'Pick a mask and see how it frames a conversation.',
  ),
  'note-gen': t(
    '改写花园日记，预览 Markdown，再试试按段落首句总结。',
    'Edit the garden journal, preview Markdown and try the first-sentence summary.',
  ),
  'odd-bureau': t(
    '点桌上的物件取证，找出谁拿走了一瓣橘子。',
    'Question the objects on the table. Who took a slice of orange?',
  ),
  'open-notebook': t(
    '展开城市花园资料，试着记下一段观察，再下载 Markdown。',
    'Read the urban garden notes. Write an observation and save it as Markdown.',
  ),
  opencut: t(
    '在时间线上选中一个片段，再试着加一行文字。',
    'Select a clip on the timeline and try adding a line of text.',
  ),
  openmontage: t(
    '进入制作台，看看一份素材如何变成分镜。',
    'See how source material becomes a sequence of shots in the studio.',
  ),
  openwhispr: t(
    '从口述记录出发，看看能怎样整理成笔记。',
    'Explore the journey from dictation to a note.',
  ),
  overtone: t(
    '切换预设方向，对比作品的结构与说明。这里没有音频输出。',
    'Compare the structure of preset examples. This preview is silent.',
  ),
  'paperless-ai': t(
    '核对示例发票，选择是否采用建议的文档信息。',
    'Review an invoice before applying the suggested metadata.',
  ),
  parentos: t(
    '只用样例档案，翻看成长随记里的一天。',
    'Explore a day in the sample family journal.',
  ),
  presenton: t(
    '添加一张示例幻灯片，进入演示视图检查它。',
    'Add a sample slide and check it in presentation mode.',
  ),
  'prompt-optimizer': t(
    '调整原始提示词，对照优化前后的表达。',
    'Inspect the original prompt and its suggested revision.',
  ),
  'realm-persona-studio': t(
    '打开晚星，改写「一句话介绍」，再保存示例草稿。',
    'Open Wanxing, rewrite her one-line introduction, then save the sample draft.',
  ),
  'realm-world-studio': t(
    '打开「潮汐之间」，看看一个地方有哪些人物与规则。',
    'Open the sample world and explore its people and rules.',
  ),
  'screenshot-to-code': t(
    '在桌面和手机预览之间切换，再看看代码。',
    'Compare desktop and phone layouts, then inspect the code.',
  ),
  shijing: t(
    '换一天或一个月，看看不同时间尺度的展示。',
    'Switch between a day and a month to compare time scales.',
  ),
  sillytavern: t(
    '18+ · 打开人物和世界信息，再回到故事。',
    '18+ · Explore the character and world notes, then return to the story.',
  ),
  storybook: t(
    '翻开《雾港来信》，走到第一个选择，再换一条路。',
    'Open the harbor story, make a choice and try another path.',
  ),
  'toonflow-app': t(
    '选中一个镜头，把它同画布上的材料联系起来。',
    'Select a shot and inspect its links on the canvas.',
  ),
  voicestudio: t(
    '选择示例声音，查看脚本与试听设置。',
    'Select a sample voice and inspect the script and preview controls.',
  ),
  zhiyu: t('选择禾罐，读开场白，写一封不会送出的回信。', 'Meet Heguan and write an unsent reply.'),
  utopia: t('选一处岛上地点，再试着换一幅画卷。', 'Visit a spot on the island, then switch landscapes.'),
  harness: t(
    '打开任务，检查文件后再决定是否接受修改。',
    'Review the file before deciding whether to accept a proposed change.',
  ),
  stage: t(
    '排练一场对白，再到制作页安排镜头。',
    'Rehearse a conversation and explore the production view.',
  ),
  avatar: t(
    '听一段禾罐的声音，尝试不同的形象设置。',
    'Hear Heguan’s voice, then explore appearance settings.',
  ),
  lab: t('从一个示例输入出发，回看模型输出。', 'Pick a sample input and replay its output.'),
  polyagent: t('用模拟数据对照订单与决策记录。', 'Inspect simulated orders alongside the decision log.'),
  airi: t('选一句话，看看人物的回应。', 'Choose a line to see the character respond.'),
  'anything-llm': t(
    '切换两个工作区，对照问题和资料来源。',
    'Switch workspaces and compare the questions and sources.',
  ),
  dsh: t(
    '先看文件和改动范围，再决定是否允许示例操作。',
    'Check the workspace files before approving or declining an action.',
  ),
  dyad: t(
    '审阅方案，批准后再预览修改。',
    'Review the plan before approving and previewing the changes.',
  ),
  'langcore-live2d-studio': t(
    '换一个背景，缩放或镜像舞台上的静态人物。',
    'Change the backdrop and resize or mirror the still portrait.',
  ),
  mealie: t(
    '选两道菜，看看购物单上会多出什么。',
    'Choose recipes and add their ingredients to the shopping list.',
  ),
  'open-design': t(
    '运行一个示例，对照几种交付形式。',
    'Run a sample and inspect the different deliverables.',
  ),
  'open-pencil': t(
    '选中文字或图层，观察画布和属性栏。',
    'Select a layer and inspect its properties on the canvas.',
  ),
  pdfmathtranslate: t(
    '预览译文，对照同一页上的两种语言。',
    'Preview the translation alongside the source page.',
  ),
  'reactive-resume': t(
    '先改一处内容，再换设计，看看什么被保留。',
    'Edit a detail and switch the design to see what carries over.',
  ),
  readest: t(
    '高亮一段文字，翻页，再回到笔记。',
    'Highlight a passage, turn the page and revisit your notes.',
  ),
  'resume-matcher': t(
    '对照职位要求，把建议采纳到副本里。',
    'Compare the job description and apply an edit to a copy.',
  ),
  shinsekai: t(
    '从一封来信开始，查看角色和分支设置。',
    'Start with a letter and inspect the cast and branching choices.',
  ),
  vane: t(
    '切换到资料库，核对回答所用的来源。',
    'Visit the library to check the sources behind an answer.',
  ),
  videolingo: t(
    '沿时间轴检查字幕，比较原文和译文。',
    'Review the source and translated captions along the timeline.',
  ),
  weknora: t(
    '点引用，找到访客问题对应的手册原文。',
    'Open a citation and find the passage in the visitor guide.',
  ),
})
const tips = () => ({
  'text.generate': t(
    '同一张照片，试着换成 JSON 或工具调用。',
    'Compare text, JSON and tool calls for one photo.',
  ),
  'text.embed': t(
    '切换问题，观察资料按意思重新排序。',
    'Change the query to reorder passages by meaning.',
  ),
  'text.decide': t('换一道选择题，观察各方案的分数。', 'Switch decisions and compare the scores.'),
  'text.annotate': t(
    '比较按字数切分和按语义断句。',
    'Compare a character limit with language-aware splits.',
  ),
  'image.generate': t('对照两次成图，哪些细节没有改变？', 'Which details survive an edit?'),
  'image.upscale': t(
    '拖动分界线比较模糊图和清晰参考图。',
    'Compare a blurred frame with a sharp reference.',
  ),
  'image.face_swap': t('对照素材和示例结果。', 'Compare the supplied references and the sample result.'),
  'vision.locate': t('点选物件，观察定位坐标怎样变化。', 'Pick an object to move the crosshairs.'),
  'video.generate': t(
    '播放预制动画，看看纸船怎样随水波起伏。',
    'Watch a prepared animation of a paper boat on rippling water.',
  ),
  'video.upscale': t(
    '拖动分界线比较单帧。连续画面是否稳定，要用视频实测。',
    'Compare a single frame. Check flicker separately on real footage.',
  ),
  'video.face_swap': t(
    '把两张静帧叠起来，比较视线与表情。',
    'Overlay two stills to compare expressions.',
  ),
  'audio.synthesize': t('切换声线再试听。', 'Switch voices and listen.'),
  'audio.transcribe': t('点时间标记，听听原话。', 'Select a timestamp to hear that line.'),
  'voice.create': t(
    '两句取自同一段录音，示意声线的一致性。',
    'Two lines from one recording illustrate a consistent voice.',
  ),
  'audio.speaker.embed': t(
    '听听两位角色的声音。这里没有提取声纹。',
    'Compare two voices by ear. No voiceprints are extracted.',
  ),
  'realtime.interact': t('播放后试着插话，观察回复如何中断。', 'Try interrupting a reply in progress.'),
})
export function experiences() {
  const registry = {}
  const prompts = hints()
  for (const [id, slug] of Object.entries(source.previews)) {
    const path = slug.slice(0, -1),
      a = all[path]
    if (!a || !prompts[a.id] || (a.app_id && a.app_id !== id))
      throw Error('Review preview mapping: ' + id)
    registry[id] = { path, name: a.name, tip: prompts[a.id], type: 'app', released: !!a.app_id }
  }
  for (const id of Object.keys(source.capabilities)) {
    if (!caps[id]) throw Error('Review capability ' + id)
    registry[id] = {
      path: 'capabilities#' + id,
      type: 'cap',
      name: caps[id].name,
      tip:
        tips()[id] ||
        t('本项提供无声原理示意，可操作控件查看区别。', 'A silent, interactive diagram of the process.'),
    }
  }
  for (const c of people) {
    if (!c.demo) continue
    registry['meet:' + c.id] = {
      path: c.path,
      name: t('伙伴示例 · ', 'Companion sample · ') + c.name,
      person: c.demo,
      type: 'cast',
      tip: t(
        '读读' + c.name + '的开场白。回信可以下载，不会送出。',
        'Read the opening from ' + c.name + '. Download your words. Nothing is sent.',
      ),
    }
  }
  registry.home = {
    path: 'home',
    name: t('Nimi Home 界面演示', 'Nimi Home UI tour'),
    type: 'home',
    tip: t(
      '浏览器内互动演示，使用内置示例数据，不连接你的电脑或模型。',
      'Interactive UI tour with sample data—no sign-in, no PC connection and no model calls.',
    ),
  }
  return registry
}
const homeStageTop = () => `<div class="home-stage-top">
 <span class="home-stage-title-wrap"><strong id="home-stage-title" data-home-title>Nimi Home</strong><span class="home-live-pill" data-home-live-state><i class="live-dot" aria-hidden="true"></i><span>${t('实时交互演示', 'Live interactive')}</span></span></span>
 <div class="home-stage-actions">
  <button type="button" class="stage-btn" data-share title="${t('复制演示链接', 'Copy tour link')}" aria-label="${t('复制演示链接', 'Copy tour link')}">${I('link')}</button>
  <button type="button" class="stage-btn" data-reload title="${t('重置演示', 'Reset tour')}" aria-label="${t('重置演示', 'Reset tour')}">${I('refresh')}</button>
  <button type="button" class="stage-btn home-zoom-btn" data-zoom-home aria-expanded="false">${I('expand')}<span>${t('放大', 'Expand')}</span></button>
 </div>
</div>`
const homePoster = (loading = 'lazy') =>
  `<picture class="home-poster-pic"><source media="(max-width: 640px)" srcset="/tour/${lang}-mobile.webp"><img class="home-poster" src="/tour/${lang}-0.webp" alt="${esc(t('Nimi Home 桌面首页界面预览', 'Nimi Home desktop workspace preview'))}" width="1432" height="816" loading="${loading}" decoding="async"></picture>`
export function homeDesk() {
  const src = `/window.html?lang=${lang}&view=home`
  return `<section id="desktop" class="home-band"><div class="wrap block">
 <div class="section-head"><div><span class="eyebrow">${t('Nimi Home 界面演示 · 无需安装', 'Nimi Home UI tour · No install')}</span><h2>${t('直接体验 Nimi Home 桌面', 'Try the Nimi Home desktop live')}</h2></div></div>
 <div class="home-stage" data-home-stage data-home-auto="1" data-home-src="${esc(src)}">
 ${homeStageTop()}
 <div class="home-frame">${homePoster('eager')}</div>
 <div class="home-stage-info"><p class="stage-hint">${t('浏览器内互动演示，使用内置示例数据，不连接你的电脑或模型。', 'Interactive UI tour with sample data—no sign-in, no PC connection and no model calls.')}</p><a class="line stage-detail" data-detail href="${url('download')}">${t('下载 Nimi Home', 'Download Nimi Home')}${I('right')}</a><span class="stage-status" role="status"></span></div>
 </div>
 <div class="home-stage-next">${line('platform#lab', t('体验 20 项 AI 能力', 'Explore 20 AI capabilities'))}${line('platform#permission', t('权限逐项控制', 'Permissions control'))}</div></div></section>`
}
export function homeFacade() {
  const src = `/window.html?lang=${lang}&view=home`
  return `<section id="home-preview" class="wrap block home-facade-section">
 <div class="section-head"><div><span class="eyebrow">${t('Nimi Home 桌面端 · 免费开源', 'Nimi Home Desktop · Free & open source')}</span><h2>${t('先看看装在你电脑上的 Nimi Home', 'See Nimi Home on your computer')}</h2></div>${line('home#desktop', t('深入了解 Nimi Home', 'Explore Nimi Home'))}</div>
 <div class="home-stage home-facade" data-home-stage data-home-facade="1" data-home-auto="viewport" data-home-src="${esc(src)}">
 ${homeStageTop()}
 <div class="home-frame">${homePoster('lazy')}</div>
 <div class="home-stage-info"><p class="stage-hint">${t('直接点击画面体验完整桌面，使用内置示例数据，不连接你的电脑或模型。', 'Click anywhere inside to explore live with built-in sample data—no sign-in or PC connection.')}</p><div class="home-stage-links"><a class="line stage-detail" data-detail href="${url('home#desktop')}">${t('深入了解 Nimi Home', 'Explore Nimi Home')}${I('right')}</a>${line('download', t('下载 Nimi Home', 'Download Nimi Home'))}</div><span class="stage-status" role="status"></span></div>
 </div></section>`
}
const labGroups = () => [
  [
    'vision',
    t('视觉与图像', 'Vision & image'),
    ['vision.locate', 'image.generate', 'image.upscale', 'image.face_swap'],
  ],
  ['video', t('视频', 'Video'), ['video.generate', 'video.upscale', 'video.face_swap']],
  [
    'speech',
    t('语音与实时', 'Speech & live'),
    ['audio.transcribe', 'audio.synthesize', 'voice.create', 'audio.speaker.embed', 'realtime.interact'],
  ],
  [
    'music',
    t('音乐与音频', 'Music & audio'),
    ['music.generate', 'music.transcribe', 'audio.separate', 'audio.voice.convert'],
  ],
  [
    'text',
    t('文本与推理', 'Text & reasoning'),
    ['text.generate', 'text.embed', 'text.decide', 'text.annotate'],
  ],
]
export function lab({ home = false } = {}) {
  const groups = labGroups()
  const choices = Object.keys(source.capabilities)
  const capCount = Object.keys(caps).length
  const grouped = groups.flatMap(([, , keys]) => keys)
  if (grouped.length !== choices.length || choices.some((k) => !grouped.includes(k)))
    throw Error('Review capability lab groups')
  const head = home
    ? `<div class="section-head"><div><span class="eyebrow">${t('多模态 AI 能力 · 一次配好，多款应用复用', 'Multimodal AI · Configure once, reuse across apps')}</span><h2>${t('文本、图像、视频、语音、音乐——20 项能力直接试', 'Explore 20 AI capabilities across text, image, video, speech & music')}</h2></div><div class="lab-head-actions">${line('platform', t('模型切换与权限控制', 'Model routing & permissions'))}${line('capabilities#list', t('全部 ' + capCount + ' 项能力', 'All ' + capCount + ' capabilities'))}</div></div>`
    : `<div class="section-head"><h2>${t('20 项常用 AI 能力现场看效果', 'Try 20 everyday AI capabilities live')}</h2>${line('capabilities#list', t('查看全部 ' + capCount + ' 项能力目录', 'See all ' + capCount + ' capabilities'), 'right')}</div>`
  return `<section class="lab-band${home ? ' lab-home' : ''}" id="lab"><div class="wrap block">
 ${head}
 <div class="instrument" data-lab><div class="instrument-picks">
 <div class="cap-tabs" role="group" aria-label="${t('能力分类', 'Capability categories')}">${join(groups, ([gid, label, keys]) => `<button type="button" data-cap-tab="${gid}" aria-pressed="${gid === 'vision'}">${label} <b>${keys.length}</b></button>`)}</div>
 <div class="cap-board">${join(groups, ([gid, label, keys]) => `<div class="cap-group${gid === 'vision' ? ' is-active' : ''}" data-cap-group="${gid}"><div class="cap-group-head"><span>${label}</span><b>${keys.length}</b></div><div class="cap-group-list">${join(keys, (key) => `<button type="button" data-sample-key="${key}" aria-pressed="${key === 'vision.locate'}">${esc(caps[key].name)}</button>`)}</div></div>`)}</div></div>
 <div class="instrument-body"><div class="lab-frame"></div><div class="lab-words"><span class="eyebrow">${t('预设样例', 'Sample material')}</span><h3></h3><p></p><div class="try-tip"></div><div class="use-examples"></div><button type="button" class="line options-link" data-option="" aria-haspopup="dialog" aria-label="${esc(t('查看本地模型与云服务', 'Inspect local models and cloud providers'))}" hidden></button><div class="actions"><button type="button" class="line" data-zoom-lab>${I('expand')}${t('放大', 'Expand')}</button><button type="button" class="line" data-copy="lab">${I('link')}${t('复制链接', 'Copy link')}</button><a class="line" data-lab-link>${t('查能力声明', 'See declarations')}${I('right')}</a></div></div></div></div>
 <script type="application/json" id="lab-info">${JSON.stringify(
   Object.fromEntries(
     choices.map((k) => [
       k,
       {
         name: caps[k].name,
         body: caps[k].body,
         uses: featuredAppsForCapability(k, 2).map((a) => ({ name: a.name, path: a.path })),
         tip:
           tips()[k] ||
           t(
             '无声交互图解：可操作控件了解步骤与原理，不输出音频。',
             'Silent interactive workflow diagram—use the controls to inspect each step (no audio output).',
           ),
       },
     ]),
   ),
 ).replaceAll('<', '\\u003c')}</script></div></section>`
}
