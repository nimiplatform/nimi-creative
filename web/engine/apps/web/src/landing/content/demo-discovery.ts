import type { PreviewApp } from './preview-apps.js';

type AppId = PreviewApp['id'];
type Labels = readonly [zh: string, en: string];

// Short tasks for browsing. Keep the full descriptions for the detail view.
export const discoveryTasks: Record<AppId, Labels> = {
  'nimi.zhiyu': ['遇见新伙伴，延续每一次对话', 'Meet a companion and pick up your conversation'],
  'nimi.utopia': ['拜访伙伴居住的小岛', 'Visit your companions on their island'],
  'nimi.parentos': ['记录成长中的日常与变化', 'Keep a record of your child’s growth'],
  'nimi.harness': ['让伙伴处理任务，逐项确认改动', 'Delegate tasks and review each change'],
  'nimi.stage': ['为角色设计肖像、表演和配音', 'Create a portrait, performance and voice'],
  'nimi.storybook': ['在分支故事中选择自己的结局', 'Choose your own ending in a branching story'],
  'nimi.avatar': ['让伙伴以动态形象陪在桌面', 'Bring an animated companion to your desktop'],
  'nimi.lab': ['试一试模型能做什么', 'Try out a model and inspect the results'],
  'nimi.inscape': ['从日记里读懂自己', 'Reflect on your journal entries'],
  'nimi.odd-bureau': ['让照片里的物件成为案件证人', 'Question the objects in a photo to solve a case'],
  'nimi.overtone': ['探索声音，比较不同版本', 'Explore sounds and compare takes'],
  'nimi.polyagent': ['用模拟资金检验策略', 'Test a strategy with virtual funds'],
  'nimi.realm-persona-studio': ['从性格到声线，塑造一个角色', 'Shape a character’s personality and voice'],
  'nimi.realm-world-studio': ['为世界设计地点、人物和规则', 'Build a world with places, people and rules'],
  'nimi.shijing': ['结合节气，观察个人节律', 'Explore personal rhythms through the solar terms'],
  'io.github.nimiplatform.ai-pose-gallery-zh': ['组合姿势、服装与人像', 'Combine poses, outfits and portraits'],
  'io.github.nimiplatform.airi': ['和屏幕前的角色交流', 'Chat with a character on screen'],
  'io.github.nimiplatform.anything-llm': ['向文档提问，回到原文核对', 'Ask about a document and check the source'],
  'io.github.nimiplatform.bolt-diy': ['从想法到能预览的应用', 'Turn an idea into an app you can preview'],
  'io.github.nimiplatform.chatbox': ['用文字、图片和文档提问', 'Ask questions with text, images and files'],
  'io.github.nimiplatform.data-formulator': ['从表格出发，探索数据关系', 'Explore patterns in your data'],
  'ai.nimi.dsh': ['在不同设备上接着处理任务', 'Continue a task on another device'],
  'org.nimiplatform.deeptutor': ['带着问题阅读，保存学习笔记', 'Ask questions as you read and save notes'],
  'io.github.nimiplatform.deer-flow': ['从研究问题到可读的报告', 'Turn a research question into a report'],
  'io.github.nimiplatform.dyad': ['预览每一次代码修改', 'Preview each code change'],
  'io.github.nimiplatform.jev-search': ['用自然语言跨站搜索', 'Search across sites in your own words'],
  'io.github.nimiplatform.jev-ultrafast': ['观察浏览器如何完成任务', 'Watch a browser complete a task'],
  'langcore-live2d-studio': ['调整 Live2D 角色与舞台', 'Frame a Live2D character on stage'],
  'io.github.nimiplatform.mealie': ['把一周的食谱变成购物清单', 'Turn a weekly meal plan into a shopping list'],
  'io.github.nimiplatform.meetily': ['从会议纪要定位到发言原文', 'Trace a meeting note back to the transcript'],
  'moneyprinterturbo.studio': ['把脚本和素材编排成视频', 'Assemble a video from a script and clips'],
  'io.github.nimiplatform.next-ai-draw-io': ['将文字变成可编辑的流程图', 'Turn text into an editable flowchart'],
  'io.github.nimiplatform.nextchat': ['给不同对话选择角色面具', 'Choose a persona for each chat'],
  'io.github.nimiplatform.note-gen': ['整理想法，建立写作空间', 'Organize your ideas in a writing space'],
  'io.github.nimiplatform.open-design': ['在对话中推敲设计方案', 'Refine a design through conversation'],
  'io.github.nimiplatform.open-notebook': ['整合多份资料，追溯每条引用', 'Bring sources together and follow citations'],
  'io.github.nimiplatform.open-pencil': ['编辑设计文件，导出图层', 'Edit a design and export layers'],
  'io.github.nimiplatform.opencut': ['剪辑视频，校对时间轴上的字幕', 'Edit clips and check captions on a timeline'],
  'openmontage.studio': ['从剧本到分镜，逐镜审阅', 'Review a storyboard shot by shot'],
  'ai.nimi.openwhispr': ['把口述内容整理成笔记', 'Turn dictation into notes'],
  'io.github.nimiplatform.paperless-ai': ['整理扫描件并查找原文', 'Organize scans and find the original text'],
  'io.github.nimiplatform.pdfmathtranslate': ['对照原文与译文阅读论文', 'Read a paper alongside its translation'],
  'io.github.nimiplatform.presenton': ['从提纲生成可编辑的演示文稿', 'Turn an outline into editable slides'],
  'io.github.nimiplatform.prompt-optimizer': ['比较不同提示词的结果', 'Compare results from different prompts'],
  'io.github.nimiplatform.reactive-resume': ['从个人经历开始编写简历', 'Build a résumé from your experience'],
  'io.github.nimiplatform.readest': ['在原文旁保留高亮和笔记', 'Keep highlights and notes beside the text'],
  'io.github.nimiplatform.resume-matcher': ['对照职位要求修改简历', 'Tailor your résumé to a job description'],
  'io.github.nimiplatform.screenshot-to-code': ['把参考图转换为网页', 'Turn a reference image into a web page'],
  'io.github.nimiplatform.shinsekai': ['从小说角色开始写分支剧本', 'Write a branching script with novel characters'],
  'org.nimiplatform.sillytavern': ['挑选角色，续写一段对话', 'Pick a character and continue the dialogue'],
  'io.github.nimiplatform.toonflow-app': ['把姿势与纹理放进分镜画布', 'Work with poses and textures on a storyboard'],
  'nimiplatform.vane': ['对照引用检查文档问答', 'Check answers against cited passages'],
  'ai.nimi.videolingo': ['按时间轴校对双语字幕', 'Review bilingual subtitles on a timeline'],
  'nimiplatform.voicestudio': ['为有声书或视频设计声音', 'Design a voice for an audiobook or video'],
  'io.github.nimiplatform.weknora': ['整理文档，建立个人知识库', 'Build a personal knowledge base from files'],
};

export const discoveryFeatures = [
  {
    id: 'io.github.nimiplatform.open-notebook', accent: '#1e5779', action: ['查看研究工作区', 'Explore workspace'],
    description: ['把论文、网页与笔记整理到同一个笔记本，围绕原文提问并点击引用核对依据。',
      'Bring papers, web pages and notes into one notebook with cited answers and audio overviews.'],
  },
  {
    id: 'io.github.nimiplatform.note-gen', accent: '#2c5f4c', action: ['查看笔记样例', 'Explore notebook'],
    description: ['记录日常想法，用自己的本地或云端模型整理、润色并随时导出标准 Markdown。',
      'Capture ideas, summarize with your own local or cloud model, and export plain Markdown anytime.'],
  },
  {
    id: 'io.github.nimiplatform.meetily', accent: '#356345', action: ['查看会议纪要', 'Review meeting'],
    description: ['谁答应周五带来展架？顺着会议纪要回到发言原文，再整理出下一步要做的事。',
      'Who promised to bring the stand on Friday? Check the transcript against the meeting notes and write down the next steps.'],
  },
  {
    id: 'io.github.nimiplatform.next-ai-draw-io', accent: '#116e77', action: ['编辑流程图', 'Edit flowchart'],
    description: ['描述一个过程，得到一张可编辑的流程图。调整节点，比较前后版本。',
      'Describe a process to get an editable flowchart. Adjust the steps and compare the two versions.'],
  },
  {
    id: 'nimi.overtone', accent: '#5d457c', action: ['打开音乐工作台', 'Open studio'],
    description: ['在声音坐标上找灵感，编排歌词与乐谱，把多个生成版本放在一起听出差别。',
      'Explore moods on a sound pad, arrange lyrics and scores, and compare takes side by side.'],
  },
] satisfies { id: AppId; accent: string; action: Labels; description: Labels }[];

export const discoveryShelves = [
  {
    id: 'work', title: ['工作与笔记', 'Work & notes'],
    apps: ['io.github.nimiplatform.open-notebook', 'io.github.nimiplatform.note-gen', 'io.github.nimiplatform.meetily',
      'io.github.nimiplatform.presenton', 'io.github.nimiplatform.paperless-ai', 'io.github.nimiplatform.nextchat',
      'ai.nimi.openwhispr', 'io.github.nimiplatform.deer-flow', 'io.github.nimiplatform.chatbox'],
  },
  {
    id: 'creative', title: ['创作、设计与音频', 'Creative, design & audio'],
    apps: ['io.github.nimiplatform.next-ai-draw-io', 'nimi.overtone', 'io.github.nimiplatform.open-pencil',
      'io.github.nimiplatform.opencut', 'openmontage.studio', 'moneyprinterturbo.studio',
      'io.github.nimiplatform.screenshot-to-code', 'io.github.nimiplatform.bolt-diy',
      'nimiplatform.voicestudio', 'io.github.nimiplatform.toonflow-app', 'nimi.stage'],
  },
  {
    id: 'lifestyle', title: ['日常、数据与探索', 'Everyday life & data'],
    apps: ['nimi.parentos', 'nimi.shijing', 'nimi.inscape', 'io.github.nimiplatform.data-formulator',
      'io.github.nimiplatform.prompt-optimizer', 'io.github.nimiplatform.jev-search',
      'io.github.nimiplatform.jev-ultrafast'],
  },
  {
    id: 'stories', title: ['故事与世界创作', 'Stories & worlds'],
    apps: ['nimi.storybook', 'nimi.odd-bureau', 'nimi.realm-world-studio', 'nimi.realm-persona-studio'],
  },
] satisfies { id: string; title: Labels; apps: AppId[] }[];

export const conceptPreviewAppIds = ['nimi.zhiyu', 'nimi.utopia'] as const satisfies readonly AppId[];
