import {
  lang,
  t,
  url,
  labels,
  read,
  all,
  apps,
  examples,
  caps,
  people,
} from './data.mjs'
import { I, thumb, join, img, line, link, pill, esc, section, control, filters } from './view.mjs'
const groups = JSON.parse(read('content/capability-groups.json'))
const source = JSON.parse(read('engine/preview-map.json'))
const appsByRoute = Object.fromEntries(
  Object.entries(source.previews).map(([id, p]) => [p.slice(0, -1), id]),
)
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
  'text.rerank': t('换个问题，沿着连线看哪段原文排到了第一。', 'Change the question and follow the lines to the top passage.'),
  'document.ocr': t('搜索 tide，定位扫描页中的词，再复制识别结果。', 'Search for “tide” to locate a word in the scan and copy the recognized text.'),
  'document.layout': t('选中图表、段落或表格，放大检查模型划出的区域。', 'Pick a chart, passage or table and inspect the detected region.'),
  'image.normal_map': t('在砖墙上拖动光源，调节凹凸强度。这里使用配套的实拍材质与法线贴图。', 'Move the light and adjust relief. This demo uses a photograph and its matching normal map.'),
  'vision.hand_landmarks': t('点选指尖查看坐标，再旋转骨架，看看手指的相对深度。', 'Select a fingertip to inspect its coordinates, then rotate the skeleton to see relative depth.'),
  'vision.head_reconstruct': t('拖动旋转头模，试试微笑和转动视线。这个头模由 GNM 在本机重建。', 'Rotate the head, make it smile and adjust its gaze. GNM reconstructed this mesh from the portrait.'),
  'vision.face_track': t('播放一段合成表演，拖动进度条，看同一组动作如何带动另一张脸。', 'Play the synthetic performance and scrub to see the tracked motion drive a different face.'),
  'audio.sound_effect.generate': t('试听钟声、阵雨与海浪。拖动进度条，听声音怎样消退。', 'Play a bell, rain or surf. Seek through the recording to hear the sound decay.'),
  'video.portrait.animate': t('打开声音，比较原图和语音驱动后的眨眼、口型。', 'Turn up the sound. Compare the portrait with the blinks and lip movement in the clip.'),
  'video.transform': t('切换海岸背景和彩绘风格，拖动分界线比较同一帧。', 'Switch between the coastal backdrop and mosaic style. Drag the divider to compare the same frame.'),
  'world.generate': t('拖动环绕小岛，拉近灯塔，看看入夜后的灯光。这里展示的是程序建模的三维场景。', 'Orbit the island, zoom in and try dusk. This interactive 3D scene was built in code.'),
  'text.generate': t('切换描述、JSON 和工具请求。示例中的工具没有执行。', 'Switch between a description, JSON and a tool request. The tool did not run.'),
  'text.embed': t('换个问题，再选一条笔记，对照向量与余弦相似度。', 'Switch questions, then pick a note to compare vectors and cosine similarity.'),
  'text.decide': t('选一条搜索结果，查看 Jev Search 的示例评分和摘要。', 'Pick a search result to see its sample rating and summary in Jev Search.'),
  'text.annotate': t('对比按句和按词换行，点一个词查看它在句子里的作用。', 'Compare sentence breaks with word counts. Select a word to inspect its role.'),
  'image.generate': t('拖动分界线，比较两次成图中的杯身和窗外光线。', 'Drag the divider to compare the glaze and window light.'),
  'image.upscale': t('对比同一张图片的低清版和清晰参考图，观察杯沿的纹理。', 'Inspect the rim of the cup in a low-resolution copy and its sharp reference.'),
  'image.face_swap': t('切换人物融合前后的场景，观察面部光影的变化。', 'Switch between the original scene and the blend to compare facial lighting.'),
  'vision.locate': t('点选物件，观察定位坐标怎样变化。', 'Pick an object to move the crosshairs.'),
  'video.generate': t('对比参考图和 Wan 生成的镜头，逐帧看纸船转向。', 'Compare the reference with the Wan clip and step through the turn.'),
  'video.upscale': t('拖动分界线，放大查看真实逐帧超分后的折痕与波纹。', 'Drag the divider and zoom in on the paper folds and ripples after upscaling.'),
  'video.face_swap': t('同一段语音驱动两张预先制作的人像，拖动分界线比较表情。', 'Compare two prepared portrait versions animated with the same speech.'),
  'audio.synthesize': t('切换声线，听听哪种语气适合故事旁白。', 'Compare voices and choose a narrator for a story.'),
  'audio.transcribe': t('点时间标记，听听原话。', 'Select a timestamp to hear that line.'),
  'voice.create': t('听山路旁白的两句录音。它们出自同一段样音，未进行声音克隆。', 'Both lines of the trail narration come from one recording. No voice was cloned.'),
  'audio.speaker.embed': t('换一段录音，对比同一声线与不同声线的相似度。分数不能用于确认身份。', 'Compare different excerpts. Voice similarity cannot establish identity.'),
  'realtime.interact': t('播放后试着插话，观察预录回复如何中断。', 'Try interrupting a prerecorded reply in progress.'),
  'audio.separate': t('播放后切换原混音和人声，也可以逐个开关 Demucs 分出的音轨。', 'Play the mix, isolate the voice or toggle individual Demucs stems.'),
  'audio.voice.convert': t('边听边切换原唱和转换后的歌声，对比音色与音高。', 'Switch between the original vocal and converted takes as they play.'),
  'music.generate': t('试听两段原创音乐，比较独奏和加入节奏组后的变化。', 'Listen to two original pieces, one with a rhythm section and one for solo piano.'),
  'music.transcribe': t('点音符跳到对应时刻，调高阈值以隐藏把握较低的起音。', 'Select a note to seek. Raise the cutoff to hide weaker onset estimates.'),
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
      tip: tips()[id],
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
const demoHeading = (title, note, action = '') =>
  `<div class="section-head demo-heading"><h2>${esc(title)}</h2>${note ? `<span class="demo-note">${esc(note)}</span>` : ''}${action}</div>`

export function homeDesk() {
  const src = `/window.html?lang=${lang}&view=home`
  return `<section id="desktop" class="home-band"><div class="wrap block">
 ${demoHeading(t('桌面演示', 'Desktop demo'), t('无需安装，使用示例数据。', 'Sample data. No installation required.'))}
 <div class="home-stage" data-home-stage data-home-auto="1" data-home-src="${esc(src)}">
 ${homeStageTop()}
 <div class="home-frame">${homePoster('eager')}</div>
 <div class="home-stage-info"><p class="stage-hint">${t('浏览器内互动演示，使用内置示例数据，不连接你的电脑或模型。', 'Interactive UI tour with sample data—no sign-in, no PC connection and no model calls.')}</p><a class="line stage-detail" data-detail href="${url('download')}">${t('下载 Nimi Home', 'Download Nimi Home')}${I('right')}</a><span class="stage-status" role="status"></span></div>
 </div>
 <div class="home-stage-next">${line('platform#lab', t('探索 AI 能力样例', 'Explore AI samples'))}${line('platform#permission', t('权限逐项控制', 'Permissions control'))}</div></div></section>`
}
export function homeFacade() {
  const src = `/window.html?lang=${lang}&view=home`
  return `<section id="home-preview" class="home-facade-section"><div class="wrap block">
 <div class="section-head"><div><span class="eyebrow">${t('Nimi Home 桌面端 · 免费开源', 'Nimi Home Desktop · Free & open source')}</span><h2>${t('先看看装在你电脑上的 Nimi Home', 'See Nimi Home on your computer')}</h2></div>${line('home#desktop', t('深入了解 Nimi Home', 'Explore Nimi Home'))}</div>
 <div class="home-stage home-facade" data-home-stage data-home-facade="1" data-home-auto="viewport" data-home-src="${esc(src)}">
 ${homeStageTop()}
 <div class="home-frame">${homePoster('lazy')}</div>
 <div class="home-stage-info"><p class="stage-hint">${t('直接点击画面体验完整桌面，使用内置示例数据，不连接你的电脑或模型。', 'Click anywhere inside to explore live with built-in sample data—no sign-in or PC connection.')}</p><div class="home-stage-links"><a class="line stage-detail" data-detail href="${url('home#desktop')}">${t('深入了解 Nimi Home', 'Explore Nimi Home')}${I('right')}</a>${line('download', t('下载 Nimi Home', 'Download Nimi Home'))}</div><span class="stage-status" role="status"></span></div>
 </div></div></section>`
}
export function lab({ home = false } = {}) {
  const choices = Object.keys(source.capabilities)
  const expandSample = t('放大样例', 'Expand sample')
  const zoomButton = `<button type="button" class="stage-btn" data-zoom-lab aria-expanded="false" title="${expandSample}" aria-label="${expandSample}">${I('expand')}</button>`
  const head = home
    ? `<div class="section-head"><div><span class="eyebrow">${t('交互样例 · 可回放模型结果，不发起推理', 'Interactive samples · Recorded outputs, no live inference')}</span><h2>${t('探索 ' + choices.length + ' 项 AI 能力', 'Explore ' + choices.length + ' AI capabilities')}</h2></div><div class="lab-head-actions">${line('platform', t('模型选择与权限', 'Models & permissions'))}${line('capabilities#list', t('查看完整能力目录', 'Browse the full catalog'))}</div></div>`
    : demoHeading(
        t(choices.length + ' 个交互样例', choices.length + ' interactive samples'),
        '',
        line('capabilities#list', t('完整能力目录', 'Full catalog')),
      )
  return `<section class="lab-band${home ? ' lab-home' : ''}" id="lab"><div class="wrap block">
 ${head}
 <div class="instrument" data-lab data-default-sample="${home ? 'vision.locate' : 'vision.head_reconstruct'}">
 ${home ? '' : zoomButton}
 <div class="instrument-picks">
 <div class="cap-tabs" role="group" aria-label="${t('能力分类', 'Capability categories')}">${join(groups, ({id: gid, [lang]: label, keys}) => `<button type="button" data-cap-tab="${gid}" aria-pressed="${gid === 'vision'}">${label} <b>${keys.length}</b></button>`)}</div>
 <div class="cap-board">${join(groups, ({id: gid, [lang]: label, keys}) => `<div class="cap-group${gid === 'vision' ? ' is-active' : ''}" data-cap-group="${gid}" role="group" aria-label="${label}"><div class="cap-group-list">${join(keys, (key) => `<button type="button" data-sample-key="${key}" aria-pressed="${key === (home ? 'vision.locate' : 'vision.head_reconstruct')}">${esc(caps[key].name)}</button>`)}</div></div>`)}</div></div>
 <div class="instrument-body"><div class="lab-frame"></div><div class="lab-words">
  <div class="lab-heading"><h3></h3>${home ? zoomButton : ''}</div>
  <p></p><div class="try-tip"></div>
  <button type="button" class="options-link" data-option="" aria-haspopup="dialog" hidden></button>
  <div class="lab-links">
   <a data-lab-link>${t('能力详情', 'View details')}${I('right')}</a>
   <a data-lab-apps hidden>${t('关联应用', 'Linked apps')}${I('right')}</a>
  </div>
 </div></div></div>
 <script type="application/json" id="lab-info">${JSON.stringify(
   Object.fromEntries(
     choices.map((k) => [
       k,
       {
         name: caps[k].name,
         body: caps[k].body,
         tip: tips()[k],
       },
     ]),
   ),
 ).replaceAll('<', '\\u003c')}</script></div></section>`
}
