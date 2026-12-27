import { I } from './icons.js'
const $ = (q) => document.querySelector(q)
const t = (a, b) => (document.body.dataset.lang === 'zh' ? a : b)
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const worlds = JSON.parse($('#atlas-data').textContent)
const strip = $('.reel-strip'),
  main = $('.world-reel .feature'),
  seek = $('#atlas-seek'),
  cast = $('.reel-cast'),
  audio = $('.world-reel audio')
let active = -1,
  voice,
  first,
  drag,
  ignore = false,
  turn = 0
const wrap = (i) => (i + worlds.length) % worlds.length
const num = (n) => String(n).padStart(2, '0')
function stop() {
  ++turn
  audio.pause()
  $('[data-audio-status]').textContent = ''
  if (voice) voice.setAttribute('aria-pressed', 'false')
  voice = null
}
function player(person) {
  const fragment = document.createElement('div')
  const link = document.createElement('a')
  const image = document.createElement('img')
  image.src = person.image
  image.alt = ''
  image.width = 44
  image.height = 44
  link.href = person.url
  link.append(image, person.name)
  fragment.append(link)
  if (person.voice) {
    const b = document.createElement('button')
    b.type = 'button'
    b.setAttribute('aria-pressed', 'false')
    b.setAttribute('aria-label', t('试听 ', 'Play voice of ') + person.name)
    b.innerHTML = I('volume') + I('pause')
    b.onclick = async () => {
      const same = voice === b
      stop()
      if (same) return
      const token = turn
      voice = b
      audio.src = person.voice
      try {
        await audio.play()
        if (token === turn) {
          b.setAttribute('aria-pressed', 'true')
          $('[data-audio-status]').textContent = t('正在试听 ', 'Playing ') + person.name
        }
      } catch {
        if (token === turn) {
          stop()
          $('#notice').textContent = t('样音暂时无法播放', 'Voice unavailable')
          setTimeout(() => ($('#notice').textContent = ''), 2400)
        }
      }
    }
    fragment.append(b)
  }
  return fragment
}
audio.onended = stop
window.addEventListener('pagehide', stop)
function paint(i, save = true) {
  const n = wrap(i)
  if (n === active) return
  stop()
  const w = worlds[n]
  const prior = active
  active = n
  const anchor = main.querySelector('a')
  anchor.href = w.url
  anchor.querySelector('img').src = w.image
  anchor.querySelector('.reel-cover span').textContent = w.tag
  anchor.querySelector('h2').textContent = w.name
  anchor.querySelector('p').textContent = w.line
  cast.replaceChildren(...w.cast.map(player))
  for (const b of strip.querySelectorAll('[data-dir]')) {
    const next = worlds[wrap(n + Number(b.dataset.dir))]
    b.querySelector('img').src = next.card
    b.setAttribute(
      'aria-label',
      (Number(b.dataset.dir) > 0 ? t('下一个', 'Next') : t('上一个', 'Previous')) + ' · ' + next.name,
    )
  }
  seek.value = String(n + 1)
  seek.style.setProperty('--progress', (n / Math.max(1, worlds.length - 1)) * 100 + '%')
  seek.setAttribute('aria-valuetext', w.name)
  $('.scrub output').textContent = num(n + 1) + ' / ' + num(worlds.length)
  if (save) {
    const u = new URL(location.href)
    u.searchParams.delete('frame')
    u.searchParams.set('world', w.id)
    history.replaceState(history.state, '', u)
    document.dispatchEvent(new Event('publicContext'))
    if (!reducedMotion()) {
      const direction = n === wrap(prior - 1) ? -1 : 1
      main.getAnimations().forEach((a) => a.cancel())
      main.animate(
        [
          { transform: 'translateX(' + direction * 34 + 'px) scale(.973)', opacity: 0.72 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 310, easing: 'cubic-bezier(.15,.75,.15,1)' },
      )
      for (const img of strip.querySelectorAll('.nearby img')) {
        img.getAnimations().forEach((a) => a.cancel())
        img.animate([{ opacity: 0.48 }, { opacity: 1 }], {
          duration: 240,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        })
      }
      ;[...cast.children].forEach((item, idx) => {
        item.animate(
          [
            { opacity: 0, transform: 'translateY(6px)' },
            { opacity: 1, transform: 'none' },
          ],
          {
            duration: 220,
            delay: idx * 35,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            fill: 'backwards',
          },
        )
      })
    }
  }
}
const initial = new URL(location.href)
const known = worlds.findIndex((w) => w.id === initial.searchParams.get('world'))
const frame = Number(initial.searchParams.get('frame'))
paint(
  known >= 0 ? known : Number.isInteger(frame) && frame > 0 && frame <= worlds.length ? frame - 1 : 0,
  false,
)
strip
  .querySelectorAll('[data-dir]')
  .forEach((b) => (b.onclick = () => paint(active + Number(b.dataset.dir))))
seek.oninput = () => paint(Number(seek.value) - 1)
strip.addEventListener('keydown', (e) => {
  const dx = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
  if (dx) {
    e.preventDefault()
    paint(active + dx)
  }
})
strip.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return
  ignore = false
  drag = null
  first = { x: e.clientX, y: e.clientY, t: e.timeStamp }
}
strip.onpointermove = (e) => {
  if (!first || !e.isPrimary) return
  const x = e.clientX - first.x,
    y = e.clientY - first.y
  if (!drag) {
    if (Math.max(Math.abs(x), Math.abs(y)) < 9) return
    if (Math.abs(y) > Math.abs(x)) {
      first = null
      return
    }
    strip.setPointerCapture(e.pointerId)
    strip.classList.add('is-dragging')
  }
  const velocity = (e.clientX - (drag?.x ?? first.x)) / Math.max(1, e.timeStamp - (drag?.t ?? first.t))
  drag = { x: e.clientX, t: e.timeStamp, velocity }
  strip.style.setProperty('--swipe', Math.max(-110, Math.min(110, x * 0.42)) + 'px')
}
function end(snap = true) {
  first = drag = null
  if (snap) {
    strip.classList.remove('is-dragging')
    strip.style.removeProperty('--swipe')
  } else {
    strip.style.removeProperty('--swipe')
    void strip.offsetWidth
    strip.classList.remove('is-dragging')
  }
}
strip.onpointercancel = () => end()
strip.onlostpointercapture = () => end()
strip.onpointerup = (e) => {
  if (!first || !drag) return end()
  const dx = e.clientX - first.x
  const flick =
    e.timeStamp - drag.t < 85 &&
    Math.abs(drag.velocity) > 0.46 &&
    Math.sign(dx) === Math.sign(drag.velocity)
  const advance =
    Math.abs(dx) > Math.min(92, strip.clientWidth * 0.14) || (Math.abs(dx) > 20 && flick)
  ignore = true
  setTimeout(() => (ignore = false), 350)
  if (advance) {
    end(false)
    paint(active + (dx > 0 ? -1 : 1))
  } else {
    end(true)
  }
}
strip.addEventListener(
  'click',
  (e) => {
    if (ignore && e.detail) {
      e.preventDefault()
      e.stopPropagation()
      ignore = false
    }
  },
  true,
)
