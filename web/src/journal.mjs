import { folioPath } from './folio.mjs'
import { guestShelf, webLaunch } from './first-task.mjs'
import { fieldnotes } from './fieldnotes.mjs'
import { taskList } from './activities.mjs'
import { launch } from './experiences.mjs'
import {
  read,
  baseline,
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
  link,
  copy,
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
    body: `<div class="trail"><div class="wrap block">${back('discover')}${lead(t('编辑选读', 'An editorial walk'), c.name, c.line, copy())}
 <div class="stops">${join(c.picks, ([key, para], i) => {
   const a = all[key]
   if (c.path === 'collections/fieldnotes' && i === 0) return fieldnotes()
   return `<article class="${a.app_id ? 'app-stop' : ''}"><a href="${url(key)}">${img(a.art, a.name)}</a><div><span class="eyebrow">0${i + 1} / ${a.kind}</span><h2>${a.name}</h2><p>${para}</p>${line(key, t('去看看', 'Take a look'))}</div></article>`
 })}</div><div class="note">${t('这是一组题材相近的选读。具体的软件连接与授权请查对应的应用页。', 'These connections are editorial. Check each app’s page for supported integrations and permissions.')}</div></div></div>
 ${callout(t('留下自己的观察', 'Make your own field note'), t('从一个细节开始写。', 'Start with a single detail.'), pill('create'))}`,
  }
}
export function discover() {
  const title = t('随处都是起点。', 'Start anywhere.'),
    desc = t(
      '找一款软件、遇见一个角色，或读一篇关于未来的长文。',
      'Find an app, meet a character or settle in for a long read.',
    )
  return {
    path: 'discover',
    title: labels.discover,
    desc,
    body: `<section class="wrap block discover-intro">
 <div><h1>${title}</h1><form action="${url('search')}" class="discover-search">${field(t('搜应用、角色、世界或能力', 'Search apps, people, worlds or capabilities'))}<button class="circle" aria-label="${labels.search}">${I('right')}</button></form>
 <div class="tags">${join(['apps', 'home', 'characters', 'worlds', 'capabilities'], (k) => link(k, k === 'home' ? 'Nimi Home' : labels[k], 'tag'))}</div></div>
 <div class="fan">${join(['characters/ye-xiaoman', 'characters/wen-xi', 'characters/leng-qi'], (k) => `<a href="${url(k)}">${img(all[k].art, all[k].name, '', true)}</a>`)}</div></section>
 <div class="wrap block tasks" id="tasks">${section(t('今天想做什么？', 'What are you working on?'), line('apps'))}
 ${taskList()}</div>
 <section class="wash"><div class="wrap block">${section(t('三条散步路线', 'Three walks to take'))}${tiles(collections())}</div></section>
 <div class="wrap block">${section(t('坐下来读一读', 'Settle in to read'))}
 ${row(folioPath, t('最后一架纸飞机', 'The last paper plane'), t('改一页毕业纪念册，把它带到没有网络的地方接着写。', 'Edit a yearbook page and keep working on it offline.'), t('互动作品', 'Interactive'))}
 ${row('works/bookshop', t('读一则互动短篇', 'Read a short story'), t('《书店的最后一盏灯》 · Nimi 网站原创', 'The Bookshop’s Last Light · A Nimi Web original'), t('作品', 'Story'))}
 ${row('philosophy', t('想想为什么工具应当可换', 'Consider what should outlive a tool'), labels.philosophy, t('原文', 'Essay'))}
 </div>`,
  }
}
export function home() {
  const name = t('Nimi · 让 AI 真正属于你', 'Nimi · Make AI truly yours')
  const desc = t(
    'Nimi 是运行在你电脑上的个人 AI 系统。在 Nimi Home 准备好模型，就可以在不同应用里使用它，也可以和你的 AI 伙伴相处。',
    'Nimi is a personal AI system for your computer. Set up models in Nimi Home, reuse them across apps, and stay with your AI companions.',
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
      t('01 · 共用模型', '01 · Shared models'),
      t('模型集中准备，按能力复用。', 'Set up models once. Reuse across compatible apps.'),
      t(
        '在 Nimi Home 配好本地模型或云服务后，需要同一能力的兼容应用（如 Open Notebook 与 NoteGen 共用文字模型）可在分别授权后直接选用，不必重复下载本地模型或到处填写密钥。',
        'Configure a local model or cloud service in Nimi Home. Compatible apps that need the same capability—such as Open Notebook and NoteGen sharing a text model—can use it after separate approval, without redownloading or retyping keys.',
      ),
      'home#reuse',
      t('比较两款应用如何共用模型', 'Check model reuse across two apps'),
    ],
    [
      t('02 · 本机与权限', '02 · Local host & grants'),
      t('本机运行，权限按项管理。', 'Local host, explicit per-app grants.'),
      t(
        '桌面应用通过 Nimi Home 安装并单独授权；使用本地模型时推理在主电脑完成（选云服务时请求会发往服务商）。网络可直连时，经批准的网页应用也可连接主电脑，权限随时可撤回。',
        'Install and approve desktop apps individually in Nimi Home. Local models run on your computer (cloud services receive requests you send). Over a direct network path, approved web apps can connect to your host PC, and grants stay revocable.',
      ),
      'platform#permission',
      t('了解授权与运行机制', 'How permissions work'),
    ],
    [
      t('03 · 伙伴与延续', '03 · Companions & continuity'),
      t('工具会换，记录与作品由你掌握。', 'Tools change. Keep control of your work.'),
      t(
        '在 Home 直接和 AI 伙伴相处，长期记忆可随时查阅、更正或忘掉（使用云模型时相关记忆可能发往服务商）。优先把文档与导出留在手里，换模型或换工具时不必从零开始。',
        'Chat with AI companions in Home with memories you can inspect, edit or remove (cloud models may receive relevant memories). Keep exportable files in your hands so changing models or tools does not lock you in.',
      ),
      'home#companion',
      t('了解伙伴与本机记忆', 'Companions & memory'),
    ],
  ]
  return {
    path: '',
    title: name,
    desc,
    cls: 'front',
    body: `<section id="coast">
 ${scene}<div class="intro wrap"><h1>${intro}<svg viewBox="0 0 250 32" preserveAspectRatio="none" aria-hidden="true"><path d="M5 26Q99 2 231 9L152 22Q201 15 245 22"/></svg></span>${t('。', '.')}</h1>
 <p>${t('Nimi 是运行在你电脑上的个人 AI 系统。<br>在 Nimi Home 准备好模型，就可以在不同应用里使用它，<br>也可以和你的 AI 伙伴相处。', 'Nimi is a personal AI system for your computer. Set up a model in Nimi Home, use it across independent apps, and stay with your AI companions.')}</p>
 <div class="actions">${pill('download', t('下载 Nimi Home', 'Download Nimi Home'), 'download', 'to-desktop')}${pill('#in-browser', t('先用网页应用', 'Try web apps'), 'down', 'to-web')}${launch('home', t('试玩 Nimi Home', 'Try Nimi Home'), 'pill outline')}</div>
 <small>${t('Home ' + baseline.home + ' Beta · Apple 芯片 Mac（macOS 26+）或 Windows x64', 'Home ' + baseline.home + ' beta · Apple silicon (macOS 26+) or Windows x64')}</small></div>
 <div class="weather wide"><button class="shift" aria-label="${t('切换到夜晚', 'Nightfall')}" aria-pressed="false">${I('sun')}${I('moon')}</button></div></section>
 <script type="application/json" id="screen-map">${read('src/screen.json')}</script>
 <div class="front-start">${guestShelf(apps)}</div>
 <section class="wrap block why-nimi" id="why-nimi">
 ${section(t('为什么使用 Nimi？', 'Why Nimi?'), line('home', t('了解 Nimi Home', 'Explore Nimi Home')))}
 <div class="grid why-grid">${join(pillars, ([kicker, heading, body, target, label]) => `<article><span class="eyebrow">${kicker}</span><h3>${heading}</h3><p>${body}</p>${line(target, label)}</article>`)}</div>
 </section>
 <section class="wash"><div class="wrap block" id="discover">${section(t('伙伴、世界与创造', 'Companions, worlds & craft'), line('worlds', t('浏览伙伴与世界', 'Explore worlds')))}
 ${tiles(
   ['apps/open-notebook', 'characters/wen-xi', 'apps/odd-bureau'].map((key, i) => {
     const obj = all[key]
     return {
       ...obj,
       art: i ? obj.art : obj.hero,
       line: [
         t(
           '西岸 18 只，东岸 11 只。看看 Open Notebook 怎样整理一张观测图。',
           '18 on one bank, 11 on the other. See how Open Notebook reads a field figure.',
         ),
         t(
           '辞掉投行的工作来海边休息，没忍住，给海鸥做了张报表。',
           'She came to escape investment banking. She ended up making spreadsheets for seagulls.',
         ),
         obj.line,
       ][i],
     }
   }),
   'featured',
 )}
 <div class="actions">${line('create', t('开始创作卡片', 'Start creating'))}${line('developers', t('开发者接入', 'For developers'))}${line('discover', t('更多专题与作品', 'More stories & works'))}</div></div></section>
 <section class="dusk" id="future"><div class="stars"></div><div class="wrap split block"><div><span class="eyebrow">${t('Nimi 的愿景', 'Our vision')}</span>
 <h2>${t('十年后，<br>在那间书店见。', 'Meet me at the bookshop in ten years.')}</h2>
 <p>${t('想象你在一座虚构的城市开了间书店。一位陌生作者笔下的角色来做店员。你们一起办过一次展览。十年后，电脑、模型、看展的软件都换过了，店还在。你们各自记得那一天，记得的细节却不太一样。', 'Imagine opening a bookshop in a fictional city. Someone else’s character works behind the counter. Together you put on an exhibition. Ten years later the computers, models and software have changed. The shop is still there. You both remember that day, though you remember different things.')}</p>
 <p>${t('这样的世界还在远方。我们希望人的作品、创作者的心血、AI 伙伴自己的经历，都有机会延续。', 'There’s a long way to go. We want a world where your work, a creator’s craft and an AI companion’s experiences can all endure.')}</p>
 <div class="actions">${pill('works/bookshop', t('读一则书店短篇', 'Read the short story'))}${line('about', t('为什么做 Nimi', 'Why Nimi'))}</div></div>${art('bookshop')}</div></section>`,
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
  const sb = all['apps/storybook']
  return {
    path: 'works/bookshop',
    title,
    desc,
    cover: '/art/bookshop.webp',
    cls: 'fiction',
    body: `<div class="dusk"><div class="wrap split block"><div>${back('discover')}${lead(t('Nimi 网站原创 · 互动短篇 · 虚构', 'Nimi Web original · Interactive fiction'), title, desc, copy())}</div>${art('bookshop')}</div></div>
 <article class="wrap block story-text prose"><p>${t('你把湿伞靠在门外。门铃没响。店员从一本摊开的书后面抬起头，指了指天花板。', 'You leave your wet umbrella outside. The bell doesn’t ring. The bookseller looks up from an open book and points to the ceiling.')}</p>
 <p>${t('「它坏了。可我听见你把伞放在老地方。」', '“It’s broken. But I heard you put your umbrella in its usual place.”')}</p>
 <p>${t('柜台还是原来那张。你们曾经把它推到街上，在这里办了一场只有一件展品的展览。那块青色的砖，现在摆在橱窗里，压着一本借伞簿。', 'It’s the same counter you once pushed out into the street to hold an exhibition of a single object. The blue-green tile now weighs down a ledger of borrowed umbrellas in the window.')}</p>
 <p>${t('你认得那行小字。', 'You know the handwriting.')}</p>
 <blockquote>${t('雨停以后，请把名字留在这里。', 'When the rain stops, leave your name here.')}</blockquote>
 <div class="story-branches">${join(variants, ([a, b, c], i) => `<details name="branch" id="part-${i + 1}"><summary>${a}${I('plus')}</summary><p>${b}</p><p>${c}</p><p>${t('你们把砖挪回桌上，给明天来借伞的人腾出一点地方。门外，雨还在下。', 'Together you shift the tile back onto the table, leaving a little room for tomorrow’s borrowers. Outside it’s still raining.')}</p></details>`)}</div>
 <small>${t('取材于《Nimi 的愿景》中的书店设想。分支由本站编写，仅在本页展开。', 'Inspired by the bookshop in Nimi’s Vision. Both paths are written for this page.')}</small>
 <div class="actions">${pill('create?tab=story&from=works/bookshop#draft', t('写下第三种可能', 'Write a third path'))}${sb?.canOpenWeb ? webLaunch(sb, false) : ''}</div>
 <div class="actions">${line('vision#chapter-3', labels.vision)}${line('apps/storybook', t('在 Storybook 写分支故事', 'Write branching stories in Storybook'))}</div></article>`,
  }
}
