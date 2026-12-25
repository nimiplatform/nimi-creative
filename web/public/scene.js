const $ = (s) => document.querySelector(s),
  all = (s) => document.querySelectorAll(s)
const l = document.body.dataset.lang,
  t = (a, b) => (l === 'zh' ? a : b)
const map = JSON.parse($('#screen-map').textContent)
const reduce = matchMedia('(prefers-reduced-motion: reduce)'),
  narrow = matchMedia('(max-width:760px), (max-width:1050px) and (max-aspect-ratio:5/6)')
function scene() {
  const frame = $('.land'),
    button = $('.face'),
    tip = $('.tip'),
    shift = $('.shift')
  const [[x, y], [u, v], [s, sy]] = map.screen
  // Project local screen axes from the orthographic Blender camera, also on cropped phones.
  Object.assign(button.style, {
    left: x + '%',
    top: y + '%',
    width: u - x + '%',
    height: sy - y + '%',
    transform: 'matrix(1,' + ((v - y) * 0.52) / (u - x) + ',' + (s - x) / (0.52 * (sy - y)) + ',1,0,0)',
  })
  let hide = 0
  function hint(msg, left, top, timeout = 0) {
    clearTimeout(hide)
    tip.textContent = msg
    tip.style.left = Math.min(narrow.matches ? 89 : 92, Math.max(narrow.matches ? 53 : 10, left)) + '%'
    tip.style.top = top + '%'
    tip.classList.toggle('show', !!msg)
    if (timeout) hide = window.setTimeout(() => hint('', 0, 0), timeout)
  }
  const colors = ['#c2ff86', '#ffda6d', '#9cdeff', '#ffb3e6']
  let hue = 0,
    blink = false,
    smile = false,
    look = 0,
    top = 0,
    reset = 0
  const face = button.querySelector('svg')
  function expression() {
    const col = colors[hue]
    const dots = (arr, color = col) =>
      arr
        .map(
          ([x, y, w, h]) =>
            '<rect x="' +
            x +
            '" y="' +
            y +
            '" width="' +
            w +
            '" height="' +
            h +
            '" fill="' +
            color +
            '"/>',
        )
        .join('')
    const eyes = (x) =>
      smile
        ? [
            [x - 8, 67, 9, 12],
            [x, 56, 22, 13],
            [x + 20, 67, 10, 12],
          ]
        : blink
          ? [[x - 2, 73, 25, 8]]
          : [
              [x, 42, 20, 43],
              [x + 3, 38, 14, 50],
            ]
    face.innerHTML =
      '<g transform="translate(' +
      look +
      ' ' +
      top +
      ')">' +
      dots([
        ...eyes(88),
        ...eyes(192),
        [77, 100, 16, 14],
        [91, 113, 15, 12],
        [106, 125, 15, 10],
        [121, 133, 58, 11],
        [179, 125, 15, 10],
        [194, 113, 15, 12],
        [207, 100, 16, 14],
      ]) +
      dots(
        [
          [51, 90, 23, 11],
          [226, 90, 23, 11],
        ],
        '#ff9874',
      ) +
      '</g>'
  }
  expression()
  const coast = $('#coast')
  let visible = true
  new IntersectionObserver(([item]) => {
    visible = item.isIntersecting
    coast?.classList.toggle('is-paused', !item.isIntersecting)
  }).observe(frame)
  let raf = 0
  window.addEventListener(
    'pointermove',
    (e) => {
      if (!visible || e.pointerType === 'touch' || reduce.matches || raf) return
      raf = requestAnimationFrame(() => {
        const b = button.getBoundingClientRect()
        const dx = (e.clientX - b.left - b.width / 2) / b.width,
          dy = (e.clientY - b.top - b.height / 2) / b.height
        const nx = Math.round(Math.tanh(dx) * 16),
          ny = Math.round(Math.tanh(dy) * 10)
        if (look !== nx || top !== ny) {
          look = nx
          top = ny
          face.firstElementChild?.setAttribute('transform', 'translate(' + look + ' ' + top + ')')
        }
        raf = 0
      })
    },
    { passive: true },
  )
  setInterval(() => {
    if (!visible || document.hidden || reduce.matches) return
    blink = true
    expression()
    setTimeout(() => {
      blink = false
      expression()
    }, 145)
  }, 4520)
  function greet() {
    clearTimeout(reset)
    smile = true
    expression()
    reset = window.setTimeout(() => {
      smile = false
      expression()
    }, 1900)
  }
  const night = () => document.body.classList.contains('night')
  button.onclick = () => {
    greet()
    hint(
      night() ? t('晚安，明天见！', 'See you tomorrow!') : t('嗨，欢迎来玩！', 'Hello there!'),
      59,
      29,
      1900,
    )
  }
  shift.onclick = () => {
    hint('', 0, 0)
    document.body.classList.toggle('night')
    shift.setAttribute(
      'aria-label',
      night() ? t('切换到白天', 'Daylight') : t('切换到夜晚', 'Nightfall'),
    )
    shift.setAttribute('aria-pressed', String(night()))
    document
      .querySelector('meta[name=theme-color]')
      .setAttribute('content', night() ? '#151d48' : '#9fceff')
    greet()
  }
  const keyLinks = [
    ['discover', t('发现作品', 'Discover')],
    ['worlds/whalebone-post', t('鲸骨邮局', 'Whalebone Post')],
    ['characters/heguan', t('认识禾罐', 'Meet Heguan')],
    ['home', t('界面演示', 'Nimi Home UI tour')],
  ]
  keyLinks.forEach(([href, label], i) => {
    const a = document.createElement('a')
    a.href = '/' + l + '/' + href + '/'
    a.className = 'touch key'
    a.setAttribute('aria-label', label)
    a.style.left = map.keys[i][0] + '%'
    a.style.top = map.keys[i][1] + '%'
    frame.append(a)
  })
  const dial = $('.dial')
  dial.style.left = map.dial[0] + '%'
  dial.style.top = map.dial[1] + '%'
  dial.onclick = () => {
    hue = (hue + 1) % colors.length
    expression()
  }
  for (const a of all('.touch')) {
    const describe = () => {
      const f = frame.getBoundingClientRect(),
        b = a.getBoundingClientRect()
      const key = a.classList.contains('key')
      hint(
        a.getAttribute('aria-label'),
        (100 * (b.left + b.width / 2 - f.left)) / f.width,
        key ? 64 : (100 * (b.top - f.top)) / f.height,
      )
    }
    a.onmouseenter = describe
    a.onfocus = () => {
      if (a.matches(':focus-visible')) describe()
    }
    a.onmouseleave = a.onblur = () => hint('', 0, 0)
    a.addEventListener('click', () => hint('', 0, 0))
  }
}
function stars() {
  all('.stars').forEach((area) => {
    for (let i = 1; i <= 68; i++) {
      const spark = document.createElement('span')
      Object.assign(spark.style, {
        top: ((i * 71.315) % 99) + '%',
        left: ((i * 23.887) % 100) + '%',
        animationDelay: -i * 0.137 + 's',
      })
      area.append(spark)
    }
  })
}
scene()
stars()
