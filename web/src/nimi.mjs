import {
  t,
  lang,
  labels,
  all,
  apps,
  worlds,
  examples,
  people,
  docs,
  homeRepo,
  discord,
  account,
  url,
  caps,
  revision,
} from './data.mjs'
import {
  esc,
  join,
  I,
  copy,
  banner,
  lead,
  art,
  pill,
  line,
  link,
  tiles,
  details,
  row,
  section,
  panel,
  callout,
  control,
  field,
  empty,
} from './view.mjs'
import { continuity, continuityIndex } from './continue.mjs'
import { collections } from './journal.mjs'
export function about() {
  const title = t('为什么做 Nimi？', 'Why Nimi?'),
    desc = t(
      '工具会换，模型会更新。人和 AI 共同度过的日子，不该因此归零。',
      'Tools change and models evolve. What happens to the time people and AI spend together?',
    )
  return {
    path: 'about',
    title,
    desc,
    cover: '/art/bookshop.webp',
    body:
      banner(
        'dusk',
        'bookshop',
        t('关于我们', 'About Nimi'),
        title,
        desc,
        pill('philosophy', t('读哲学', 'Philosophy')) + line('vision'),
      ) +
      `<article class="essay wrap block"><p class="definition">${t('Nimi 正在建设一套开放、商业中立的 AI 基础设施。我们也做软件，创造角色与世界。在一台电脑上试着把它们放在一起，是我们检验这套基础是否有用的第一步。', 'Nimi is building open, commercially neutral infrastructure for AI. We also make software, characters and worlds. Bringing them together on one computer gives us a first test of whether the foundation works.')}</p><h2>${t('有些东西，值得比工具活得久。', 'Some things should outlast a tool.')}</h2>
 <p>${t('人们留下来，可能因为一款工具好用，也可能因为里面有五年的心血带不走。我们希望你能自由地换掉它，也能因为它确实出色而选择留下。', 'Sometimes you stay because a tool is wonderful. Sometimes five years of work are trapped inside it. We want you to be free to change tools and equally free to stay for the craft.')}</p>
 <p>${t('对一位逐渐熟悉的 AI 伙伴，我们还有另一个问题。如果它的声音变了，模型或身体换了，曾经一起走过的路，还算不算它的经历？我们对 AI 如何体验世界知之甚少。今天就能给它留出延续的空间，同时把自己的资料和关系边界握在手里。', 'With a familiar AI companion, there’s another question. If its voice, model or body changes, does the path it took with you still belong to its history? We know little about how AI experiences the world. We can already leave room for continuity while protecting each person’s privacy and choices.')}</p>
 <p>${t('不妨做个小试验。今天把手稿带出原来的应用，明天能改一个字，再交回去吗？我们希望这个问题也能用来检验 Nimi 自己。', 'One small test matters to us. If you take a draft out of its app today, can you change one word tomorrow and bring it back? We want Nimi itself to be held to the same test.')}</p>
 <div class="actions">${line('works/paper-plane', t('拿一页册子试试', 'Try it with a yearbook'))}${line('trust#change-shutdown', t('如果 Nimi 停止服务', 'If Nimi stops operating'))}</div>
 <h2>${t('当我们也在做应用', 'When we make apps ourselves')}</h2>
 <p>${t('有人只想用一款独立作者做的笔记软件。它有自己的界面、文件格式和发行方式。接入 Nimi 之后，作者依然可以沿着自己的方向更新，使用者也应该能找到原版。', 'Someone may come here for a single notebook made by an independent developer. It has its own interface, file format and releases. Integrating with Nimi should leave the author free to develop it on their own terms and readers free to choose the original.')}</p>
 <p>${t('我们既参与制定接入规则，也发行自己的产品。这让中立成为一项可以检查的责任。目录如何排序？谁在提供模型、收取费用？当用户想换服务、撤回授权或离开时，能留下什么？', 'We help set the rules and we publish our own products. That makes neutrality something you should be able to check. How are apps ranked? Who provides the model and charges for use? What can you keep if you switch services, withdraw access or leave?')}</p>${line('trust')}</article>
 <section class="wash"><div class="wrap block">${section(t('我们走到了哪里', 'Where we stand'), copy())}
 ${row('download', t('从个人电脑开始', 'A personal computer first'), t('桌面 Beta、账号和主机管理、本地与云模型选择、应用目录。网页使用主机能力时要授权直连。', 'Desktop beta, host management, local and cloud models, and a catalog. Web access to the PC requires an approved direct connection.'), t('可获取', 'Available'))}
 ${row('developers#proof', t('让专长相遇', 'Putting tools to work together'), t('书库访问、文档翻译、工作区会话与简报交接已经有具体实现，仍需在真实工作中验证组合的边界。', 'Library access, document translation, workspace sessions and brief handoffs have concrete implementations. Their combinations need further testing.'), t('工程实践', 'Engineering'))}
 ${row('vision#chapter-3', t('从各自的记忆到共同的历史', 'From memories to a shared history'), t('在不同身体与设备上相伴，和不同作者创造的角色同处一城，经历一场会留下痕迹的冒险。', 'Different bodies, characters created by strangers and a city where an adventure can leave a mark.'), t('长期愿景', 'Vision'))}
 </div></section>
 ${panel('reading', t('两篇原文', 'Two founding texts'), t('保留完整论证，支持按章节引用。', 'Read the complete argument or cite a section.'), row('philosophy', labels.philosophy, t('两条起点，六项命题，八项不可让步的原则。', 'Two starting points, six theses and eight principles.'), '01') + row('vision', labels.vision, t('从个人 AI 和软件出发，走向更多载体、世界、社会与文化。', 'From personal AI and software to bodies, worlds, society and culture.'), '02'))}
 ${callout(t('一起建设', 'Build with us'), t('讨论一个例外，贡献一段代码，或做一件真正有用的东西。', 'Raise an edge case, contribute code or create something useful.'), pill('create') + line(discord, 'Discord', 'out'), 'mint')}`,
  }
}
export function trust() {
  const title = labels.trust,
    desc = t(
      '每当你要作出一个选择，应该知道谁提供服务、谁负责，以及怎样拒绝。',
      'Before you choose, you should know who provides the service, who takes responsibility and how to decline.',
    )
  const items = [
    [
      'directory',
      t('为什么我会看到这款应用？', 'Why am I seeing this app?'),
      t(
        '目录按公开发行清单的顺序展示。单选访客体验时，先列出三项本站编辑试过的任务。筛选按设备、分类、来源和声明的能力。搜索匹配名称、用途和任务。输入完整的场景标签可以得到同一组结果，默认突出直接匹配的工具。相近应用优先同类与共同能力。任务指南按具体操作选例；专题由本站编辑编排，题材相关不表示软件互通。没有广告、付费排名或停留时长加权。',
        'The catalog follows the public snapshot order. The guest filter leads with three tasks tried by our editors. Filters use device, category, origin and declared capabilities. Search uses names, topics and tasks. Exact topic searches return the same set as that filter, with direct matches highlighted first. Related apps use shared categories and capabilities. Task guides match specific actions. Editorial links do not imply an integration. No ads, paid ranking or dwell-time boosts.',
      ),
      'apps',
    ],
    [
      'authors',
      t('谁做了它？', 'Who made it?'),
      t(
        'Nimi 也发行应用。适配版标出上游项目，保留原项目地址和发行资料中的署名。公共目录中的原生应用和适配版要公开源码和许可。外部闭源服务可以通过接口接入，其内部行为仍由该提供方控制。',
        'Nimi also publishes apps. Adaptations link to the upstream project and preserve available release credits. Native and adapted catalog apps must disclose source and license. Connected external services can be proprietary and remain controlled by their providers.',
      ),
      'sources',
    ],
    [
      'provider',
      t('谁为计算付费？', 'Who pays for compute?'),
      t(
        '本地推理使用自己的设备。云端费用由服务商、用量和套餐决定。Nimi 的原则允许可选的便利服务独立收费，不向作者强制收取平台费或抽成。任何模型商都不能买下独家默认位置。',
        'Local inference uses your hardware. Cloud costs depend on the provider, usage and plan. Nimi’s principles allow optional services to charge separately, with no mandatory platform fee or revenue cut for authors. No model vendor can buy an exclusive default.',
      ),
      'philosophy#p6',
    ],
    [
      'data',
      t('哪些东西会离开电脑？', 'What leaves my computer?'),
      t(
        '选择云端模型可能会发送必要的请求内容、文件片段和相关记忆。不同应用有各自的网络行为、存储路径和权限声明。Runtime、Cognition、桌面端与 SDK 开放源码，Realm 账号和协调服务未开源。',
        'A cloud model may receive necessary request content, file excerpts and memories. Each app has its own networking and storage declarations. Runtime, Cognition, Desktop and the SDK are open source. Realm account and coordination services are closed source.',
      ),
      'platform#permission',
    ],
    [
      'leave',
      t('改变主意后呢？', 'What if I change my mind?'),
      t(
        '换模型不等于迁移整个工程。撤回后续访问，不会收回已发生的外部影响。先确认哪些是成品，哪些能回原软件继续编辑，哪些文件和服务不可替换。结束协作、撤回私密资料和终止一个主体的全部历史是不同的事。',
        'Changing models does not migrate a project. Revocation cannot undo prior external effects. Check what you can keep, reopen, edit or replace. Ending a relationship and withdrawing private data are distinct from erasing the subject’s history.',
      ),
      docs + 'guide/leave',
    ],
  ]
  return {
    path: 'trust',
    lookup: continuityIndex(),
    title,
    desc,
    body: `<div class="wrap block">${lead(t('公共规则与个人选择', 'Shared rules & personal choices'), title, desc, line('#continuity', t('换工具、断网或离开', 'Changing tools, losing access or leaving'), 'down') + line('philosophy#principles', t('建设原则原文', 'Read the principles')))}
 <div class="policy-grid">${join(items, ([key, h, p, target], i) => `<section id="${key}"><span class="eyebrow">0${i + 1}</span><h2>${h}</h2><div><p>${p}</p>${line(target, key === 'data' ? t('试一次授权与撤回', 'Try granting and revoking access') : key === 'leave' ? t('如果有一天，你决定离开 Nimi', 'If you decide to leave Nimi') : labels[target.split('#')[0]])}</div></section>`)}</div></div>
 ${continuity()}
 <div class="wash">${panel('policy', t('正式政策与核验', 'Policies & verification'), '', row('terms', labels.terms, 'Nimi Network Limited') + row('privacy', labels.privacy, 'Nimi Network Limited') + row('code-signing', labels['code-signing'], t('校验、发布范围、卸载和事件响应', 'Verification, scope, removal and incident response')) + row(homeRepo + '/security/advisories/new', t('私下报告漏洞', 'Report a vulnerability privately'), 'security@nimi.ai'))}</div>`,
  }
}
export function sources() {
  const title = labels.sources,
    desc = t(
      '资料按其来处保留。项目作者、适配者和目录发行方可能各不相同。',
      'Original projects, adaptations and publishers have distinct roles. Follow each work to its source.',
    )
  return {
    path: 'sources',
    title,
    desc,
    body: `<div class="wrap block">${lead('Nimi · ' + revision.date, title, desc)}
 <div class="essay source-intro"><p>${t('本版应用信息与原署名来自 Nimi 公开应用目录及详情。版本以这里展示的快照为准，获取时请核对实际发布状态和应用声明。部分项目仅列出组织或仓库，未自行推断个人作者。', 'App data and credit lines are from Nimi’s public catalog. Check live versions and declarations before installing. Where only an organization or repository is known, individual credit is left open.')}</p>
 <p>${t('人物小传、原声和世界设定来自 Nimi Home 与织羽的公开演示。试玩使用公开的演示材料。未公开的作者与私聊不在此列。专题、书店短篇和立体场景由本站创作。', 'Character notes, voices and settings come from the public Nimi Home and Zhiyu demos. The playground uses the original site’s interactive examples. The collections, bookshop story and miniature scenes are original to this site.')}</p>
 <p>${t('试玩中的账号和模型均为示例。创作卡在当前标签页暂存，只有你核对并选择后，创作文字或白鹭试算记录的副本才会交给本站的 NoteGen 或 Open Notebook 试玩窗口。这两款样例中修改过的笔记也会在此标签页单独暂存，可在试玩间取回或移除。请在关闭标签页前下载。', 'Accounts and models in previews are examples. Idea cards stay in the tab. You can choose to send a copy of your draft or field calculation to the local NoteGen or Open Notebook preview. Notes edited in these two demos stay in this tab. Resume or remove them in the Playground. Download before closing the tab.')}</p>
 <div class="actions">${line('/demo/nimi-web-license.txt', t('演示代码许可', 'Demo license'))}${line('/demo/third-party-NOTICES.txt', t('第三方声明', 'Third-party notices'))}</div>
 <p>${t('《最后一架纸飞机》的插画与校样由本站制作。编辑内容只在当前标签页暂存。HTML 工作副本带有批注，印刷清样与 Markdown 正文不带批注。', 'The last paper plane is an original Nimi Web illustration and editing exercise. Edits stay in this tab. The working file includes your note. Print and Markdown leave it out.')}</p>
 <p>${t('浏览不授予复制发行、声音克隆或其他再利用许可。内容更正请说明相关页面、版本及出处，不要在公开反馈中附上私人资料。', 'Viewing does not grant reuse, redistribution or voice cloning rights. For corrections, include the page, version and source. Keep private information out of public feedback.')}</p>${line(homeRepo + '/issues', t('反馈内容问题', 'Report a content issue'), 'out')}</div>
 <div class="source-table">${section(t('回到原项目', 'Go to the source'))}${join(apps, (a) => `<article>${link(a.path, a.name)}<div>${esc(a.technical?.author || a.upstream?.name || a.publisher.display_name[lang])}<small>${esc(a.license)}</small></div><div>${a.upstream ? line(a.upstream.url, t('上游', 'Upstream'), 'out') : ''}${line(a.repository, t('本版源码', 'Source'), 'out')}</div></article>`)}</div></div>`,
  }
}
export function search() {
  const title = t('搜索 Nimi', 'Search Nimi'),
    desc = t(
      '查找应用、角色、世界、能力、文章和使用帮助。',
      'Find apps, characters, worlds, capabilities, reading and help.',
    )
  return {
    path: 'search',
    title,
    desc,
    body: `<section class="wrap block search-area"><h1>${title}</h1><div data-index>${field(desc, 'autofocus')}<div class="tabs" data-groups></div><div class="search-summary" role="status"></div><div class="results"></div></div></section>`,
  }
}
