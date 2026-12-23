import fs from 'node:fs'
import { docs, lang, t, url, read } from './data.mjs'
import { line, link, esc, I, copy, pill } from './view.mjs'

export const folioPath = 'works/paper-plane'
const plate = '/art/paper-plane.jpg'
const title = () => t('最后一架纸飞机', 'The last paper plane')
const alt = () =>
  t(
    '纸飞机飞过海边的小学，操场边的树投下长长的影子。',
    'A paper plane flies past a school clock, above the running track by the sea.',
  )
export function invitation() {
  return `<section class="paper-invite" id="tomorrow"><div class="wrap">
 <div><span class="eyebrow">${t('一份能带走的校样', 'A proof you can keep')}</span>
 <h2>${t('明天，还能<br>接着写吗？', 'Can you pick up<br>where you left off?')}</h2>
 <p>${t('毕业纪念册只差最后一句。写到一半，试着停掉云端服务。你改过的字、留给自己的批注，能不能一起带走？', 'The yearbook needs one last line. Try switching off the cloud service halfway through. Can you keep your edits and the note you wrote to yourself?')}</p>
 <div class="actions">${pill(folioPath, t('改一页纪念册', 'Edit a page'))}${line('trust#continuity', t('如果换掉 Nimi 呢？', 'What if I leave Nimi?'))}</div></div>
 <a class="plane-tease" href="${url(folioPath)}" aria-label="${title()}"><span>${t('毕业纪念册', 'Yearbook')} <b>17</b></span>
 <img src="${plate}" alt="" width="1440" height="720" loading="lazy"/>
 <em>${title()}<i aria-hidden="true">✳</i></em></a></div></section>`
}
function work() {
  return `<div id="paper-work" class="pw" data-lang="${lang}" data-service="cloud">
 <div class="pw-grid">
  <div class="pw-left">
   <article class="pw-page">
    <div class="pw-head"><span class="pw-editor-only">${t('毕业纪念册', 'Yearbook')}</span><span>${t('六年二班　 /　六月', 'Class 6B　 /　June')}</span><b>17</b></div>
    <img class="pw-picture" width="1440" height="720" alt="${alt()}" src="${plate}" fetchpriority="high">
    <div class="pw-heading"><h2>${title()}</h2><div class="pw-seal" aria-hidden="true"><span>✳</span> ${t('夏日', 'JUNE')}</div></div>
    <label class="pw-caption"><span>${I('edit')}${t('图注 · 写下你的结尾', 'Caption · Write your ending')}</span>
    <textarea id="paper-text" rows="3" maxlength="360" spellcheck="false" placeholder="${t('那架飞机，后来落在了哪里？', 'Where did it land?')}" autocomplete="off">${t('散学那天，最后一架纸飞机落在了', 'On the last day of school, our paper plane landed')}</textarea></label>
    <p class="pw-print" aria-hidden="true"></p>
    <div class="pw-foot"><label><input type="checkbox" id="paper-check"> ${t('图注已校对', 'Caption checked')}</label>
     <span id="paper-count"></span></div>
   </article>
   <div class="pw-annotation">
    <label for="paper-note">${t('留给自己的批注', 'Note to myself')}</label><small>${t('不印在这页上', 'Off the printed page')}</small>
    <textarea rows="2" id="paper-note" spellcheck="false" maxlength="300" autocomplete="off" placeholder="${t('下次打开，想先改什么？', 'What should you do next?')}">${t('定稿前，把这一页念给同桌听。', 'Read this to my deskmate before we go to print.')}</textarea>
   </div>
  </div>
  <aside class="pw-controls" aria-label="${t('服务与文件', 'Service and files')}">
   <div class="pw-machine">
    <div class="pw-bar"><span><i aria-hidden="true"></i><b data-machine></b></span><span>${t('切换演示', 'Simulation')}</span></div>
    <div class="pw-pad">
    <div aria-live="polite" aria-atomic="true" class="pw-result">
      <h2 data-question></h2><p data-explain></p>
    </div>
    <button type="button" class="pw-back" data-revisit hidden><span>${t('回到我的图注', 'Return to my caption')} ↑</span><span data-glimpse></span></button>
    <div class="pw-old"><small>${t('上次留下的看图建议 · 预写', 'Earlier image suggestion · Sample')}</small>
      <p>${t('“看台空了，海风还在替我们上体育课。”', '“The stands are empty. The sea breeze is still doing laps.”')}</p></div>
    <div class="pw-new" hidden><small>${t('只按题名续一句 · 预写', 'From the title alone · Sample')}</small><p data-phrase>${t('我们在背面写了回信的地址。', 'We wrote a return address on the back.')}</p>
    <button type="button" data-append>${t('加在图注末尾', 'Append to caption')}</button></div>
    <div class="pw-controls-row"><button type="button" class="pw-primary" data-toggle></button>
    <button type="button" data-undo hidden>${t('撤销添加', 'Undo append')}</button></div>
    <small class="pw-explainer">${t('只切换预设情境，文字留在本页。', 'Only the scenario changes. Your text stays here.')}</small>
    </div></div>
    <div class="pw-files">
      <h2>${t('把这一页带走', 'Keep this page')}</h2>
      <p>${t('工作副本包含插画、图注、批注和校对状态。下载后关掉本站，用电脑浏览器打开 HTML 文件，还能继续改。', 'The HTML copy keeps the drawing, caption, note and check mark. Close this site and open the file in a desktop browser to keep editing.')}</p>
      <button type="button" class="pw-primary pw-keep" data-keep>${I('download')}${t('下载可编辑副本', 'Download editable copy')}</button>
      <div class="pw-choices">
       <button type="button" data-markdown>${t('另存正文 .md', 'Text only .md')}</button>
       <button type="button" data-print>${t('打印清样', 'Print page')}</button>
      </div>
      <div data-file-feedback role="status"></div><small>${t('打印和正文均不含批注。工作副本未加密，请妥善保存。', 'Print and text omit the note. Keep the unencrypted working copy somewhere private.')}</small>
    </div>
  </aside>
 </div>
 <div class="pw-records">
  <div class="pw-out" role="status"><span data-saved></span><b data-feedback></b></div>
  <div class="pw-choices">
   <button type="button" data-import-proof>${t('载入已有校样', 'Load a saved page')}</button>
   <input type="file" accept=".html,text/html" aria-label="${t('本页的 HTML 工作副本', 'HTML copy of this page')}" hidden data-infile>
   <button type="button" data-clear>${t('还原示例', 'Reset sample')}</button>
  </div>
 </div>
 <div class="pw-confirm" hidden>
  <p data-prompt></p><button type="button" data-ok>${t('确认', 'Confirm')}</button>
  <button type="button" data-cancel>${t('保留当前页', 'Keep current page')}</button>
 </div>
 </div>`
}

export function folio() {
  const name = title()
  const desc = t(
    '为毕业纪念册写一句图注。试着中断云服务，带走一份能离线修改的工作副本。',
    'Write a yearbook caption. Simulate a service outage and take a copy you can still edit offline.',
  )
  const markup = work()
  const image = 'data:image/jpeg;base64,' + fs.readFileSync('public' + plate).toString('base64')
  // The work file has its own tiny runtime, with no network or parent-page dependencies.
  const kit = {
    title: name,
    lang,
    markup: markup.replace('src="' + plate + '"', 'src="' + image + '"'),
    css: read('public/paper.css'),
    js: read('public/paper.js'),
  }
  return {
    path: folioPath,
    cls: 'folio',
    title: name,
    cover: plate,
    desc,
    lookup: [
      {
        path: folioPath + '#keep',
        title: t('停用云服务后接着写', 'Keep writing without the cloud'),
        desc,
        group: 'reading',
        kind: t('可编辑作品', 'Editable work'),
        tags: '校样 导出 离线工作 恢复 批注 毕业纪念册 outage editable yearbook proof',
      },
    ],
    body: `<section class="paper-studio">
  <div class="wrap">
  <header class="press-heading"><div><span class="eyebrow">${t('Nimi 网站原创　 /　毕业纪念册', 'A Nimi Web original　 /　The yearbook')}</span>
  <h1>${t('还差最后一句。', 'One last line.')}</h1></div>
  <div><p>${t('在图注里写下纸飞机的落点，再试着停用云端。你可以真的编辑和下载。模型建议是预先写好的，不会发送你的文字。', 'Give the plane a landing place, then switch off the cloud. You can edit and download the page. Model suggestions are prewritten. Your words stay on this device.')}</p>${copy(t('分享原始校样', 'Share the original'))}</div></header>
  ${markup}
  <script type="application/json" id="paper-kit">${JSON.stringify(kit).replaceAll('<', '\\u003c')}</script>
  <script type="module" src="/paper.js"></script>
  </div></section>
  <section class="wrap block press-after" id="keep">
   <div><span class="eyebrow">${t('离开这里以后', 'After you leave')}</span><h2>${t('再改一个字。', 'Change one more word.')}</h2>
   <p>${t('打开下载的副本，断开网络，把另一个字改掉，再下载第二份。它不需要 Nimi 账号，也不必回来找这张网页。', 'Open the downloaded copy, go offline, change one word and save a second copy. You won’t need a Nimi account or this site.')}</p></div>
   <div><p>${t('文字、排版和编辑器都装进了这份文件。在 Nimi 里，应用能不能打开旧工程、模型能不能接下一次请求，也该分开问。前一件事要看应用如何保存和授权，后一件事才轮到模型选择。', 'This file contains the words, layout and editor. In Nimi you can ask two separate questions. Can the app still open my work? That depends on its storage and access rules. Which model can take the next request? That depends on your available choices.')}</p><div class="actions">${pill(docs + 'guide/continue', t('检查自己的工作', 'Check your own work'))}${line('platform#switch', t('在 Nimi 里换模型', 'Model choices in Nimi'))}</div>
   <p>${t('只想带走文字？在 NoteGen 网页版选择「导入 .md」，或用常用编辑器打开。版式和批注留在工作副本。共享电脑上，保存后记得清除访客草稿。', 'For just the words, import the .md file in NoteGen or open it in your preferred editor. Layout and notes stay in the working copy. On a shared computer, clear the guest draft after saving.')}</p>
   <div class="actions">${line('apps/note-gen', 'NoteGen')}${line(docs + 'guide/continue#design', t('换一份设计稿试试', 'Try it with a design file'))}${line(docs + 'guide/leave', t('如果有一天，你决定离开 Nimi', 'If you decide to leave Nimi'))}</div></div>
  </section>`,
  }
}
