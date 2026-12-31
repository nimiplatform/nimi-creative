import { useLayoutEffect, useRef } from 'react'

// The top 60 pixels are revealed by the camera pan. Trace the ridge and radio
// mast in the original painting's coordinates to keep them in the foreground.
const skyline = `M0 -60H960V69L956 70 949 80 940 76 934 64 925 59 914 38 910 35
  892 50 884 53 873 78 856 82 843 69 828 80 815 74 800 72 789 78 782 77 771 84
  760 85 752 88 752 70Q749 66 746 70L745 31 741 29 741 9 738 9 738 29 732 30
  731 46Q720 29 721 51T731 54L730 79Q722 72 722 84T730 88L730 93
  711 91 701 95 690 83 684 83 673 74 664 65 651 75 639 91 624 89 614 90
  599 83 576 94 568 91 556 94 540 89 513 98 484 98 467 100 438 98 405 101
  374 94 361 100 345 96 327 99 304 94 290 88 273 87 252 82 236 85 218 92
  186 89 172 85 155 90 123 86 87 94 69 89 40 86 22 78 0 84Z`

// A single ray has a fine, bright lower edge and a long, fading upper tail.
function ray(colors: string[]) {
  const strip = document.createElement('canvas')
  strip.width = 1
  strip.height = 160
  const ctx = strip.getContext('2d')!
  const light = ctx.createLinearGradient(0, 0, 0, strip.height)
  const stops = [0, 0.27, 0.53, 0.72, 0.81, 0.84, 0.9, 1]
  stops.forEach((stop, i) => light.addColorStop(stop, colors[i]!))
  ctx.fillStyle = light
  ctx.fillRect(0, 0, 1, strip.height)
  return strip
}

function skyRenderer(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  const green = ray([
    '#4639ff00',
    '#a466ff45',
    '#258cd436',
    '#08ef989c',
    '#52ff9cf5',
    '#49ffa489',
    '#20fbbf20',
    '#20fbbf00',
  ])
  const violet = ray([
    '#6266ea00',
    '#514afa26',
    '#8067ff5c',
    '#ca74ff94',
    '#da91ffca',
    '#8883ff72',
    '#5e94fc1a',
    '#5e94fc00',
  ])
  const night = ctx.createLinearGradient(0, 0, 0, canvas.height)
  night.addColorStop(0, '#06112c')
  night.addColorStop(0.6, '#0c2049')
  night.addColorStop(1, '#395f88')
  const stars = Array.from({ length: 150 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    size: 0.45 + Math.random() ** 3 * 1.3,
  }))
  const horizon = new Path2D(skyline)

  function curtain(strip: HTMLCanvasElement, time: number, far: boolean) {
    const drift = time * (far ? -0.12 : 0.16)
    const tilt = far ? -0.1 : 0.16
    ctx.setTransform(1, 0, tilt, 1, 0, 0)
    let previousX = -80
    for (let u = -80; u < 1040; u++) {
      const bend = u * (far ? 0.009 : 0.011) - drift + (far ? 3.9 : 0)
      const fold = u * (far ? 0.019 : 0.026) - 1.6 * drift + 0.8 * Math.sin(bend)
      const x = u + 21 * Math.sin(fold)
      const y =
        (far ? 79 : 101) +
        (far ? 22 : 26) * Math.sin(bend) +
        12 * Math.cos(fold) +
        5 * Math.sin(u * 0.044 - drift) -
        0.00014 * (u - 420) ** 2
      const rays = 0.55 + 0.25 * Math.sin(u * 0.23 - time) + 0.2 * Math.sin(u * 0.71 + fold)
      const height = (far ? 82 : 126) + 24 * Math.sin(bend * 1.6) + 25 * rays
      // Dim tightly packed rays at the folds so they don't burn into white streaks.
      const spacing = 0.42 + 0.58 * (x - previousX)
      const power = (0.76 + 0.24 * Math.cos(fold + 0.5 * time)) * (0.42 + 0.58 * rays)
      ctx.globalAlpha = (far ? 0.15 : 0.29) * power * spacing
      ctx.drawImage(strip, x - tilt * y, y - 0.81 * height, 4.5, height)
      previousX = x
    }
  }

  return (time: number) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.save()
    ctx.translate(0, 60)
    ctx.clip(horizon)
    ctx.resetTransform()
    ctx.fillStyle = night
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#dbecff'
    for (const star of stars) {
      ctx.globalAlpha = 0.63 + 0.24 * Math.sin(star.x + time)
      ctx.fillRect(star.x, star.y, star.size, star.size)
    }
    ctx.globalCompositeOperation = 'lighter'
    curtain(violet, time, true)
    curtain(green, time, false)
    ctx.restore()
  }
}

export function PolarAurora({ active, paused }: { active: boolean; paused: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const elapsed = useRef(0)
  const draw = useRef<ReturnType<typeof skyRenderer> | null>(null)
  useLayoutEffect(() => {
    if (!active) return
    if (!draw.current) {
      draw.current = skyRenderer(canvas.current!)
      draw.current(elapsed.current)
    }
    const render = draw.current
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let last = performance.now()
    function tick(now: number) {
      if (now - last >= 1000 / 30 - 1) {
        elapsed.current += Math.min(now - last, 100) / 1000
        last = now
        render(elapsed.current)
      }
      frame = requestAnimationFrame(tick)
    }
    function sync() {
      cancelAnimationFrame(frame)
      if (!paused && !motion.matches) {
        last = performance.now()
        frame = requestAnimationFrame(tick)
      }
    }
    sync()
    motion.addEventListener('change', sync)
    return () => {
      cancelAnimationFrame(frame)
      motion.removeEventListener('change', sync)
    }
  }, [active, paused])
  return <canvas className="polar-aurora" ref={canvas} width="960" height="162" aria-hidden="true" />
}
