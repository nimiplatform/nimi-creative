import { all, t, url } from './data.mjs'
import { I, back, esc, img, join, line, thumb } from './view.mjs'

export const folioPath = 'works/paper-plane'

export function postmark() {
  return `<svg class="pw-postmark" viewBox="0 0 118 66" fill="none" stroke="currentColor" aria-hidden="true">
     <g transform="rotate(-9 84 33)">
      <circle cx="84" cy="33" r="30" stroke-width="2"/><circle cx="84" cy="33" r="25"/>
      <path d="M66 29 103 20 84 46 79 35Z" fill="currentColor" fill-opacity=".09" stroke-width="2" stroke-linejoin="round"/>
      <path d="m79 35 24-15-21 18-5 4 2-7" stroke-width="1.5"/>
     </g>
     <path d="M2 26c24-14 30 12 60-2M2 34c24-14 30 12 60-2M2 42c24-14 30 12 60-2" stroke-width="1.8"/>
    </svg>`
}

function letters() {
  return [
    [
      'today',
      'cup',
      t('日常', 'Today'),
      t('今天，你在哪儿多停了几秒？', 'Where did you linger a little longer today?'),
      t(
        '可能是一扇亮着灯的窗，也可能是路边一只睡得很沉的猫。',
        'Maybe a window with the light on, or a cat fast asleep on the sidewalk.',
      ),
    ],
    [
      'unsent',
      'chat',
      t('没说出口', 'Unsent'),
      t('那条删掉的消息，你还记得吗？', 'Remember the message you almost sent?'),
      t('把它写在这里。这一次，不用按发送。', 'Put it here. This time you can leave it unsent.'),
    ],
    [
      'keys',
      'folder',
      t('假如', 'What if'),
      t(
        '失物招领处，挂着你明天才会弄丢的钥匙。',
        'The keys you lose tomorrow are already at the lost and found.',
      ),
      t('来认领的人，和你长得一模一样。', 'The person who comes to claim them looks just like you.'),
    ],
    [
      'memory',
      'bookshop',
      t('回忆', 'Memory'),
      t('小时候回家的路上，有哪家店？', 'Which shop do you remember on the way home from school?'),
      t('推开门，先听到什么声音？', 'You push the door open. What’s the first sound you hear?'),
    ],
    [
      'later',
      'parcel',
      t('来自未来', 'From the future'),
      t('三年后的你，寄来一个包裹。', 'A parcel arrives from you, three years from now.'),
      t('里面只有一件你以为早就丢了的东西。', 'Inside is something you thought you’d lost for good.'),
    ],
    [
      'place',
      'book',
      t('身边的人', 'Someone close'),
      t('上一次，谁给你留了个位置？', 'Who saved you a seat?'),
      t(
        '也许是地铁里挪开的背包，也许是饭桌旁多放的一把椅子。',
        'A bag lifted off a train seat. An extra chair pulled up to the table.',
      ),
    ],
    [
      'plane',
      'paper-plane',
      t('毕业纪念册', 'Yearbook'),
      t('那架纸飞机，最后落在了哪里？', 'Where did the paper plane land?'),
      t('放学铃响了，窗户还开着。', 'The last bell has rung. The window is still open.'),
    ],
  ]
}

function noteLaunch() {
  const app = all['apps/note-gen']
  if (!app?.guest || app.sensitiveAdult) return ''
  const icon = img(thumb(app.icon), '', '', true)
  return `<div class="note-launch" data-recommend="note-gen" data-guest-version="${esc(app.web.version)}" hidden>
    <div class="pw-steps">
      <a class="pw-primary" target="_blank" rel="noopener noreferrer" aria-describedby="note-hint">${icon}${t('打开 NoteGen 网页版', 'Open NoteGen on the web')}${I('out')}</a>
      <button type="button" class="pw-primary" aria-describedby="note-hint" hidden>${icon}${t('复制并打开 NoteGen', 'Copy & open NoteGen')}${I('out')}</button>
    </div>
    <small id="note-hint" role="status">${t('无需安装或登录。访客草稿保存在这个浏览器里。', 'No install or sign-in. Guest drafts stay in this browser.')}</small>
    <textarea hidden readonly rows="3" aria-label="${t('手动复制文字', 'Text to copy manually')}"></textarea>
  </div>`
}

function promptLetter(compact = false) {
  const prompts = letters()
  return `<aside class="pw-letter write-letter${compact ? ' pw-page' : ''}" aria-label="${t('灵感来信', 'Writing prompts')}">
      <div class="pw-address">
        <label><b>${t('灵感来信', 'Prompt')}</b>
          <select data-prompt-picker aria-label="${t('选择创作情境', 'Choose a writing prompt')}">
            ${join(prompts, ([key, , tag]) => `<option value="${key}">${esc(tag)}</option>`)}
          </select>
        </label>
        ${postmark()}
      </div>
      <div id="write-letter" aria-live="polite" aria-atomic="true">
        ${join(
          prompts,
          ([key, art, , title, hint], i) => `<div data-prompt-id="${key}" ${i ? 'hidden' : ''}>
        <h2>${esc(title)}</h2><p>${esc(hint)}</p>
        <img alt="" width="126" height="116" loading="${i ? 'lazy' : 'eager'}" src="/art/${art}.${key === 'plane' ? 'jpg' : 'webp'}">
        ${key === 'plane' ? line(compact ? '#yearbook' : folioPath + '#yearbook', t('翻开纪念册', 'Open yearbook')) : ''}</div>`,
        )}
      </div>
      ${compact ? `<textarea id="opening-line" rows="3" autocomplete="off" aria-label="${t('写下第一句', 'Write your first line')}" aria-describedby="opening-state" placeholder="${t('在这里写下第一句…', 'Write your first line here…')}"></textarea>` : ''}
      <div class="letter-actions">
      <button type="button" class="pw-invite" data-next-prompt>${I('refresh')}${t('换个灵感', 'New prompt')}</button>
      ${compact ? line('create#write', t('打开创作页', 'Write in Create')) : `<button type="button" aria-controls="write-letter" aria-expanded="true" data-fold-prompt>${t('收起', 'Hide')}</button>`}
      </div>
      ${compact ? '<small id="opening-state" role="status"></small>' : ''}
    </aside>`
}

export function writingInvite() {
  return `<section id="write" class="paper-invite paper-studio" aria-labelledby="opening-title">
    <div class="wrap">
      ${back('trust#continuity', t('信任与延续', 'Trust & continuity'))}
      <div class="opening-intro">
        <span class="eyebrow">${t('Nimi 网站原创　 /　随手写', 'A Nimi Web original　 /　Write')}</span>
        <h1 id="opening-title">${t('趁还记得，<wbr>写下来。', 'Write it down while it’s fresh.')}</h1>
        <p class="opening-value">${t('在 NoteGen 里，边写边看排版。写完就能把笔记下载成 Markdown 文件。', 'Preview your note as you write in NoteGen, then download it as Markdown.')}</p>
      </div>
      <div class="pw opening-paper">${promptLetter(true)}</div>
      <div class="pw opening-actions">
        ${noteLaunch()}
        ${line('apps?platform=guest#browse', t('查看网页直开应用', 'Browse browser-ready apps'))}
      </div>
    </div>
  </section>`
}

export function writingDesk() {
  const further = [
    ['voicestudio', t('念出来', 'Read it aloud')],
    ['storyforge', t('写成故事', 'Tell a story')],
  ]
  return `<section class="paper-studio writing" id="write" aria-labelledby="write-heading">
  <div class="wrap">
  <header class="press-heading">
    <div><span class="eyebrow">${t('Nimi 创作　 /　随手写', 'Nimi Create　 /　Write')}</span>
    <h1 id="write-heading">${t('写点什么。', 'Write a little.')}</h1></div>
    <div><p>${t('一句话也好，一个故事也好。', 'A single line or a whole story.')}</p>
    ${line('#draft', t('按主题创作', 'Try a guided draft'), 'down')}</div>
  </header>
  <div class="pw write-grid">
    ${promptLetter()}
    <article class="pw-page write-page" aria-label="${t('随手写', 'Writing paper')}">
      <div class="pw-head"><time></time>
        <button type="button" data-read-text>${I('book')}${t('打开文字稿', 'Open text')}</button>
        <input type="file" accept=".md,.txt,text/markdown,text/plain" aria-label="${t('打开 .md 或 .txt', 'Open .md or .txt')}" hidden>
        <button type="button" data-new-sheet>${I('plus')}${t('另写一页', 'New page')}</button>
      </div>
      <div class="write-title">
        <input id="write-title" type="text" autocomplete="off" aria-label="${t('标题（选填）', 'Title (optional)')}" placeholder="${t('标题（选填）', 'Title (optional)')}">
        <span class="pw-seal" aria-hidden="true"><span>✳</span>${t('手记', 'NOTES')}</span>
      </div>
      <label for="write-body">${I('edit')}${t('正文', 'Your words')}</label>
      <textarea id="write-body" rows="7" autocomplete="off" aria-describedby="write-save" placeholder="${t('想到什么，就写在这里。', 'Start with whatever’s on your mind.')}"></textarea>
      ${noteLaunch()}
      <div class="sheet-actions">
        <button type="button" class="pw-primary" data-save-text>${I('download')}${t('下载文字稿', 'Save text')}</button>
        <button type="button" data-copy-text>${t('复制文字', 'Copy text')}</button>
        <button type="button" data-make-card>${t('做成卡片', 'Make a card')}</button>
      </div>
      <textarea data-manual-text hidden readonly rows="3" aria-label="${t('手动复制标题和正文', 'Title and text to copy manually')}"></textarea>
      <small id="write-save" role="status">${t('只在当前标签页暂存，关闭前请下载。', 'Kept in this tab only. Download before closing.')}</small>
      <small role="status" data-write-status></small>
      <div class="sheet-pages" hidden>
        <button type="button" data-prev-page>${I('left')}${t('上一页', 'Previous')}</button>
        <small data-page-number></small>
        <button type="button" data-next-page>${t('下一页', 'Next')}${I('right')}</button>
      </div>
    </article>
    <div class="pw-annotation">
      <label for="write-note">${t('留给自己的话', 'Note to myself')}</label>
      <small id="write-private">${t('复制和下载都不含便签', 'Excluded from copies and downloads')}</small>
      <textarea id="write-note" rows="2" aria-describedby="write-private" autocomplete="off" placeholder="${t('下次想从哪里接着写？', 'Where would you like to pick up?')}"></textarea>
    </div>
    <a class="write-yearbook" href="${url(folioPath + '#yearbook')}">
      <img src="/art/paper-plane.jpg" alt="" width="108" height="68">
      <span><small>${t('毕业纪念册', 'Yearbook')}</small><strong>${t('最后一架纸飞机', 'The last paper plane')}</strong></span>${I('right')}
    </a>
    <div class="write-records">
      <button type="button" data-drop-page hidden>${t('删除本页', 'Delete page')}</button>
      <button type="button" data-restore-page hidden>${t('撤销删除', 'Undo deletion')}</button>
    </div>
    <details class="write-further" hidden><summary>${t('接着写，或把它念出来', 'Keep writing or read it aloud')}${I('plus')}</summary>
       <small>${t('复制文字，再到应用中粘贴。正文和便签不会自动发送。', 'Copy your writing and paste it in the app. Nothing is sent automatically.')}</small>
       ${join(further, ([key, label]) => {
         const app = all['apps/' + key]
         return app && !app.sensitiveAdult
           ? `<a data-recommend="${key}" hidden href="${url(app.path)}">${esc(label)} · ${esc(app.name)}${I('right')}</a>`
           : ''
       })}
    </details>
    <dialog class="write-card" aria-labelledby="write-card-title">
      <div><h2 id="write-card-title">${t('我的卡片', 'My card')}</h2>
      <button type="button" data-dismiss aria-label="${t('关闭卡片', 'Close card')}">${I('close')}</button></div>
      <canvas width="960" height="1200" aria-label="${t('文字卡片预览', 'Writing card preview')}"></canvas>
      <small role="status"></small>
      <div><button type="button" data-card-art>${t('换配图', 'Change art')}</button>
      <button type="button" data-card-plain aria-pressed="false">${t('纯文字', 'Text only')}</button>
      <button type="button" class="pw-primary" data-save-card>${t('下载 PNG', 'Save PNG')}</button></div>
    </dialog>
  </div></div></section>`
}
