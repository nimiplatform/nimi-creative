import fs from 'node:fs'
import { lang, t, all, read, docs, apps } from './data.mjs'
import { I, join, img, art, copy, pill, line, esc, thumb, link } from './view.mjs'
import { launch } from './experiences.mjs'

function resolveExhibitModule(id) {
  const files = fs
    .readdirSync('engine/dist/exhibits')
    .filter((f) => new RegExp(`^${id}-[A-Za-z0-9_-]{6,}\\.js$`, 'u').test(f))
  if (files.length !== 1) {
    throw Error(`Expected exactly 1 content-hashed exhibit chunk for "${id}", found ${files.length}`)
  }
  return '/exhibits/' + files[0]
}

export function exhibit(id) {
  const modPath = resolveExhibitModule(id)
  return `<div data-exhibit="${id}" data-module="${esc(modPath)}" aria-busy="true"><div class="mounting"><p>${t('正在打开交互示例…', 'Opening the example…')}</p></div></div>`
}
export const readingRoom = () => `<section id="readers" class="twin-room"><div class="wrap">
<div class="ex-title"><div><span class="eyebrow">${t('一个阅读器 · 两位读者', 'One reader app · Two people')}</span><h2>${t('同一款阅读器，<br>两间书房。', 'Same app. Separate libraries.')}</h2></div>
<div><p>${t('这份阅读器允许访客先看样章。试着换掉一位读者的模型，再决定另一位要不要连接电脑。', 'This sample reader offers public chapters. Change one reader’s model and decide whether the other should connect a computer.')}</p>
${copy(t('分享双窗口示例', 'Share this example'), 'readers')}</div></div>
${exhibit('readers')}
<div class="ex-ends">${line('#adapt', t('评估你的应用', 'Assess your project'), 'down')}${line(docs + 'start/connect-web-app', t('Web 接入文档', 'Connect a web app'), 'out')}${line('platform#permission', t('试着撤回访问', 'Try revoking access'))}</div></div></section>`
export function everyday() {
  return `<section class="life" id="everyday"><div class="wrap"><div class="ex-title"><div><span class="eyebrow">NimiUtopia　/　${t('日常画卷', 'Life on the island')}</span><h2>${t('你不在的时候，禾罐在做什么？', 'What does Heguan do in the quiet hours?')}</h2></div>
 <div><p>${t('这是开发中独立生活空间应用 Utopia 的示例。启用自主生活后，主电脑上的 Runtime 无需安装 Utopia 即可在设定范围内推进伙伴日常；在这里，让海水涨上来，或者去极地等一场极光。', 'A sample from Utopia, an independent life-space app in development. With autonomous life enabled, Runtime on your PC keeps companion routines going even without Utopia installed—here, bring in the tide or watch the aurora at the polar station.')}</p>
 ${copy(t('分享这处风景', 'Share this scene'), 'everyday')}</div></div>
 ${exhibit('everyday')}
 <div class="ex-ends">${launch('home', t('试玩 Nimi Home', 'Try Nimi Home'), 'line')}${line('characters/heguan', t('去认识禾罐', 'Meet Heguan'))}${line('worlds', t('翻看世界画册', 'Browse worlds'))}</div></div></section>`
}
export const relay = () => {
  const input = [
    [
      'examples/readest',
      t('读一段', 'Read'),
      t('选中原文', 'Select a passage'),
      t(
        '标注停在阅读器里。先核对选区与出处，再决定是否交给别的工具。',
        'Keep your annotations in the reader. Check the passage and its source before sending a copy.',
      ),
      t('阅读器 · 第 17 页', 'Reader · Page 17'),
      'As the tide fell, eleven pools appeared in the shallows.',
      t('阅读样例', 'Reading demo'),
    ],
    [
      'examples/pdfmathtranslate',
      t('翻译', 'Translate'),
      t('保留排版与出处', 'Keep the source and layout'),
      t(
        '翻译工具提供文档操作。若它只能接收整份文件，需要你再次决定是否允许。',
        'A translator offers a document operation. If it needs the whole PDF, you should have a fresh choice.',
      ),
      t('译文 · 仍可核对原页', 'Translation · Linked to the source'),
      t('退潮后，浅滩上出现了十一个小水池。', '“退潮后，浅滩上出现了十一个小水池。”'),
      t('有工程依据', 'Implementation example'),
    ],
    [
      'apps/voicestudio',
      t('听读', 'Listen'),
      t('把选段交给朗读工具', 'Read the excerpt aloud'),
      t(
        '若获得许可，可只交付这一段文字。朗读需要相应模型和获准使用的声音。',
        'With permission, pass only the excerpt. Speech requires a compatible model and an authorized voice.',
      ),
      t('拟交付 · 文字稿和原文位置', 'Proposed delivery · Script and bookmark'),
      t(
        '第 17 页，第一段。先读原文，停一拍，再读译文。',
        'Page 17, first paragraph. Read the passage, pause, then read the translation.',
      ),
      t('组合设想', 'Possible combination'),
    ],
    [
      'examples/zhiyu',
      t('交接', 'Hand off'),
      t('请伙伴协助，只给一份简报', 'Invite a companion with a brief'),
      t(
        '你可以确认简报的内容和结果去向。完整链路仍待联合验证。',
        'Review the brief and choose where the result goes. This full sequence still needs testing across the apps.',
      ),
      t('简报 · 未发送', 'Brief · Unsent'),
      t(
        '核对两种语言里的数字，批注留在原书。无需读取私聊。',
        'Check the counts in both languages. Leave comments in the book. No private chat is needed.',
      ),
      t('组合设想', 'Possible combination'),
    ],
  ]
  return `<section class="relay wrap block" id="relay"><div class="ex-title"><div><span class="eyebrow">${t('协作示意 · 预设材料', 'Worked example · Sample material')}</span><h2>${t('一篇论文，四次交接。', 'One paper, four steps.')}</h2></div><p>${t('换一款工具，看看它接到什么。这里展示可能的分工，各个软件仍有自己的接入条件。', 'Follow the material from one tool to the next. This is an illustrative workflow. Each app has its own requirements.')}</p></div>
 <div class="relay-board" data-stepper="step"><div class="relay-track" role="group" aria-label="${t('协作步骤', 'Workflow steps')}">${join(input, ([id, action], i) => `<button data-step="${i + 1}" aria-pressed="${i === 0}">${img(thumb(all[id].icon || all[id].art, all[id].icon ? 124 : 680))}<span>0${i + 1}　${action}</span></button>`)}</div>
 ${join(
   input,
   (
     [id, , title, body, label, out, state],
     i,
   ) => `<div class="relay-view" data-step-panel="${i + 1}" ${i ? 'hidden' : ''}><div><span class="eyebrow">${state}　·　${all[id].name}</span><h3>${title}</h3><p>${body}</p><div class="actions">${id.startsWith('apps/') ? line(id, t('查看应用', 'View app')) : i === 3 ? line('home#companion', t('了解伙伴与记忆', 'Companions & memory')) : line('#proof', t('查源码', 'Inspect code'), 'down')}${line('platform#permission', t('看访问范围', 'Access scope'))}</div></div>
 <div class="page-proof"><b>${label}</b><blockquote>${out}</blockquote><small>${t('《潮间带观察》 · 网站样例', 'Intertidal Notes · Web example')}</small></div></div>`,
 )}
 </div></section>`
}
export function codeShelf() {
  return `<div class="charcoal"><section id="code" class="wrap block">
 <div class="section-head"><h2>${t('使用读者选择的模型', 'Use the reader’s chosen model')}</h2></div>
 <p class="deck">${t('两个 TypeScript 示例都需要 Nimi App Shell、SDK 和已声明的 main 文字槽位。访客尚未登录时，先打开账号入口。请按项目锁定的版本核对 API。', 'Both TypeScript examples need Nimi App Shell, the SDK and a declared main text slot. A signed-out reader first sees the account entry. Check APIs against your project versions.')}</p>
 <div data-stepper="snippet"><div class="snippet-pick" role="group" aria-label="${t('代码风格', 'Code style')}"><button data-step="sdk" aria-pressed="true">Nimi SDK</button><button data-step="vercel" aria-pressed="false">Vercel AI SDK</button></div>
 ${join(
   ['sdk', 'vercel'],
   (
     key,
     i,
   ) => `<div data-step-panel="${key}" ${i ? 'hidden' : ''}><div class="code-line"><span>${i ? t('另需 ai 和 @nimiplatform/sdk-adapter-vercel-ai', 'Also needs ai and @nimiplatform/sdk-adapter-vercel-ai') : t('直接请求文字模型', 'Direct text request')}</span><button class="line" data-clipboard="${i ? 'stream-example' : 'sample'}">${t('复制代码', 'Copy code')} ${I('copy')}</button></div>
 <pre tabindex="0" id="${i ? 'stream-example' : 'sample'}"><code>${esc(read('content/' + (i ? 'vercel' : 'snippet') + '.txt'))}</code></pre></div>`,
 )}</div>
 ${line(docs + 'platform/protocol', t('协议与运行边界', 'Protocol & boundaries'), 'out')}</section></div>`
}
