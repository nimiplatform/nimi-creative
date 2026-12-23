import { all, t, lang } from './data.mjs'
import { copy, img, line, I } from './view.mjs'

// The two counts are printed in Open Notebook’s first gallery image.
// Every observation period is a visitor-controlled hypothesis, not a release claim.
export function fieldnotes() {
  const a = all['apps/open-notebook']
  return `<article class="egrets" id="field">
 <div class="reed-bed">
    <span>01　/　Open Notebook</span>
    <div class="reed-photo">${img(a.hero, a.media.hero_banner.alt?.[lang] || a.name, '', true)}</div>
    <div><h2>${t('哪一岸更常见到白鹭？', 'Where do you spot more egrets?')}</h2>
    <p>${t('西岸记下 18 只，东岸记下 11 只。笔记里少了一个问题。两边各看了多久？', 'The west hide logged 18 birds. The east logged 11. One question is missing. How long did each observer stay?')}</p>
    ${line(a.path + '#tour', t('在发行画面里核对数字', 'Check the app gallery'))}</div>
 </div>
 <div class="sighting">
 <b>${t('假设东岸看了 10 分钟', 'Suppose the east observer stayed 10 minutes')}</b>
 <label for="west">${t('西岸呢？', 'Time at the west hide')}<output for="west"></output></label>
 <input type="range" min="10" max="40" step="5" value="10" id="west">
 <div class="times"><button data-duration="10">${t('一样久', 'Same time')}</button><button data-duration="30">${t('半小时', 'Half an hour')}</button></div>
 <div class="bird-data"><h3>${t('平均每十分钟记录数', 'Sightings per ten minutes')}</h3>
 <div>${t('西岸', 'West')}<span><i></i></span><strong>18</strong></div>
 <div>${t('东岸', 'East')}<span><i></i></span><strong>11</strong></div></div>
 <p aria-live="polite" data-observation></p>
 <small>${t('观察时长是本站的假设。记录频率还受视野、天气和重复计数影响。', 'The time periods are hypothetical. Visibility, weather and repeat sightings can affect the rates.')}</small>
 <div class="actions"><button class="pill" data-record aria-haspopup="dialog">${t('把记录带进试玩', 'Take notes in the demo')}${I('right')}</button>${copy(t('分享这次试算', 'Share scenario'), 'field')}</div>
 <small>${t('仅将这组数字和假设放进本站的 Open Notebook 样例。可继续写、下载 Markdown。', 'Copy these counts and assumptions into this site’s Open Notebook sample. Edit and export Markdown.')}</small>
 </div></article>`
}
