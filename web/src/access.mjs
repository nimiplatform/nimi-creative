import { lang, read, t, caps, all, apps } from './data.mjs'
import { esc, join, line, link, I, img, thumb } from './view.mjs'
const reference = JSON.parse(read('content/model-options.json'))
const choices = (id) => reference.routes[id]
export const optionsLabel = (id) =>
  [...choices(id).models.map((x) => x.name), ...choices(id).providers].join(' ')
function routeLabels(id) {
  const { models, providers } = choices(id)
  const setup = caps[id].localSetup
  const localLabel = setup ? t('本地运行条件', 'Local setup') : models.length ? t('本地模型 ', 'Local models ') + models.length : ''
  const cloudLabel = providers.length ? t('云服务商 ', 'Providers ') + providers.length : ''
  return { localLabel, cloudLabel, summary: [localLabel, cloudLabel].filter(Boolean).join(' · ') }
}
export function chooseModels(id, hint) {
  const { localLabel, cloudLabel } = routeLabels(id)
  const summary = [hint || localLabel, cloudLabel].filter(Boolean).join(' · ')
  const label = t('运行条件', 'Requirements') + ' · ' + caps[id].name + ' · ' + summary
  return `<button class="line options-link" data-option="${id}" aria-label="${esc(label)}" aria-haspopup="dialog">${I(localLabel ? 'monitor' : 'cloud')}${esc(summary)}${I('right')}</button>`
}
export function routesPanel() {
  const body = Object.fromEntries(
    Object.keys(caps).map((id) => [
      id,
      {
        ...choices(id),
        ...routeLabels(id),
        setup: caps[id].localSetup,
        description: caps[id].body,
        hasApps: apps.some((app) => app.capabilities.includes(id)),
        title: caps[id].name,
      },
    ]),
  )
  return `<script id="routes-data" type="application/json">${JSON.stringify(body).replaceAll('<', '\\u003c')}</script>
 <dialog id="model-drawer" aria-labelledby="model-title">
 <div class="model-stripe"><span>${t('能力目录', 'Capabilities')}　/　<code></code></span><button class="circle" aria-label="${t('关闭', 'Close')}" data-model-close>${I('close')}</button></div>
 <div class="model-inside"><h2 id="model-title"></h2>
 <p class="model-description"></p>
 <p>${t('模型资料更新于', 'Model catalog dated')} ${reference.snapshot}${t('。目录条目不代表已安装，请在 Home 核对版本、硬件和用量要求。', '. Listings do not indicate installation. Check versions, hardware and usage limits in Home.')}</p>
 <div class="model-search"><div class="model-toggle"><button data-list="models">${t('本地模型', 'Local models')}</button><button data-list="providers">${t('云服务商', 'Providers')}</button></div>
 <label class="query">${I('search')}<input type="search" aria-label="${t('搜索名称', 'Search by name')}" placeholder="${t('搜索名称', 'Search by name')}"></label></div>
 <p class="model-hint"></p>
 <div class="model-lines" tabindex="0" role="list" aria-labelledby="model-title"></div><div class="model-count" role="status"></div>
 <div class="actions"><a class="line" data-model-apps>${t('查看关联应用', 'View linked apps')} ${I('right')}</a><a class="line" data-model-home>${t('查看 Home 配置示例', 'Preview setup in Home')} ${I('right')}</a>${line('help#model-cost', t('模型费用', 'Model costs'))}</div></div></dialog>`
}
export function permissions() {
  return `<section class="perm" id="permission"><div class="wrap">
 <header class="perm-heading"><div><span class="eyebrow">${t('权限示意 · 没有真实文件传输', 'Permissions walkthrough · No files sent')}</span>
 <h2>${t('谁能读到<br>这份论文？', 'Who can read <br>this paper?')}</h2></div>
 <p>${t('让翻译器读一份 PDF，给术语工具一个词。撤回其中一项，看看哪份结果还在，谁还能继续工作。', 'Give a translator one PDF and a glossary one word. Revoke either permission. See what remains and who can still work.')}</p></header>
 <div id="routing" class="permit-board">
 <div class="paper-dock"><div class="slip">
 <div class="slip-cap"><span>${t('个人书库', 'Private library')}</span><span>PDF　/　17</span></div>
 <div class="slip-title"><h3>${t('潮间带观察', 'Intertidal Notes')}</h3><span>${t('实地笔记 · 第 17 页', 'Field notebook · Page 17')}</span></div>
 <div class="slip-art">${img(all['apps/open-notebook'].hero, t('湿地观测手册插画', 'Wetland notebook illustration'))}</div>
 <p lang="en">As the tide fell, eleven <mark>pools</mark> appeared in the shallows.</p>
 <div class="translation" hidden><b>${t('已交付 · 译文', 'Delivered · Translation')}</b><p lang="zh-CN">退潮后，浅滩上出现了十一个小水池。</p></div>
 <div class="border-note">${t('其余书目、私人批注与对话均未分享。', 'Other books, personal notes and chats stay private.')}</div></div></div>
 <div class="permission-editor">
 <div class="permit-row"><div><b>${t('翻译器', 'Translator')}</b><small>${t('只读《潮间带观察》.pdf', 'Read Intertidal Notes.pdf only')}</small></div><span data-badge></span></div>
 <div class="route-toggle" role="group" aria-label="${t('推理位置', 'Run translation on')}"><button data-route="pc" aria-pressed="true">${I('monitor')} ${t('本机模型', 'Local model')}</button><button data-route="cloud" aria-pressed="false">${I('cloud')} ${t('云端服务', 'Cloud provider')}</button></div>
 <div class="scope-map"><span>PDF</span>${I('right')}<span>${t('Nimi 本地服务', 'Local Nimi service')}</span>${I('right')}<strong data-endpoint></strong></div>
 <div class="outcome" role="status"></div>
 <div class="actions"><button class="pill" data-grant></button><button class="line" data-deny>${t('拒绝', 'Decline')}</button></div>
 <div class="lexicon"><div class="permit-row"><div><b>${t('术语工具', 'Glossary')}</b><small>${t('只读选中的词 · pools', 'Selected word only · pools')}</small></div><span data-word-status></span></div>
 <p data-definition role="status"></p><button class="line" data-word></button></div>
 <button class="line" data-reset-flow>${I('refresh')}${t('重置示例', 'Reset example')}</button>
 </div></div>
 <div class="trace-note"><p>${t('示例结果已预写。真实协作需要各方实现相应操作并取得许可。撤回会阻止后续访问，无法取回已发送给第三方的材料。', 'The outputs are prewritten. Real collaboration requires compatible operations and consent. Revoking access stops future requests. It cannot recall material already delivered.')}</p>${line('trust#data', t('隐私与数据边界', 'Privacy & data boundaries'))}${line('help#exit-2', t('撤回权限帮助', 'Revoking permissions'))}</div>
 </div></section>`
}
