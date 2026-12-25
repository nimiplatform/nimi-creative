import { read } from './data.mjs'
import { activities } from './activities.mjs'
const topics = new Map(
  JSON.parse(read('content/taxonomy.json')).tags.map((x) => [x.id, Object.values(x.label).join(' ')]),
)
export const vocabulary = {
  paper:
    '读书 看书 读论文 读文献 阅读论文 核对引文 读懂一篇论文 论文阅读 读一本书 文献 论文摘要 read a paper read a book read pdf research paper',
  character:
    '角色创建 创建角色 设计角色 做角色 写角色 人物设定 角色设计 角色创作 make a character character creation create a persona',
  captions: '视频字幕 翻译字幕 制作字幕 subtitles video captions',
  interview: '音频转文字 录音转文字 会议记录 会议纪要 voice to text transcribe interview',
  stories: '写故事 小说 互动小说 interactive story write fiction',
  chart: '可视化 表格 数据分析 data visualization make charts',
  world: '世界观 冒险 世界设定 worldbuilding build a world',
  prototype: '做网站 做网页 生成网页 网页设计 build a site web design',
}
const appSynonyms = {
  'note-gen': '做笔记 写笔记 记笔记 markdown take notes note taking',
  'next-ai-draw-io': '画图 流程图 架构图 原型图 draw diagram flowchart architecture',
  drawnix: '画图 流程图 思维导图 白板 draw whiteboard mindmap flowchart',
  presenton: 'PPT 幻灯片 演示文稿 做PPT slides presentation powerpoint',
  meetily: '会议 纪要 会议纪要 会议记录 会议转写 meeting notes transcript',
  overtone: '音乐 编曲 写歌 配乐 作曲 music compose song audio',
  nextchat: '聊天 对话 多模态对话 助手 chat conversation assistant',
  storybook: '读书 读故事 read a book',
}
export function purpose(a) {
  return [
    ...a.tag_ids.map((k) => topics.get(k)),
    ...activities()
      .filter((task) => task.options.some((o) => o.app.id === a.id))
      .flatMap((o) => [o.name, vocabulary[o.id]]),
    appSynonyms[a.id] || '',
  ].join(' ')
}
export const characterWords = (c) =>
  c?.id === 'wen-xi' ? '海鸥 报表 投行 海边 seagulls spreadsheets' : ''

// Handpicked cross-site destinations. Keep the long technical index in the handbook.
export function guides(t) {
  return [
    [
      '',
      t('Nimi 使用手册', 'Nimi handbook'),
      t('安装、使用、排障和开发', 'Install, use, troubleshoot and build'),
      '文档 帮助 docs documentation help',
    ],
    [
      'guide/models',
      t('选择和配置模型', 'Choose and set up a model'),
      t(
        '准备本地模型或云服务，完成第一次请求。',
        'Prepare local or cloud inference and get a first reply.',
      ),
      '模型 下载模型 本地模型 云模型 配置模型 密钥 models model setup API key',
    ],
    [
      'guide/models#reply',
      t('在 Home 试一句', 'Get a reply in Home'),
      t('给书店写一句门贴，无需另装应用。', 'Write a sign for the bookstore with no extra app.'),
      '第一条回复 问一句 first reply chat',
    ],
    [
      'guide/models#hardware',
      t('没有独立显卡', 'Without a dedicated GPU'),
      t('先检查电脑能运行什么。', 'Check which options fit your hardware.'),
      '显卡 独显 硬件 gpu memory',
    ],
    [
      'guide/connection#offline',
      t('断网后还能做什么？', 'What works offline?'),
      t(
        '区分首次登录、离线使用和依赖网络的服务。',
        'Check first sign-in, local use and network requirements.',
      ),
      '离线 离线模式 断网 offline no internet',
    ],
    [
      'guide/connection#host',
      t('网页连不上主电脑', 'Browser can’t reach my PC'),
      t('核对身份、直连网络和授权。', 'Check account, direct access and approval.'),
      '无法连接 主机 直连 connection help',
    ],
    [
      'guide/second-app',
      t('在第二款应用用同一个模型', 'Reuse a model in another app'),
      t(
        '把选好的引文写进一份自己能带走的书店笔记。',
        'Try a downloadable exercise across two desktop apps.',
      ),
      '共用模型 复用 第二个应用 账号默认配置 读书 NoteGen reuse account defaults',
    ],
    [
      'guide/companions',
      t('在 Home 和伙伴交谈', 'Talk to a companion in Home'),
      t('添加条件、记忆和问候设置。', 'Availability, memory and greetings.'),
      '聊天 伙伴记忆 织羽 chat with a companion',
    ],
    [
      'guide/leave',
      t('如果有一天，你决定离开 Nimi', 'If you decide to leave Nimi'),
      t('取回作品和资料，再检查能否继续。', 'Recover your work and test a copy.'),
      '导出 迁移 退出 离开nimi export leave nimi',
    ],
    [
      'build/independence#cost',
      t('估算接入成本', 'Cost of adoption'),
      t(
        '以阅读器为例，比较省下的服务与新增的维护。',
        'Estimate both infrastructure savings and new support work.',
      ),
      '接入成本 成本评估 运营成本 integration costs',
    ],
    [
      'start/develop-with-ai#audit',
      t('用 AI 评估一款已有应用', 'Assess an existing app with AI'),
      t('从只读检查开始。', 'Start with a read-only review.'),
      '接入 适配 AI Coding developer',
    ],
  ].map(([to, title, desc, tags]) => ({
    group: 'docs',
    path: '@docs/' + to,
    title,
    desc,
    tags,
    kind: 'Docs',
  }))
}
