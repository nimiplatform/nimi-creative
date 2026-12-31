import { t, docs, all } from './data.mjs'
import { join, line, I, img, thumb } from './view.mjs'
export function modelChoice() {
  const pair = [all['apps/open-notebook'], all['apps/note-gen']]
  const options = (items, name) =>
    `<div class="mode-set" role="group" aria-label="${name}">${join(items, ([key, title], i) => `<button type="button" data-compute="${key}" aria-pressed="${!i}">${title}</button>`)}</div>`
  const local = t('本机', 'Local'),
    cloud = t('云端', 'Cloud')
  return `<section id="switch" class="wrap block">
 <div class="decision"><div><span class="eyebrow">${t('模型选择示例 · 不调用模型', 'Model choices · Simulation')}</span><h2>${t('换个模型，<br>书还在吗？', 'A different model.<br>The same notebook?')}</h2>
 <p>${t('试着为两款应用规划运行位置。先让 NoteGen 单独留在本机，再把另一款改为云端。比较两次请求的去向。', 'Plan where two apps should run. Set NoteGen to local, then try a cloud route for the other app. Where would each request go?')}</p>
 <div class="actions">${line(docs + 'guide/models', t('配置模型', 'Set up a model'))}${line('capabilities#text.generate', t('查文字模型', 'Text models'))}</div></div>
 <div class="decision-sheet"><header><b>${I('monitor')}${t('共同方案', 'Shared plan')}</b>${options(
   [
     ['local', local],
     ['cloud', cloud],
   ],
   t('主电脑文字模型', 'Computer text model'),
 )}</header>
 ${join(
   pair,
   (
     a,
     i,
   ) => `<div class="computer-row"><div><a href="/${t('zh', 'en')}/${a.path}/">${img(thumb(a.icon))}${a.name} ${I('right')}</a>${
     i
       ? options(
           [
             ['auto', t('跟随方案', 'Use plan')],
             ['local', local],
             ['cloud', cloud],
           ],
           'NoteGen',
         )
       : `<small>${t('跟随方案', 'Uses plan')}</small>`
   }</div>
 <p data-computation></p></div>`,
 )}
 <div class="route-result" role="status"></div><button type="button" data-route-clear class="line">${I('refresh')}${t('重置示例', 'Reset example')}</button>
 </div></div>
 <div class="actions after-switch">${line('home#reuse', t('比较两款软件', 'Check another pair'))}${line('works/paper-plane#yearbook', t('亲手改一页校样，再停掉云端', 'Edit a page, then disconnect'))}${line('trust#continuity', t('换了工具，什么会留下？', 'What will I keep?'))}${line(docs + 'guide/continue#model', t('更换前要做什么', 'Before you switch'))}</div>
 <p class="decision-note">${t('本页只比较方案。在 Home，账号默认配置可以填入相容的空项，改它不会覆盖应用已保存的选择。换文字模型不会替你搬运文稿，生成结果可能变化。换向量模型还可能要重建索引。', 'This is a planning exercise. In Home, account defaults can fill compatible empty model settings. Changing them leaves saved app settings in place. A model change can alter answers without moving your documents. Changing an embedding model can require a new index.')}</p></section>`
}
