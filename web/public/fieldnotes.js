const zh = document.body.dataset.lang === 'zh',
  t = (a, b) => (zh ? a : b)
const wrap = document.querySelector('#field')
const slider = wrap.querySelector('#west'),
  output = wrap.querySelector('output')
const chart = wrap.querySelector('.bird-data')
const caption = wrap.querySelector('[data-observation]')
const presets = wrap.querySelectorAll('[data-duration]')
const scenario = new URL(location.href)
const minutes = Number(scenario.searchParams.get('west'))
if (minutes >= 10 && minutes <= 40 && minutes % 5 === 0) slider.value = String(minutes)
let record
function measure(save = false) {
  const n = Number(slider.value)
  slider.style.setProperty('--progress', ((n - slider.min) / (slider.max - slider.min)) * 100 + '%')
  const west = 180 / n
  const rate = Number(west.toFixed(1))
  output.textContent = n + t(' 分钟', ' min')
  slider.setAttribute('aria-valuetext', output.textContent)
  presets.forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.duration) === n))
  const bars = chart.querySelectorAll('i')
  for (const bar of bars) bar.style.removeProperty('width')
  bars[0].style.transform = 'scaleX(' + 10 / n + ')'
  bars[1].style.transform = 'scaleX(' + 11 / 18 + ')'
  chart.querySelector('strong').textContent = rate
  wrap.classList.toggle('is-flipped', west <= 11)
  caption.textContent =
    west > 11
      ? t(
          '按这个时长，西岸记录得更频繁。试试把西岸拉到半小时。',
          'The west has more sightings per minute. Try half an hour there.',
        )
      : t(
          '顺序反过来了。西岸总数更多，东岸却记得更频繁。',
          'The order flips. The west recorded more birds, but the east had more sightings per minute.',
        )
  record = [
    t('# 日出时的白鹭', '# Egrets at sunrise'),
    t('图中记录，西岸 18 只，东岸 11 只。', 'Recorded counts — west 18, east 11.'),
    t(
      '试算假设，西岸观察 ' + n + ' 分钟，东岸观察 10 分钟。',
      'Assumed duration — west ' + n + ' min, east 10 min.',
    ),
    t(
      '每十分钟平均记录，西岸 ' + rate + '，东岸 11。',
      'Sightings per ten minutes — west ' + rate + ', east 11.',
    ),
    t(
      '观察时长为假设，频率不能直接代表实际种群数量。',
      'Time periods are hypothetical. Sighting rates cannot tell us population size.',
    ),
    t(
      '数字出处 · Open Notebook 的第一幅发行画面',
      'Count source · First image in the Open Notebook release gallery',
    ),
  ].join('\n\n')
  if (save) {
    const loc = new URL(location.href)
    loc.searchParams.set('west', slider.value)
    loc.hash = 'field'
    history.replaceState(history.state, '', loc)
    document.dispatchEvent(new Event('previewState'))
  }
}
measure()
slider.oninput = () => measure(true)
presets.forEach(
  (b) =>
    (b.onclick = () => {
      slider.value = b.dataset.duration
      measure(true)
    }),
)
