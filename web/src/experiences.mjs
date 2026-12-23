import { lang, t, url, labels, read, all, apps, examples, caps, people } from './data.mjs'
import { I, thumb, join, img, line, link, pill, esc, section, control, filters } from './view.mjs'
const source = JSON.parse(read('engine/preview-map.json'))
const appsByRoute = Object.fromEntries(
  Object.entries(source.previews).map(([id, p]) => [p.slice(0, -1), id]),
)
export const previewCount = Object.keys(source.previews).length
export const playable = (key) => Object.hasOwn(source.capabilities, key)
export const hasPreview = (path) => Object.hasOwn(appsByRoute, path)
export const demoID = (path) => appsByRoute[path] || path
export const launch = (path, label = t('试玩', 'Try it'), cls = 'pill', joiner = '') => {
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
    '18+ · 试着从两个角度看待同一个选择。请用虚构材料。',
    '18+ · Use a fictional decision to explore two perspectives.',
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
    '18+ · 只用样例档案，翻看成长随记里的一天。',
    '18+ · Explore a day in the sample family journal.',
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
      name: t('织羽 · ', 'Zhiyu · ') + c.name,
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
    name: t('Home 早期原型', 'Early Home prototype'),
    type: 'home',
    tip: t(
      '早期界面示例。试发消息再切回 Home。0.4.0 不预装织羽。',
      'Earlier interface. Try a message, then return to Home. Version 0.4.0 no longer bundles Zhiyu.',
    ),
  }
  return registry
}
const splitModes = () => [
  ['home', 'Nimi Home', t('在两个窗口接着聊', 'One chat, two windows')],
  ['apps', labels.apps, t('找一款应用，亲手试试', 'Find a tool and try it')],
  [
    'explore',
    t('认识伙伴', 'Meet a companion'),
    t('从故事世界里找一个人', 'Find someone in a story world'),
  ],
  [
    'runtime',
    t('模型与服务', 'Models & services'),
    t('查看本地模型和云服务', 'Explore models and providers'),
  ],
  [
    'integrations',
    t('连接与授权', 'Connections'),
    t('看看怎样管理访问权限', 'Manage access to integrations'),
  ],
]
export function homeDesk() {
  return `<section id="desktop" class="wrap home-entrances"><div><span class="eyebrow">${t('交互样例 · 非当前安装界面', 'Illustration · Earlier interface')}</span><h2>${t('早期桌面原型', 'An earlier desktop')}</h2>
 <p>${t('回看把同一段对话放进两个窗口的实验。这里预装了织羽，当前版本可以直接在 Home 聊天。', 'See how one conversation worked in two windows. This prototype includes Zhiyu. Today you can chat directly in Home.')}</p>
 ${line('play', t('全部应用试玩', 'All app previews'))}</div>
 <div>${join(splitModes(), ([key, label, tip]) => `<button class="desk-choice" data-try="home" data-surface="${key}" aria-haspopup="dialog"><b>${label}</b><span>${tip}</span>${I('right')}</button>`)}</div>
 </section>`
}
export function play() {
  const title = t('试玩间', 'Playground'),
    desc = t(
      '探索 Nimi Home 和 ' +
        Object.keys(source.previews).length +
        ' 款应用的样例。这里的操作不会改动正式应用。',
      'Explore Nimi Home and ' +
        Object.keys(source.previews).length +
        ' app previews with sample material. Your account and installed apps stay untouched.',
    )
  const prompts = hints()
  const focus = [
    'examples/zhiyu',
    'apps/odd-bureau',
    'apps/realm-persona-studio',
    'apps/open-notebook',
    'examples/readest',
    'apps/storybook',
  ]
  const items = [
    ...focus.map((k) => all[k]),
    ...[...apps, ...examples].filter((a) => !focus.includes(a.path)),
  ].filter((a) => a && hasPreview(a.path))
  return {
    path: 'play',
    title,
    desc,
    cover: '/art/kit.webp',
    body: `<section class="play-start"><div class="wrap">
 <div><span class="eyebrow">${t('不用登录 · 不调用真实模型', 'No sign-in · No live model')}</span><h1>${title}</h1><p>${desc}</p><div class="actions">${launch('home', t('早期 Home 原型', 'Early Home prototype'))}${line('platform#lab', t('去能力实验室', 'Capability lab'))}${line('apps?platform=guest#browse', t('去真实网页应用', 'Try the web apps'))}</div></div>
 <div class="toys">${join(['examples/utopia', 'apps/realm-world-studio', 'apps/odd-bureau'], (key, i) => `<button data-try="${demoID(key)}" aria-label="${t('试玩 ', 'Try ') + all[key].name}">${img(thumb(all[key].art, 680), '', '', true)}<b>${all[key].name}${I('play')}</b></button>`)}</div></div></section>
 <section class="wrap block browse" id="shelf" data-browser>${filters(control('origin', { app: t('已列入发行目录', 'Listed releases'), study: t('其他示例', 'Other previews') }, t('全部试玩', 'All previews')), line('apps', t('查看正式发行', 'Browse releases')), t('找应用或操作，如「高亮」', 'Find an app or action, e.g. highlight'))}
 <div class="demo-shelf">${join(items, (a) => `<article data-item data-origin="${a.app_id ? 'app' : 'study'}" data-text="${esc([a.name, a.alias, a.id, a.line, prompts[a.id]].join(' '))}"><button data-try="${demoID(a.path)}" aria-label="${esc(t('试玩 ', 'Try ') + a.name)}" aria-haspopup="dialog">${img(thumb(a.art, 680))}${I('play')}</button><div><h3>${esc(a.name)}</h3><p>${prompts[a.id]}</p>${line(a.path, a.app_id ? t('详情与获取', 'Get the app') : t('示例说明', 'About the preview'))}</div></article>`)}</div></section>`,
  }
}
export function lab() {
  const choices = Object.keys(source.capabilities)
  return `<section class="lab-band" id="lab"><div class="wrap block">
 <div class="section-head"><h2>${t('从一张照片开始，试试 AI 能做什么。', 'Start with a photo. See what AI can do.')}</h2>${line('capabilities#list', t('完整目录', 'Full list'), 'down')}</div>
 <div class="instrument" data-lab><div class="instrument-picks">${join(['vision.locate', 'image.upscale', 'text.generate', 'image.generate', 'audio.transcribe'], (key) => `<button data-sample-key="${key}" aria-pressed="${key === 'vision.locate'}">${key === 'text.generate' ? t('图文理解', 'Photo to text') : caps[key].name}</button>`)}
 ${control('sample', Object.fromEntries(choices.map((k) => [k, caps[k].name])), t('全部 ' + choices.length + ' 项', 'All ' + choices.length))}</div>
 <div class="instrument-body"><div class="lab-frame"></div><div class="lab-words"><span class="eyebrow">${t('预设样例', 'Sample material')}</span><h3></h3><p></p><div class="try-tip"></div><div class="use-examples"></div><button class="line options-link" data-option="" aria-haspopup="dialog" hidden></button><div class="actions"><button class="line" data-zoom-lab>${I('expand')}${t('放大', 'Expand')}</button><button class="line" data-copy="lab">${I('link')}${t('复制链接', 'Copy link')}</button><a class="line" data-lab-link>${t('查能力声明', 'See declarations')}${I('right')}</a></div></div></div></div>
 <script type="application/json" id="lab-info">${JSON.stringify(
   Object.fromEntries(
     choices.map((k) => [
       k,
       {
         name: caps[k].name,
         body: caps[k].body,
         uses: apps
           .filter((a) => a.capabilities.includes(k))
           .slice(0, 2)
           .map((a) => ({ name: a.name, path: a.path })),
         tip: tips()[k] || t('无声交互图解。不提供录音。', 'Interactive diagram without recordings.'),
       },
     ]),
   ),
 ).replaceAll('<', '\\u003c')}</script></div></section>`
}
