import fs from 'node:fs'
import { lang, t, all, read, docs, apps } from './data.mjs'
import { I, join, img, art, pill, line, esc, thumb, link } from './view.mjs'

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
<div class="ex-title"><div><span class="eyebrow">${t('阅读器 · 模拟体验', 'Reading app · Interactive simulation')}</span><h2>${t('在网页上读书，<br>用自己的 AI。', 'Read on the web.<br>Bring your own AI.')}</h2></div>
<p>${t('用你在 Nimi Home 配好的本地或云端模型总结选段。也可以写条批注，保存到主电脑，回到桌面接着读。两项操作任选，共用一次授权。', 'Summarize the passage with a local or cloud model you’ve set up in Nimi Home. You can also write a note and save it to your PC. One connection works for both actions.')}</p></div>
${exhibit('readers')}
<div class="dev-links">
  ${link('#adapt', t('选择接入任务', 'Choose a starting point'))}
  ${link(docs + 'start/connect-web-app', t('连接网页版与主电脑', 'Connect the web app to a PC'))}
  ${link(docs + 'build/storage-and-access', t('保存和读回批注', 'Save and retrieve notes'))}
</div></div></section>`
export function everyday() {
  return `<section class="life life-compact" id="everyday"><div class="wrap">
 <div class="ex-title"><h2>${t('你不在的时候，禾罐在做什么？', 'What does Heguan do while you’re away?')}</h2></div>
 ${exhibit('everyday')}</div></section>`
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
      t('阅读样例', 'Reading sample'),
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
  return `<section class="relay wrap block" id="relay"><div class="ex-title"><div><span class="eyebrow">${t('跨应用协作 · 预设材料', 'Across apps · Sample material')}</span><h2>${t('如果应用之间<br>也能协作呢？', 'What if apps could<br>work together too?')}</h2></div><p>${t('读者选好了模型，还想用别的工具翻译、朗读一篇论文。试着切换工具，看每一步需要读者授权交出哪些内容。', 'Now the reader wants another tool to translate a paper or read it aloud. Switch tools to see what the reader would need to share at each step.')}</p></div>
 <div class="relay-board" data-stepper="step"><div class="relay-track" role="group" aria-label="${t('协作步骤', 'Workflow steps')}">${join(input, ([id, action], i) => `<button data-step="${i + 1}" aria-pressed="${i === 0}">${img(thumb(all[id].icon || all[id].art, all[id].icon ? 124 : 680))}<span>0${i + 1}　${action}</span></button>`)}</div>
 ${join(
   input,
   (
     [id, , title, body, label, out, state],
     i,
   ) => `<div class="relay-view" data-step-panel="${i + 1}" ${i ? 'hidden' : ''}><div><span class="eyebrow">${state}　·　${all[id].name}</span><h3>${title}</h3><p>${body}</p><div class="actions">${id.startsWith('apps/') ? line(id, t('查看应用', 'View app')) : i === 3 ? line('home#companion', t('了解伙伴与记忆', 'Companions & memory')) : line('#proof', t('查看工程实例', 'View projects'), 'up')}${line('platform#permission', t('体验撤回论文访问权限', 'Try revoking PDF access'))}</div></div>
 <div class="page-proof"><b>${label}</b><blockquote>${out}</blockquote><small>${t('《潮间带观察》 · 网站样例', 'Intertidal Notes · Web example')}</small></div></div>`,
 )}
 </div><p class="relay-scope">${t('这里展示的是协作设想。实际交接需要每款应用实现对应操作，并获得读者授权。', 'This is an illustrative workflow. Each app must implement its part and get the reader’s permission.')}</p></section>`
}
export function codeShelf() {
  const { book, location, passage } = JSON.parse(read('content/reader-passage.json'))[lang]
  return `<div class="charcoal"><section id="code" class="wrap block">
 <div class="ex-title">
   <div><span class="eyebrow">TypeScript · ${t('选段摘要', 'Passage summary')}</span>
    <h2>${t('用读者的 AI<br>总结这段原文。', 'Summarize the passage<br>with the reader’s AI.')}</h2></div>
   <figure class="dev-excerpt"><figcaption>${book} · ${location}</figcaption>
    <blockquote>${esc(passage)}</blockquote></figure>
 </div>
 <p class="dev-code-intro">${t('两种写法都只传入选段，批注留在书里。用 Nimi App Shell 建立会话，在应用清单中声明文字槽位 <code>main</code>。读者在 Nimi Center 为它选择兼容的模型，切换本地和云端时，下面的调用代码保持不变。', 'Both examples take just the passage. Notes stay in the book. Use Nimi App Shell for the session and declare a <code>main</code> text slot in the app manifest. Readers can switch between compatible local and cloud models in Nimi Center using the same code below.')}</p>
 <div data-stepper="snippet"><div class="snippet-pick" role="group" aria-label="${t('代码风格', 'Code style')}"><button data-step="sdk" aria-pressed="true">Nimi SDK</button><button data-step="vercel" aria-pressed="false">Vercel AI SDK</button></div>
 ${join(
   ['sdk', 'vercel'],
   (
     key,
     i,
   ) => `<div data-step-panel="${key}" ${i ? 'hidden' : ''}><div class="code-line"><span>${i ? t('流式返回 · 另需 ai 和 @nimiplatform/sdk-adapter-vercel-ai', 'Stream the result · also needs ai and @nimiplatform/sdk-adapter-vercel-ai') : t('直接返回摘要 · Nimi App Shell + SDK', 'Return the full summary · Nimi App Shell + SDK')}</span><button class="line" data-clipboard="${i ? 'stream-example' : 'sample'}">${t('复制代码', 'Copy code')} ${I('copy')}</button></div>
 <pre tabindex="0" id="${i ? 'stream-example' : 'sample'}"><code>${esc(read('content/' + (i ? 'vercel' : 'snippet') + '.txt'))}</code></pre></div>`,
 )}</div>
 <nav class="dev-links" aria-label="${t('代码相关资料', 'Code resources')}">
   ${link(docs + 'sdk/ai-config-surface', t('让读者选择模型', 'Let readers choose a model'))}
   ${link('#proof', t('项目源码', 'Project source code'))}
   ${link('#tools', t('工具与发布', 'Tools and publishing'))}
   ${link(docs + 'platform/protocol', t('协议与运行边界', 'Protocol & boundaries'))}
 </nav></section></div>`
}
