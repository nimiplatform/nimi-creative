import { apps, caps, curatedApps, t, url, docs } from './data.mjs'
import { esc, pill, thumb, img, line, join, copy, I } from './view.mjs'

// Only desktop declarations. Web slots can have different roles, versions and access rules.
export function reuse() {
  const list = curatedApps(apps.filter((a) => a.pc_targets.length)).map((a) => ({
    id: a.id,
    name: a.name,
    sensitiveAdult: a.sensitiveAdult,
    icon: thumb(a.icon),
    version: a.technical.version,
    platforms: a.platforms,
    separate: a.technical?.safety_profile?.data_practices?.third_party_account === 'required',
    need: [
      ...new Set(a.technical.ai_slots.filter((s) => s.required).map((s) => s.capability_contract)),
    ],
  }))
  const one = list.find((a) => a.id === 'open-notebook')
  const two = list.find((a) => a.id === 'note-gen')
  if (!one || !two) return ''
  const app = (a, i) => `<div class="duet-slot">
    <a data-title href="${url('apps/' + a.id)}">${img(a.icon)}<span>${esc(a.name)}</span>${I('right')}</a>
    <label class="change-app"><span>${t('换一个', 'Change')}${I('down')}</span><select aria-label="${i ? t('第二款桌面应用', 'Second desktop app') : t('第一款桌面应用', 'First desktop app')}">${join(list, (b) => `<option value="${b.id}" ${b === a ? 'selected' : ''}>${esc(b.name)}${b.sensitiveAdult ? ' (18+)' : ''}</option>`)}</select></label>
    <small>v${a.version}</small></div>`
  const meta = {
    list,
    names: Object.fromEntries(
      [...new Set(list.flatMap((a) => a.need))].map((k) => [k, caps[k]?.name || k]),
    ),
  }
  return `<section class="wrap duet block" id="reuse" data-kind="all">
    <div class="duet-intro"><span class="eyebrow">Nimi Home　/　${t('共用模型', 'Shared models')}</span>
    <h2>${t('装第二款软件，<br>还要重新配模型吗？', 'Will your next app need a new model?')}</h2>
    <p>${t('任选两款桌面应用，看看配好第一款的模型后，打开第二款还能省下哪些重复准备。', 'Pick two desktop apps to see which models carry over once the first app is ready.')}</p>
    <p>${t('同一台电脑上，相容的本地模型不用重复下载；已经连好的云端服务也能直接选用，不用再到处填密钥。', 'Compatible local models stay ready without a second download, and existing cloud connections can be reused without retyping keys.')}</p>
    <div class="actions">${pill('download?app=open-notebook&next=note-gen', t('下载 Nimi Home', 'Download Nimi Home'), 'download')}
    ${copy(t('复制这组选择', 'Copy this pair'), 'reuse')}</div>
    ${line(docs + 'guide/second-app', t('读书和写笔记的完整练习', 'Reading and writing tutorial'))}</div>
    <div class="duet-pad">
      <p data-unlisted hidden role="status"></p>
      <div class="duet-head"><b>${t('看看两款软件怎样共用模型', 'See how two apps share a model')}</b>${img('/art/plug.webp')}</div>
      <div class="duet-pair">${app(one, 0)}<div class="duet-wire" aria-hidden="true">${I('plus')}</div>${app(two, 1)}</div>
      <div class="duet-result" role="status" aria-atomic="true"><b data-shared>${t('两款都用得上文本生成', 'Both use text generation')}</b><p data-extra>${t('写笔记没有新增的必需能力。文稿由你自己复制。', 'No extra required capability for writing. You choose what to copy.')}</p></div>
      <label class="duet-toggle"><input type="checkbox">${t('我设置了账号默认配置', 'I set account defaults')}</label><p data-rule></p>
      <p data-caveat hidden></p>
      <div class="duet-links">${line('compare?ids=open-notebook,note-gen', t('对照可选项和授权', 'Compare options and permissions'))}
      <small>${t('只比对必需能力，不检测设备。模型须相容，应用分别授权。', 'Required capabilities only. No device scan. Check compatibility and allow each app separately.')}</small></div>
    </div>
    <script type="application/json" id="pair-info">${JSON.stringify(meta).replaceAll('<', '\\u003c')}</script></section>`
}
