import { apps, caps, t, url, docs } from './data.mjs'
import { esc, pill, thumb, img, line, join, copy, I } from './view.mjs'

// Only desktop declarations. Web slots can have different roles, versions and access rules.
export function reuse(full = false) {
  const picks = {
    'open-notebook': t('读论文', 'Read a paper'),
    'note-gen': t('写笔记', 'Take notes'),
    meetily: t('整理会议', 'Transcribe a meeting'),
    'odd-bureau': t('看图破案', 'Solve a mystery'),
    'realm-persona-studio': t('写角色', 'Write a character'),
  }
  const list = apps
    .filter((a) => a.pc_targets.length && (full || picks[a.id]))
    .map((a) => ({
      id: a.id,
      name: a.name,
      icon: thumb(a.icon),
      version: a.technical.version,
      platforms: a.platforms,
      separate: a.technical?.safety_profile?.data_practices?.third_party_account === 'required',
      need: [
        ...new Set(a.technical.ai_slots.filter((s) => s.required).map((s) => s.capability_contract)),
      ],
    }))
  const featured = Object.keys(picks)
    .map((id) => list.find((a) => a.id === id))
    .filter(Boolean)
  const [one, two] = featured
  if (!two || one.id !== 'open-notebook' || two.id !== 'note-gen') return ''
  const app = (a, i) => `<div class="duet-slot">
    <a data-title href="${url('apps/' + a.id)}">${img(a.icon)}<span>${esc(a.name)}</span>${I('out')}</a>
    ${full ? `<label class="change-app"><span>${t('换一个', 'Change')}${I('down')}</span><select aria-label="${i ? t('第二款桌面应用', 'Second desktop app') : t('第一款桌面应用', 'First desktop app')}">${join(list, (b) => `<option value="${b.id}" ${b === a ? 'selected' : ''}>${esc(b.name)}</option>`)}</select></label>` : ''}
    <small>v${a.version}</small></div>`
  const meta = {
    ...(!full && {
      tasks: {
        'note-gen': [docs + 'guide/second-app', t('试试读书和写笔记', 'Try reading and writing')],
        meetily: [url('apps/meetily#first-task'), t('整理一段会议录音', 'Work with a recording')],
        'odd-bureau': [
          url('apps/odd-bureau#first-task'),
          t('从一张照片找线索', 'Find clues in a photo'),
        ],
        'realm-persona-studio': [
          url('apps/realm-persona-studio#first-task'),
          t('写一句角色问候', 'Write a greeting'),
        ],
      },
    }),
    list,
    names: Object.fromEntries(
      [...new Set(list.flatMap((a) => a.need))].map((k) => [k, caps[k]?.name || k]),
    ),
  }
  return `<section class="wrap duet block" id="reuse" data-kind="${full ? 'all' : 'sample'}">
    <div class="duet-intro"><span class="eyebrow">Nimi Home　/　${t('桌面应用', 'Desktop apps')}</span>
    <h2>${full ? t('打开下一款应用，<br>还要准备什么？', 'What will your next app need?') : t('读完一篇论文，<br>模型还能帮什么忙？', 'One model.<br>What else can it do?')}</h2>
    <p>${full ? t('选两款桌面软件。假设你已准备好第一款必需的模型，看看第二款用得上哪些。', 'Pick two desktop apps. Assume the first app’s required models are ready. See which capabilities the second can use.') : t('在 Home 准备一个文字模型，用 Open Notebook 核对引文。换一款软件接着用，不用再下载同一个本地模型，也可以选用已有的云端连接。', 'Set up a text model in Home and check a source in Open Notebook. In your next app, use the same local model without a second download, or choose an existing cloud connection.')}</p>
    ${full ? `<p>${t('同一台电脑上，相容的本地模型不用再下载。选用已有的云端连接，通常也不用再填密钥。云服务仍可能接收内容并计费。', 'Keep the model you downloaded or select an existing cloud connection in a compatible app without retyping its key. Cloud providers may receive your inputs and charge for use.')}</p>` : ''}
    <div class="actions">${full ? pill('download?app=open-notebook&next=note-gen', t('下载 Nimi Home', 'Download Nimi Home'), 'download') : pill(...meta.tasks['note-gen'])}
    ${full ? copy(t('复制这组选择', 'Copy this pair'), 'reuse') : line('home#reuse', t('任选两款应用', 'Pick any two apps'))}</div>
    ${full ? line(docs + 'guide/second-app', t('读书和写笔记的完整练习', 'Reading and writing tutorial')) : line('home#companion', t('也可以直接和伙伴聊', 'Chat with a companion in Home'))}</div>
    <div class="duet-pad">
      <p data-unlisted hidden role="status"></p>
      <div class="duet-head"><b>${full ? t('按桌面发行声明核对', 'Desktop requirements') : t('读完以后，还想做什么？', 'What would you like to do next?')}</b>${img('/art/plug.webp')}</div>
      ${full ? '' : `<div class="duet-picks" role="group" aria-label="${t('下一件事', 'Next task')}">${join(featured.slice(1), (a) => `<button data-pick="${a.id}" aria-pressed="${a === two}">${picks[a.id]}</button>`)}</div>`}
      <div class="duet-pair">${app(one, 0)}<div class="duet-wire" aria-hidden="true">${I('plus')}</div>${app(two, 1)}</div>
      <div class="duet-result" role="status" aria-atomic="true"><b data-shared>${t('两款都用得上文本生成', 'Both use text generation')}</b><p data-extra>${t('写笔记没有新增的必需能力。文稿由你自己复制。', 'No extra required capability for writing. You choose what to copy.')}</p></div>
      ${full ? `<label class="duet-toggle"><input type="checkbox">${t('我设置了账号默认配置', 'I set account defaults')}</label><p data-rule></p>` : ''}
      <p data-caveat hidden></p>
      <div class="duet-links">${line('compare?ids=open-notebook,note-gen', t('对照可选项和授权', 'Compare options and permissions'))}
      ${full ? '' : `<a class="line" data-work href="${url('apps/note-gen#install')}">${t('获取 NoteGen', 'Get NoteGen')}${I('right')}</a>`}
      <small>${t('只比对必需能力，不检测设备。模型须相容，应用分别授权。', 'Required capabilities only. No device scan. Check compatibility and allow each app separately.')}</small></div>
    </div>
    <script type="application/json" id="pair-info">${JSON.stringify(meta).replaceAll('<', '\\u003c')}</script></section>`
}
