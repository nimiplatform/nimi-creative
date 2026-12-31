import { t, all, url, labels, apps, caps } from './data.mjs'
import {
  link,
  esc,
  img,
  line,
  actionLinks,
  pill,
  I,
  section,
  control,
  join,
  thumb,
  back,
  lead,
} from './view.mjs'

// Ordered by the fit of one actual operation, independent of source or release order.
// Extra contracts describe a particular task, not blanket model requirements.
export function activities() {
  const items = [
    [
      'paper',
      t('读懂一篇论文', 'Read a paper'),
      t(
        '找出一个有出处的数字，再沿引用回到原文核对。',
        'Find one figure and follow the citation back to the original.',
      ),
      'collections/fieldnotes',
      [
        [
          'open-notebook',
          t(
            '选择几份资料，围绕同一问题提问，逐条核对引用。',
            'Ask across selected sources and verify individual claims.',
          ),
          ['text.generate'],
        ],
        [
          'paperless-ai',
          t(
            '如果手里是扫描资料和 PDF 档案，先识别文字，再查原件。',
            'For scans and PDF archives, recognize text first and then search the originals.',
          ),
          ['document.ocr', 'text.generate'],
        ],
        [
          'note-gen',
          t(
            '把读论文时的摘录与想法直接整理成 Markdown 笔记。',
            'Turn reading excerpts and thoughts directly into organized Markdown notes.',
          ),
          ['text.generate'],
        ],
      ],
    ],
    [
      'interview',
      t('把访谈录音变成文字', 'Transcribe an interview'),
      t(
        '把一句关键的话放回录音里的时刻，听听前后有没有改变它的意思。',
        'Find one decisive line and check the context on either side.',
      ),
      'capabilities#audio.transcribe',
      [
        [
          'meetily',
          t(
            '从摘要回到发言时间，核实决定是谁说的。',
            'Check a decision against its timestamp in the transcript.',
          ),
          ['audio.transcribe'],
        ],
        [
          'openwhispr',
          t(
            '把录音整理为逐句文字，进一步处理口述笔记。',
            'Review the transcript sentence by sentence and turn dictation into notes.',
          ),
          ['audio.transcribe'],
        ],
        [
          'voicestudio',
          t(
            '转写完成后还要做旁白时，可以继续整理脚本。',
            'Choose this for transcription followed by narration work.',
          ),
          ['audio.transcribe'],
        ],
      ],
    ],
    [
      'chart',
      t('把观察记录画成图', 'Visualize field notes'),
      t(
        '计数和流程需要不同的图。先决定读者最需要看清的是大小、先后，还是出处。',
        'Decide whether the reader needs to see quantity, sequence or evidence.',
      ),
      'collections/fieldnotes',
      [
        [
          'next-ai-draw-io',
          t(
            '把流程描述或文档直接变成可编辑的流程图与架构图。',
            'Turn a process description or document into an editable diagram.',
          ),
          ['text.generate'],
        ],
        [
          'presenton',
          t('把思路或资料整理成可逐页编辑的 PPT 演示文稿。', 'Turn notes or a brief into editable slides.'),
          ['text.generate'],
        ],
        [
          'data-formulator',
          t(
            '有结构化表格数据时，选字段、画图并核对计算。',
            'Choose fields, chart your table and check calculations.',
          ),
          ['text.generate'],
        ],
      ],
    ],
    [
      'captions',
      t('为视频做字幕', 'Caption a video'),
      t(
        '选一段十秒的对白，试着把第一句的起点移到说话人开口的那一帧。',
        'Take ten seconds of dialogue. Align the first caption with the first spoken frame.',
      ),
      'capabilities#audio.transcribe',
      [
        [
          'openmontage',
          t(
            '从旁白、实拍片段和分镜出发，自动按语音时长校准字幕并合成短片。',
            'Start with voice tracks and shots, then align captions to speech length.',
          ),
          ['audio.transcribe'],
        ],
        [
          'moneyprinterturbo',
          t(
            '还没有成片时，可以从脚本、配音与字幕一站式合成短片。',
            'Start from a script when you need narration, visuals and captions together.',
          ),
          ['text.generate'],
        ],
        [
          'opencut',
          t('在轻量时间线上剪辑片段并校对字幕。', 'Trim clips and edit captions on a timeline.'),
          ['audio.transcribe'],
        ],
      ],
    ],
    [
      'prototype',
      t('把一个想法做成网页', 'Prototype a web page'),
      t(
        '从一个可检查的动作开始。试试在手机上能不能顺利完成。',
        'Pick one action you can test. Check how it works on a narrow screen.',
      ),
      'developers',
      [
        [
          'bolt-diy',
          t(
            '描述一个动作，审阅生成的修改，再看预览。',
            'Describe the interaction, inspect edits and preview the result.',
          ),
          ['text.generate'],
        ],
        [
          'screenshot-to-code',
          t(
            '已有界面参考时，从图像进入桌面和手机预览。',
            'Start with a visual reference and inspect both desktop and phone layouts.',
          ),
          ['text.generate'],
        ],
        [
          'prompt-optimizer',
          t(
            '比较不同的提示词，把想要的行为表达得更准确。',
            'Compare prompts to describe the intended behavior more precisely.',
          ),
          ['text.generate'],
        ],
      ],
    ],
    [
      'stories',
      t('写一篇有分支的故事', 'Write a branching story'),
      t(
        '让两条路抵达同一个地方，但各自带回不同的消息。',
        'Let two paths lead to the same place carrying different news.',
      ),
      'works/bookshop',
      [
        [
          'storybook',
          t(
            '读现有分支不需要模型。想把文字改编为故事，在创作间选择文字模型。',
            'Read existing branches without a model. Choose a text model for adaptation in the studio.',
          ),
          ['text.generate'],
        ],
        [
          'realm-world-studio',
          t('先写共同的地理、规则和人物设定。', 'Develop the geography, rules and cast first.'),
          ['text.generate'],
        ],
        [
          'storyforge',
          t(
            '按章节推进长篇故事，把正文里的人物名字直接连回角色档案。',
            'Draft longer stories chapter by chapter while keeping character names linked to their profiles.',
          ),
          ['text.generate'],
        ],
      ],
    ],
    [
      'character',
      t('做一个自己的角色', 'Create a character'),
      t(
        '先听第一句问候。把名字遮住，还能听出是谁说的吗？',
        'Read the greeting without the name. Can you still tell who’s speaking?',
      ),
      'characters/wen-xi',
      [
        [
          'realm-persona-studio',
          t(
            '起草人物设定，逐句推敲语气，选一段声音。',
            'Write a profile, refine a greeting and audition a voice.',
          ),
          ['text.generate', 'audio.synthesize'],
        ],
        [
          'realm-world-studio',
          t(
            '如果想先确定这个人住在哪里，从世界和人物关系写起。',
            'Start here for the setting and relationships that shape a character.',
          ),
          ['text.generate'],
        ],
        [
          'voicestudio',
          t(
            '想先给角色打磨声线和台词朗读？在声音工坊调试音色与对白样本。',
            'Want to shape the character’s voice first? Audition voices and dialogue lines in VoiceStudio.',
          ),
          ['audio.synthesize', 'voice.create'],
        ],
      ],
    ],
    [
      'world',
      t('给一个世界定规则', 'Set the rules of a world'),
      t(
        '假如寄出去的信十年后才送达，谁会来这里写信？',
        'Who would come here to write a letter that arrives in ten years?',
      ),
      'worlds/whalebone-post',
      [
        [
          'realm-world-studio',
          t('整理世界的地点、规则和居民。', 'Organize places, rules and residents.'),
          ['text.generate'],
        ],
        [
          'realm-persona-studio',
          t('从一位居民的开场白检查规则是否具体。', 'Test the premise in one resident’s opening line.'),
          ['text.generate'],
        ],
        [
          'storybook',
          t('把规则变成一个读者必须做的选择。', 'Use a branch to put the rule to the test.'),
          ['text.generate'],
        ],
      ],
    ],
  ]
  return items.map(([id, name, desc, subject, rows]) => {
    const options = rows.map(([slug, reason, requires]) => {
      const app = all['apps/' + slug]
      if (!app || requires.some((k) => !app.capabilities.includes(k)))
        throw Error('Check task: ' + id + ' ' + slug)
      return { app, reason, requires }
    })
    return {
      path: 'tasks/' + id,
      id,
      name,
      title: name,
      desc,
      subject,
      options,
      cover: options[0].app.art,
    }
  })
}
export function taskPage(task) {
  const { name, id, options, subject } = task
  return {
    ...task,
    body: `<div class="wrap block task-page">${back('apps')}${lead(t('按场景选择', 'Choose by task'), name, task.desc)}
 <div class="route-choices">${join(
   options,
   (
     { app: a, reason, requires },
     i,
   ) => `<article data-recommend="${a.id}" ${a.guest ? 'data-require-guest' : ''} hidden><a href="${url(a.path)}">${img(thumb(a.art, 680), a.name)}</a>
 <div><span class="eyebrow">${i === 0 ? t('优先推荐', 'Recommended first') : t('另一种方式', 'Another approach')}</span><h2>${a.name}</h2><p>${reason}</p>
 <small>${t('主要用到', 'Uses')} · ${requires.map((k) => caps[k].name).join(' · ')}</small>
 <div class="actions">${pill(a.path, t('查看应用', 'View app'))}</div></div></article>`,
 )}</div>
 <div class="actions"><a class="pill" hidden data-task-compare="${id}">${t('检查我的设备和模型', 'Check device & models')}</a>${actionLinks(line(subject, t('看一个相关实例', 'See an example')))}</div>
 <p class="note">${t('按这件事的具体步骤选出。正式使用前请核对每款应用与模型的条件。', 'Selected for specific steps in this task. Check app and model requirements before working with your files.')}</p></div>`,
  }
}
const taskIcons = (options) =>
  `<div aria-hidden="true">${join(
    options,
    ({ app }) => `<img data-recommend="${app.id}" ${app.guest ? 'data-require-guest' : ''} hidden
      src="${esc(thumb(app.icon))}" alt="" title="${esc(app.name)}" loading="lazy" decoding="async">`,
  )}</div>`
export const taskList = ({ showApps = false, limit } = {}) =>
  `<div class="task-list">${join(
    activities().slice(0, limit),
    (task) => `<a href="${url(task.path)}"><span>${esc(task.name)}</span><small${showApps ? ' class="sr"' : ''}>${t('查看指南', 'Read guide')}</small>${showApps ? taskIcons(task.options) : I('right')}</a>`,
  )}</div>`
const paired = () => [
  [
    'apps/open-notebook',
    'collections/fieldnotes',
    t('给海鸥做一张报表', 'A spreadsheet for seagulls'),
    t('编辑选读', 'Editorial link'),
    t(
      '拿画面中的 18 和 11 试算一次，比较两岸的观察频率。',
      'Try a calculation with the two counts from the gallery.',
    ),
    'characters/wen-xi',
  ],
  [
    'apps/odd-bureau',
    'collections/after-hours',
    t('打烊之后', 'After closing time'),
    t('编辑选读', 'Editorial link'),
    t('如果物件可以作证，它还记得哪些细节？', 'What can an object recall?'),
    'apps/odd-bureau',
  ],
  [
    'apps/storybook',
    'works/bookshop',
    t('书店的最后一盏灯', 'The Bookshop’s Last Light'),
    t('同一题材 · 网站原创', 'Related · Nimi Web original'),
    t(
      '读读本站独立编写的两个分支。作品未使用 Storybook 制作。',
      'A short story built for this site, independently of Storybook.',
    ),
    '/art/bookshop.webp',
  ],
  [
    'apps/realm-world-studio',
    'worlds/whalebone-post',
    t('雾峡灯塔与鲸骨邮局', 'Whalebone Post'),
    t('应用画面中出现', 'In the app gallery'),
    t(
      '对照第二幅应用画面，读邮局的规则，认识闻溪与诺拉。',
      'Compare the second gallery image with the setting and its residents.',
    ),
    'worlds/whalebone-post',
  ],
  [
    'apps/realm-persona-studio',
    'characters/wen-xi',
    t('闻溪', 'Wen Xi'),
    t('写作练习', 'Writing exercise'),
    t(
      '看她的动作怎样透露性格。回到角色工坊，试着为另一个人写一句问候。',
      'Notice how an action reveals a character. Invent a greeting for someone new.',
    ),
    'characters/wen-xi',
  ],
  [
    'apps/data-formulator',
    'characters/wen-xi',
    t('给海鸥画一条线', 'Plotting gulls'),
    t('编辑联想', 'Editorial link'),
    t('一位忍不住记录海鸥起飞时间的旅客。', 'Meet a visitor who charts seagull takeoffs.'),
    'characters/wen-xi',
  ],
]
export function connections(a) {
  const matches = paired().filter(([path, target]) => path === a.path || target === a.path)
  const tasks = activities().filter((task) => task.options.some((o) => o.app.id === a.id))
  if (!matches.length && !tasks.length) return ''
  return `<section class="wrap crosslinks"><h2>${t('从这里接着走', 'Follow a connection')}</h2><div>
 ${join(matches, ([path, target, name, reason, text, image]) => {
   if (target === a.path) {
     name = all[path].name
     target = path
     image = path
   }
   return `<a class="cross" ${target.startsWith('apps/') ? `data-recommend="${target.slice(5)}" hidden` : ''} href="${url(target)}">${img(all[image] ? thumb(all[image].art, all[image].worldId ? 400 : 680) : image)}<div><small>${reason}</small><h3>${name}</h3><p>${text}</p></div>${I('right')}</a>`
 })}
 ${join(tasks, (task) => `<a class="cross task" href="${url(task.path)}"><div><small>${t('按任务选择', 'Task guide')}</small><h3>${task.name}</h3></div>${I('right')}</a>`)}
 </div></section>`
}
