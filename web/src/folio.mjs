import fs from 'node:fs'
import { all, docs, lang, t, url, read } from './data.mjs'
import { back, line, esc, I, img, thumb, actionLinks } from './view.mjs'
import { folioPath, postmark, writingInvite } from './writing.mjs'

const plate = '/art/paper-plane.jpg'
const title = () => t('最后一架纸飞机', 'The last paper plane')
const alt = () =>
  t(
    '纸飞机飞过海边的小学，操场边的树投下长长的影子。',
    'A paper plane flies past a school clock, above the running track by the sea.',
  )
function ideas() {
  const endings = [
    t('教室最后一排，那个已经空了的座位上。', 'on the empty seat in the back row.'),
    t(
      '操场边的梧桐树上。直到毕业，我们也没能把它取下来。',
      'in the tree by the track. We never did get it down.',
    ),
    t('我的旧书包里。十年后，我才发现它。', 'in my old schoolbag. I found it ten years later.'),
  ]
  return `<div class="pw-caption-head">
    <label for="paper-text">${I('edit')}${t('写下你的结尾', 'Your ending')}</label>
    <button type="button" data-undo-ending hidden>${t('撤销', 'Undo')}</button>
    <button type="button" data-inspire aria-expanded="false" aria-controls="pw-ideas">${t('给我一点灵感', 'Get ideas')}</button>
   </div>
   <div id="pw-ideas" class="pw-ideas" hidden>
    <small>${t('选一个预写的结尾试试。会替换整句，可以撤销。', 'Try a sample ending. It replaces the whole caption. You can undo it.')}</small>
    ${endings.map((ending) => `<button type="button" data-ending>${ending}</button>`).join('')}
   </div>`
}

function letter(offline) {
  const app = all['apps/note-gen']
  const guest = !offline && app?.guest && !app.sensitiveAdult
  const offer = 'data-note-guest hidden'
  return `<section class="pw-letter" aria-labelledby="pw-to" ${guest ? `data-note-version="${esc(app.web.version)}"` : ''}>
   <div class="pw-address"><b id="pw-to">${t('写给当年的同桌', 'To my old deskmate')}</b>
    ${postmark()}
   </div>
   <h2>${t('有些话，那天没来得及说。', 'Some things went unsaid that day.')}</h2>
   <p>${t('还记得坐在你旁边的那个人吗？纪念册的最后一句，也可以是一封信的开头。', 'Remember who sat next to you in class? The last line on this page could be the first line of a letter.')}</p>
   <button type="button" class="pw-invite" data-write>${t('写下我的结尾', 'Write my ending')}${I('edit')}</button>
   <button type="button" class="pw-invite" data-continue aria-expanded="false" aria-controls="pw-handoff" hidden>
    ${t('把这句写成信', 'Start a letter')}${I('chevron')}
   </button>
   ${offline ? '' : `<button type="button" data-use-plane="${url('create#write')}" hidden>${t('用这句另写一页', 'Write more on a new page')}</button><small role="status" data-plane-status></small>`}
    <div id="pw-handoff" hidden>
     <p class="pw-opening" data-opening dir="auto"></p>
     <small>${t('只复制这句话，不含便签。', 'Only the caption is copied. Your note stays here.')}</small>
     <div class="pw-steps">
      <button type="button" class="pw-primary" data-copy>${t('复制这段文字', 'Copy caption')}</button>
      ${guest ? `<a ${offer} data-open-note target="_blank" rel="noopener noreferrer">${t('打开 NoteGen 网页版', 'Open NoteGen on the web')}${I('out')}</a>` : ''}
     </div>
     <small role="status" data-copy-status></small>
     ${
       guest
         ? `<div ${offer}>
      <p>${t('打开 NoteGen，在「编辑」栏粘贴这句话，接着写。网页版免登录。', 'Open NoteGen and paste the line into the editor to keep writing. No sign-in needed.')}</p>
      <small>${t('已有草稿？先下载，再点「新建」。在共享电脑上，写完也请这样清空草稿。', 'Already have a draft? Download it before choosing New. On a shared computer, do the same when you finish.')}</small>
     </div>`
         : ''
     }
     <p class="pw-alternate">${t('粘贴到常用的笔记里，或把保存的 .md 文件导入笔记应用。', 'Paste into your notes app, or import the .md file you saved.')}</p>
     ${offline && app ? `<a href="https://nimi.ai${url(app.path)}" target="_blank" rel="noopener noreferrer">${t('联网后查看 NoteGen', 'Visit NoteGen when online')} ↗</a>` : ''}
    </div>
  </section>`
}

function work(offline = false) {
  return `<div id="paper-work" class="pw" data-lang="${lang}" data-service="cloud">
 <div class="pw-grid">
   <article class="pw-page">
    <div class="pw-head"><span class="pw-editor-only">${t('毕业纪念册', 'Yearbook')}</span><span>${t('六年二班　 /　六月', 'Class 6B　 /　June')}</span><b>17</b></div>
    <img class="pw-picture" width="1440" height="720" alt="${alt()}" src="${plate}" fetchpriority="high">
    <div class="pw-heading"><h2>${title()}</h2><div class="pw-seal" aria-hidden="true"><span>✳</span> ${t('夏日', 'JUNE')}</div></div>
    <div class="pw-caption">${ideas()}
    <textarea id="paper-text" rows="3" maxlength="360" aria-describedby="pw-save-state paper-count" spellcheck="false" placeholder="${t('那架飞机，后来落在了哪里？', 'Where did it land?')}" autocomplete="off">${t('散学那天，最后一架纸飞机落在了', 'On the last day of school, our paper plane landed')}</textarea>
    <div class="pw-foot"><small id="pw-save-state" data-saved role="status"></small><small id="paper-count" hidden></small></div>
    </div>
    <p class="pw-print"></p>
   </article>
   <section class="pw-files" aria-labelledby="pw-keep-title">
    <h2 id="pw-keep-title">${offline ? t('保留这次修改', 'Keep your changes') : t('把这一页留下来', 'Keep this page')}</h2>
    ${offline ? '' : `<p id="pw-format">${t('用电脑浏览器打开下载的 HTML，断网也能改。', 'Open the HTML file in a desktop browser to edit offline.')}</p>`}
    <small id="pw-privacy" hidden>${t('可编辑副本未加密，拿到文件的人能看到你的便签。', 'The editable copy is unencrypted. Anyone with the file can read your note.')}</small>
    <div class="pw-choices">
     <button type="button" class="pw-primary" data-keep aria-describedby="${offline ? 'pw-save-state' : 'pw-format'}">${I('download')}${offline ? t('下载新副本', 'Download a new copy') : t('下载可编辑副本', 'Download editable copy')}</button>
     <div class="pw-secondary">
      <button type="button" data-markdown>${t('只保存文字 .md', 'Save text only .md')}</button>
      <button type="button" data-print>${t('打印这一页', 'Print this page')}</button>
     </div>
    </div>
    <div data-file-feedback role="status"></div>
   </section>
  <aside class="pw-controls" aria-label="${t('写信与便签', 'Letter and note')}">
   ${letter(offline)}
   <div class="pw-annotation">
    <label for="paper-note">${t('留给自己的话', 'Note to myself')}</label>
    <small id="pw-note-hint">${t('文字版和打印页不含便签', 'Omitted from text and print')}</small>
    <textarea rows="2" id="paper-note" aria-describedby="pw-note-hint" spellcheck="false" maxlength="300" autocomplete="off" placeholder="${t('下次打开时，想提醒自己什么？', 'What would you like to remember next time?')}"></textarea>
   </div>
  </aside>
  <details class="pw-demo" id="keep">
   <summary>${t('如果有一天，AI 服务停了呢？', 'What if the AI service stops?')}${I('plus')}</summary>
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
    <small class="pw-explainer">${t('这里的建议都是预先写好的。切换演示不会把文字发给模型。', 'These suggestions are prewritten. The simulation never sends your text to a model.')}</small>
    ${offline ? '' : line('platform#switch', t('在 Nimi 里换模型', 'Switch models in Nimi'))}
    </div></div>
  </details>
 <div class="pw-records">
  <div class="pw-choices">
   <button type="button" data-import-proof>${t('载入已保存的副本', 'Load a saved copy')}</button>
   <input type="file" accept=".html,text/html" aria-label="${t('本页的 HTML 工作副本', 'HTML copy of this page')}" hidden data-infile>
   <button type="button" data-clear>${t('还原示例', 'Reset sample')}</button>
  </div>
  <div class="pw-out" data-feedback role="status"></div>
  <div class="pw-confirm" hidden>
   <p data-prompt></p><button type="button" data-ok>${t('确认', 'Confirm')}</button>
   <button type="button" data-cancel>${t('保留当前页', 'Keep current page')}</button>
  </div>
 </div>
 </div>
 </div>`
}

function destinations() {
  const options = [
    [
      'note-gen',
      'NoteGen',
      t('写成一封信', 'Write a letter'),
      t(
        '把刚才写的那一句放进新笔记，慢慢写完这封信。',
        'Paste your first line into a new note and finish the letter at your own pace.',
      ),
      t('打开网页版', 'Open web editor'),
    ],
    [
      'voicestudio',
      'VoiceStudio',
      t('念给一个人听', 'Read it aloud'),
      t(
        '把写好的文字做成一段可以听的旁白。适用于 Windows。',
        'Turn your words into a spoken recording on Windows.',
      ),
      t('了解声音制作', 'Explore narration'),
    ],
    [
      'storyforge',
      'StoryForge',
      t('写成一个故事', 'Write a story'),
      t('给这句话找一个主人公，想想接下来会发生什么。', 'Give your line a main character and imagine what happens next.'),
      t('探索故事创作', 'Explore story writing'),
    ],
  ]
  return `<section class="wrap block pw-more">
    <h2>${t('这一句，还能写成什么？', 'Where could this line take you?')}</h2>
    <div class="pw-destinations">${options
      .map(([id, name, label, prompt, action]) => {
        const app = all['apps/' + id]
        const launch = id === 'note-gen'
        if (!app || app.sensitiveAdult || (launch && !app.guest)) return ''
        const attrs = launch
          ? 'data-note-guest target="_blank" rel="noopener noreferrer"'
          : `data-recommend="${app.slug}" href="${esc(url(app.path))}"`
        return `<a hidden ${attrs}>
        <span>${img(thumb(app.icon))}${name}</span><h3>${label}</h3><p>${prompt}</p>
        <strong>${action}${I(launch ? 'out' : 'right')}</strong>
      </a>`
      })
      .join('')}</div>
    <div class="pw-guides"><p>${t('想确认自己保存的作品能不能继续用？试着断开网络，打开副本，改一个字，再保存一次。', 'Will your work still open offline? Disconnect, open the copy, change a word and save it again.')}</p>
    ${actionLinks(line(docs + 'guide/continue', t('检查自己的作品', 'Check your work')), line(docs + 'guide/leave', t('离开 Nimi 之前', 'Before you leave Nimi')))}</div>
  </section>`
}

export function folio() {
  const name = t('随手写', 'Write')
  const desc = t(
    '选一个灵感写下第一句，在 NoteGen 网页版接着写，或翻开毕业纪念册，留下一页能离线编辑的回忆。',
    'Start with a prompt and keep writing in NoteGen, or open the yearbook to make a page you can edit offline.',
  )
  const markup = work()
  const image = 'data:image/jpeg;base64,' + fs.readFileSync('public' + plate).toString('base64')
  // The work file has its own tiny runtime, with no network or parent-page dependencies.
  const kit = {
    title: title(),
    lang,
    markup: work(true).replace('src="' + plate + '"', 'src="' + image + '"'),
    css: read('public/controls.css') + '\n' + read('public/paper.css'),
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
        path: folioPath + '#yearbook',
        title: title(),
        desc: t('为毕业纪念册写一句图注，下载可离线编辑的副本。', 'Write a yearbook caption and download an editable offline copy.'),
        group: 'reading',
        kind: t('创作情境', 'Writing prompt'),
        tags: '毕业纪念册 纸飞机 yearbook paper plane',
      },
      {
        path: folioPath + '#keep',
        title: t('停用云服务后接着写', 'Keep writing without the cloud'),
        desc: t('在纪念册里模拟中断和更换服务，确认自己的文字还在。', 'Simulate an outage in the yearbook and check that your words remain.'),
        group: 'reading',
        kind: t('可编辑作品', 'Editable work'),
        tags: '校样 导出 离线工作 恢复 批注 毕业纪念册 outage editable yearbook proof',
      },
    ],
    body: `${writingInvite()}
  <section class="paper-studio" id="yearbook" aria-labelledby="yearbook-title">
  <div class="wrap">
  ${back('#write', t('返回随手写', 'Back to Write'))}
  <header class="press-heading"><div><span class="eyebrow">${t('Nimi 网站原创　 /　毕业纪念册', 'A Nimi Web original　 /　The yearbook')}</span>
  <h2 id="yearbook-title">${t('还差最后一句。', 'One last line.')}</h2></div>
  <div><p>${t('那架纸飞机，最后落在了哪里？', 'Where did the paper plane land?')}<br>${t('写下你的结尾，把这一页留给自己。', 'Write your ending and keep this page.')}</p>
  </div></header>
  ${markup}
  <script type="application/json" id="paper-kit">${JSON.stringify(kit).replaceAll('<', '\\u003c')}</script>
  <script type="module" src="/paper.js"></script>
  </div></section>
  ${destinations()}`,
  }
}
