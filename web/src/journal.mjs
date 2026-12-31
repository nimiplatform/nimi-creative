import { folioPath } from './writing.mjs'
import { homeShowcase } from './first-task.mjs'
import { homeFacade, lab } from './experiences.mjs'
import { routesPanel } from './access.mjs'
import { fieldnotes } from './fieldnotes.mjs'
import { taskList } from './activities.mjs'
import {
  read,
  lang,
  t,
  url,
  labels,
  all,
  apps,
} from './data.mjs'
import {
  I,
  img,
  pill,
  line,
  actionLinks,
  link,
  join,
  art,
  section,
  lead,
  tiles,
  back,
  field,
  callout,
  row,
} from './view.mjs'
export function collections() {
  return [
    {
      path: 'collections/fieldnotes',
      name: t('给海鸥做一张报表', 'A spreadsheet for seagulls'),
      line: t(
        '用一张白鹭观测图试算两岸的差别，再去雾峡认识一位做报表的旅客。',
        'Compare egret counts in a field notebook, then meet a visitor with a spreadsheet habit.',
      ),
      picks: [
        [
          'apps/open-notebook',
          t(
            '西岸有十八只白鹭，东岸十一只。研究笔记里，这两个数要能点回原图。',
            'Eighteen egrets on one bank, eleven on the other. A good notebook lets you go back to the figure and check.',
          ),
        ],
        [
          'characters/wen-xi',
          t(
            '还有人给海鸥画起飞时间的折线图。她原本来这里，是打算彻底闲下来的。',
            'Someone else has been plotting gulls’ takeoff times. She came here to get away from spreadsheets.',
          ),
        ],
        [
          'worlds/whalebone-post',
          t(
            '去看看她住的地方。这里有一间允许你把一封信搁上十年的邮局。',
            'Visit her corner of the coast. The local post office will let a letter wait for ten years.',
          ),
        ],
        [
          'apps/data-formulator',
          t(
            '自己的观察也可以从一张表开始。换两个字段，比较图表讲出的不同故事。',
            'Try it with a table of your own. Change two fields and see how the story shifts.',
          ),
        ],
      ],
    },
    {
      path: 'collections/lanterns',
      name: t('一盏鲤鱼灯的来处', 'Following the carp lanterns'),
      line: t(
        '一座水上夜市，一位摊主，再到写故事的工作台。',
        'From a floating market to a vendor’s stall, then back to the writing desk.',
      ),
      picks: [
        [
          'worlds/carp-lanterns',
          t(
            '先读夜市的规矩。在这里，买一份夜宵也得留意身边是哪路神仙。',
            'Read the rules of the night market. Even a midnight snack might bring a god to your table.',
          ),
        ],
        [
          'characters/ye-xiaoman',
          t('听一听夜市里那个凡人姑娘。', 'Listen for the one mortal vendor at the market.'),
        ],
        [
          'apps/realm-world-studio',
          t(
            '如果你来写，最后一盏灯熄灭的时候会发生什么？',
            'If this were your world, what would happen when the last lantern went out?',
          ),
        ],
      ],
    },
    {
      path: 'collections/after-hours',
      name: t('打烊之后', 'After closing time'),
      line: t(
        '把一个普通的夜晚，留给明天才会遇见的人。',
        'Leave something from an ordinary night for someone you haven’t met yet.',
      ),
      picks: [
        [
          'apps/odd-bureau',
          t(
            '人走了，杯子还在。试着从它的角度叙述刚才发生的事。',
            'The people have gone. The cup is still here. What did it see?',
          ),
        ],
        [
          'apps/storybook',
          t(
            '《雨天营业的信件店》是 Storybook 的内置故事之一。回到一个分岔口，选另一条路。',
            'Visit the letter shop in one of Storybook’s built-in stories. Return to a fork and take the other path.',
          ),
        ],
        [
          'characters/heguan',
          t('一块砖画也能把傍晚的颜色存起来。', 'A painted tile can hold the colors of an evening.'),
        ],
        [
          'apps/realm-persona-studio',
          t(
            '打烊时最后一个走的总是谁？给这个人写下第一句台词。',
            'Who is always the last to leave? Write their first line.',
          ),
        ],
      ],
    },
  ].map((c, i) => ({ ...c, art: all[c.picks[[2, 0, 1][i]][0]].art, kind: labels.collections }))
}
export function collection(c) {
  return {
    path: c.path,
    title: c.name,
    desc: c.line,
    cover: c.art,
    body: `<div class="trail"><div class="wrap block">${back('discover')}${lead(t('编辑选读', 'An editorial walk'), c.name, c.line)}
 <div class="stops">${join(c.picks, ([key, para], i) => {
   const a = all[key]
   if (c.path === 'collections/fieldnotes' && i === 0) return fieldnotes()
   return `<article ${a.app_id ? `class="app-stop" data-recommend="${a.slug}" hidden` : ''}><a href="${url(key)}">${img(a.art, a.name)}</a><div><span class="eyebrow">0${i + 1} / ${a.kind}</span><h2>${a.name}</h2><p>${para}</p>${line(key, t('去看看', 'Take a look'))}</div></article>`
 })}</div><div class="note">${t('这是一组题材相近的选读。具体的软件连接与授权请查对应的应用页。', 'These connections are editorial. Check each app’s page for supported integrations and permissions.')}</div></div></div>
 ${callout(t('留下自己的观察', 'Make your own field note'), t('从一个细节开始写。', 'Start with a single detail.'), pill('create'))}`,
  }
}
export function discover() {
  const title = t('专题、短篇与漫游', 'Stories, walks & reading'),
    desc = t(
      '沿着专题认识角色与世界，读一则互动短篇，或翻开关于工具与延续的长文。',
      'Follow editorial walks across worlds and characters, read interactive fiction, or settle in for a long essay.',
    )
  return {
    path: 'discover',
    title: labels.discover,
    desc,
    body: `<section class="wrap block discover-intro">
 <div><span class="eyebrow">${t('专题与阅读', 'Stories & reading')}</span><h1>${title}</h1><p class="deck">${desc}</p>
 <div class="tags">${join(['worlds', 'characters', 'create', 'apps', 'philosophy'], (k) => link(k, labels[k], 'tag'))}</div></div>
 <div class="fan">${join(['characters/ye-xiaoman', 'characters/wen-xi', 'characters/leng-qi'], (k) => `<a href="${url(k)}">${img(all[k].art, all[k].name, '', true)}</a>`)}</div></section>
 <section class="wash"><div class="wrap block">${section(t('三条散步路线', 'Three walks to take'))}${tiles(collections())}</div></section>
 <div class="wrap block">${section(t('坐下来读一读', 'Settle in to read'))}
 ${row('create?prompt=keys#write', t('失物招领处，挂着你明天才会弄丢的钥匙。', 'The keys you lose tomorrow are already at the lost and found.'), t('接着写一两句，或翻一封新的灵感来信。', 'Write the next line or open another prompt.'), t('随手写', 'Write'))}
 ${row(folioPath + '#yearbook', t('最后一架纸飞机', 'The last paper plane'), t('改一页毕业纪念册，把它带到没有网络的地方接着写。', 'Edit a yearbook page and keep working on it offline.'), t('互动作品', 'Interactive'))}
 ${row('works/bookshop', t('读一则互动短篇', 'Read a short story'), t('《书店的最后一盏灯》 · Nimi 网站原创', 'The Bookshop’s Last Light · A Nimi Web original'), t('作品', 'Story'))}
 ${row('philosophy', t('想想为什么工具应当可换', 'Consider what should outlive a tool'), labels.philosophy, t('原文', 'Essay'))}
 </div>
 <div class="wrap block tasks" id="tasks">${section(t('按场景找应用', 'Find apps by task'), line('apps', t('进入应用商店', 'Open app catalog')))}
 ${taskList()}</div>`,
  }
}
export function home() {
  const name = t('Nimi · 让 AI 真正属于你', 'Nimi · Make AI truly yours')
  const desc = t(
    '装在你电脑上的个人 AI 中心。配一次本地或云端模型，就能一键安装并使用百款开源与原生 AI 应用，也能和你的 AI 伙伴日常聊天。',
    'A personal AI home on your computer. Set up a local or cloud model once, install any of 100 open-source and native AI apps in one click, and chat with your AI companions.',
  )
  const names = {
    lang,
    hi: t('和小电脑打招呼', 'Say hello'),
    color: t('换一种屏幕颜色', 'Change screen color'),
    heguan: t('认识禾罐', 'Meet Heguan'),
    post: t('鲸骨邮局', 'Whalebone Post'),
    book: t('雾港来信', 'Storybook'),
  }
  const scene = read('src/coast.html')
    .replace(/\{(lang|hi|color|heguan|post|book)\}/g, (_, k) => names[k])
    .replace(/<i class="spark (sp\d)" data-i="star"><\/i\s*>/g, (_, k) =>
      I('star').replace('<i ', '<i class="spark ' + k + '" '),
    )
  const intro = t('让 <b>AI</b> 真正<br>属于<span>你', 'Make AI<br>truly <span>yours')
  const pillars = [
    [
      t('一次配好，多款复用', 'Share one setup across compatible apps'),
      t('文本、图像、语音到音乐，跨应用共用模型', 'One model setup across text, image, speech and music'),
      t(
        '在电脑上装一个免费本地模型，或填一次自己的云端接口。之后装笔记、画图、会议转写或做音乐的软件，直接复用同一套能力，不用到处重复下载和填密钥。',
        'Download a local model or connect your cloud service once in Nimi Home. Notes, diagrams, meeting transcripts and music apps reuse it without repeated keys or setup.',
      ),
      [
        ['platform#switch', t('看看本地与云端怎样切换', 'Compare local & cloud routing')],
        ['home#reuse', t('看看两款软件怎样共用模型', 'See how two apps share a model')],
      ],
    ],
    [
      t('默认本机，权限清晰', 'Local by default, clear permissions'),
      t('装在自己电脑，每项权限逐一批准', 'Runs on your computer, with revocable permissions'),
      t(
        '所有桌面应用通过 Nimi Home 一键安装并单独授权，用完随时可以撤回。出门在外，也可以安全连回自己的电脑继续刚才的工作。',
        'Install and approve each desktop app individually in Nimi Home, and revoke access anytime. Away from your desk, connect back to your computer over a direct link.',
      ),
      [['platform#permission', t('试试逐项批准与撤回权限', 'Try granting & revoking permissions')]],
    ],
    [
      t('记忆与伙伴留给自己', 'Your memories & companions stay yours'),
      t('既装干活的软件，也住着 AI 伙伴', 'One local home for tools and AI companions'),
      t(
        '同一台电脑上的本机模型与可控记忆，既装干活的软件，也住着长期陪伴你的 AI 伙伴。笔记、作品与伙伴记忆都留在自己手里，随时可查看、导出或更正。',
        'The same local models and controllable memory on your computer run your everyday tools and hold space for AI companions over time—inspect, export or edit what is kept anytime.',
      ),
      [['home#companion', t('了解伙伴与记忆', 'Companions & memory')]],
    ],
  ]
  return {
    path: '',
    title: name,
    desc,
    cls: 'front',
    body: `<section id="coast">
 ${scene}<div class="intro wrap"><h1>${intro}<svg viewBox="0 0 250 32" preserveAspectRatio="none" aria-hidden="true"><path d="M5 26Q99 2 231 9L152 22Q201 15 245 22"/></svg></span>${t('。', '.')}</h1>
 <p>${t('装在你电脑上的个人 AI 中心。<br>配一次模型，就能装百款开源与原生 AI 应用，<br>也能和属于你的 AI 伙伴日常聊天。', 'A personal AI home on your computer. Set up a model once, install any of 100 open-source and native AI apps, and chat with your own AI companions.')}</p>
 <div class="actions hero-actions">
   ${pill('download', t('下载 Nimi Home', 'Download Nimi Home'), '', 'to-desktop')}
   ${pill('#home-preview', t('体验桌面界面', 'Explore desktop'), '', 'to-web')}
   ${actionLinks(line('apps', t('浏览应用', 'Browse apps')))}
 </div>
 <small class="to-desktop">${t('免费开源 · 支持 macOS 与 Windows', 'Free & open source · macOS & Windows')}</small>
 <small class="to-web">${t('无需安装，演示使用示例数据', 'No installation needed · Sample data only')}</small></div>
 <div class="weather wide"><button class="shift" aria-label="${t('切换到夜晚', 'Nightfall')}" aria-pressed="false">${I('sun')}${I('moon')}</button></div></section>
 <script type="application/json" id="screen-map">${read('src/screen.json')}</script>
 ${homeFacade()}
 <div class="front-start">${homeShowcase(apps)}</div>
 ${lab({ home: true })}
 <section class="wrap block why-nimi" id="why-nimi">
 ${section(t('为什么通过 Nimi Home 来用这些软件？', 'Why run your apps through Nimi Home?'), line('download', t('下载 Nimi Home', 'Download Nimi Home')))}
 <div class="grid why-grid">${join(pillars, ([kicker, heading, body, links]) => `<article><span class="eyebrow">${kicker}</span><h3>${heading}</h3><p>${body}</p><div class="pillar-links">${join(links, ([target, label]) => line(target, label))}</div></article>`)}</div>
 </section>
 <section class="wash"><div class="wrap block" id="discover">${section(t('不止是工具：伙伴与世界', 'Beyond tools: companions & worlds'), line('worlds', t('浏览伙伴与世界', 'Explore worlds')))}
 ${tiles(
   ['characters/wen-xi', 'worlds/whalebone-post', 'characters/heguan'].map((key, i) => {
     const obj = all[key]
     return {
       ...obj,
       line: [
         t(
           '辞掉投行的工作来海边休息，没忍住，给海鸥做了张报表。',
           'She came to escape investment banking. She ended up making spreadsheets for seagulls.',
         ),
         t(
           '雾峡灯塔旁的一间邮局，允许你把一封信搁上十年再寄出。',
           'A coastal post office beside the lighthouse where a letter can wait ten years.',
         ),
         t(
           '在海岛小屋里慢慢画砖的陶偶伙伴，有自己的作息和声音。',
           'A glazed potter companion with their own daily rhythm and voice.',
         ),
       ][i],
     }
   }),
   'featured',
 )}
 <div class="actions">${line('home#companion', t('了解伙伴与记忆', 'Companions & memory'))}${line('discover', t('更多专题与阅读', 'Stories & reading'))}</div></div></section>
 <section class="dusk" id="future"><div class="stars"></div><div class="wrap split block"><div><span class="eyebrow">${t('Nimi 的愿景', 'Our vision')}</span>
 <h2>${t('十年后，<br>在那间书店见。', 'Meet me at the bookshop in ten years.')}</h2>
 <p>${t('想象你在一座虚构的城市开了间书店。一位陌生作者笔下的角色来做店员。你们一起办过一次展览。十年后，电脑、模型、看展的软件都换过了，店还在。你们各自记得那一天，记得的细节却不太一样。', 'Imagine opening a bookshop in a fictional city. Someone else’s character works behind the counter. Together you put on an exhibition. Ten years later the computers, models and software have changed. The shop is still there. You both remember that day, though you remember different things.')}</p>
 <p>${t('这样的世界还在远方。我们希望人的作品、创作者的心血、AI 伙伴自己的经历，都有机会延续。', 'There’s a long way to go. We want a world where your work, a creator’s craft and an AI companion’s experiences can all endure.')}</p>
 <div class="actions">${pill('download', t('下载 Nimi Home', 'Download Nimi Home'), 'download')}${actionLinks(
   line('works/bookshop', t('读一则书店短篇', 'Read the short story')),
   line('about', t('为什么做 Nimi', 'Why Nimi')),
 )}</div></div>${art('bookshop')}</div></section>
 ${routesPanel()}`,
  }
}
export function fiction() {
  const title = t('书店的最后一盏灯', 'The Bookshop’s Last Light')
  const desc = t(
    '十年后的一个雨夜，橱窗里还摆着一块没有署名的砖画。',
    'Ten years later, a tile in the bookshop window is still unsigned.',
  )
  const variants = [
    [
      t('问问店员', 'Ask the bookseller'),
      t(
        '「我记得那条鱼，」店员说，「每个来借伞的人都画过一笔。起初只有一条尾巴。最后一笔是我画的，你非说那是只海鸥。」',
        '“I remember that fish,” says the bookseller. “Everyone who borrowed an umbrella added a stroke. At first it was just a tail. I drew the last line. You insisted it was a seagull.”',
      ),
      t(
        '这十年，店员换过三次声音。说到「非」的时候，还是会停那么一下。',
        'The bookseller has had three voices in ten years. There’s still that tiny pause before “insisted.”',
      ),
    ],
    [
      t('把砖翻过来', 'Turn the tile over'),
      t(
        '砖背上是一排小小的缺口，深浅不一。你记起那晚展览结束，有人找不着笔，便拿口袋里的钥匙在背面刻下一道。',
        'On the back is a row of little notches, some much deeper than others. You remember the end of the exhibition. Someone couldn’t find a pen and used a house key instead.',
      ),
      t(
        '「我的那道最浅，」店员说，「当时我还借用着一只不太灵便的手。」',
        '“The shallow one is mine,” says the bookseller. “Back then I was borrowing a hand that didn’t quite fit.”',
      ),
    ],
  ]
  return {
    path: 'works/bookshop',
    title,
    desc,
    cover: '/art/bookshop.webp',
    cls: 'fiction',
    body: `<div class="dusk"><div class="wrap split block"><div>${back('discover')}${lead(t('Nimi 网站原创 · 互动短篇 · 虚构', 'Nimi Web original · Interactive fiction'), title, desc)}</div>${art('bookshop')}</div></div>
 <article class="wrap block story-text prose"><p>${t('你把湿伞靠在门外。门铃没响。店员从一本摊开的书后面抬起头，指了指天花板。', 'You leave your wet umbrella outside. The bell doesn’t ring. The bookseller looks up from an open book and points to the ceiling.')}</p>
 <p>${t('「它坏了。可我听见你把伞放在老地方。」', '“It’s broken. But I heard you put your umbrella in its usual place.”')}</p>
 <p>${t('柜台还是原来那张。你们曾经把它推到街上，在这里办了一场只有一件展品的展览。那块青色的砖，现在摆在橱窗里，压着一本借伞簿。', 'It’s the same counter you once pushed out into the street to hold an exhibition of a single object. The blue-green tile now weighs down a ledger of borrowed umbrellas in the window.')}</p>
 <p>${t('你认得那行小字。', 'You know the handwriting.')}</p>
 <blockquote>${t('雨停以后，请把名字留在这里。', 'When the rain stops, leave your name here.')}</blockquote>
 <div class="story-branches">${join(variants, ([a, b, c], i) => `<details name="branch" id="part-${i + 1}"><summary>${a}${I('plus')}</summary><p>${b}</p><p>${c}</p><p>${t('你们把砖挪回桌上，给明天来借伞的人腾出一点地方。门外，雨还在下。', 'Together you shift the tile back onto the table, leaving a little room for tomorrow’s borrowers. Outside it’s still raining.')}</p></details>`)}</div>
 <small>${t('取材于《Nimi 的愿景》中的书店设想。分支由本站编写，仅在本页展开。', 'Inspired by the bookshop in Nimi’s Vision. Both paths are written for this page.')}</small>
 <div class="actions">${pill('create?tab=story&from=works/bookshop#draft', t('写下第三种可能', 'Write a third path'), '')}${actionLinks(
    line('vision#chapter-3', labels.vision),
    `<a class="line" data-recommend="storybook" hidden href="${url('apps/storybook')}">${t('查看 Storybook', 'View Storybook')}${I('right')}</a>`,
  )}</div></article>`,
  }
}
