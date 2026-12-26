import { Sun } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import type { T } from './index'

type Point = { x: number; y: number }

async function loadMaterial(name: string) {
  const image = new Image()
  image.src = '/lab/spatial/brick-' + name + '.jpg'
  await image.decode()
  return image
}

// A front-facing plane. Sample the OpenGL tangent-space normal at the same
// texel as the albedo, with positive Y going up. Relight even without WebGL.
function illuminate(
  result: ImageData,
  image: ImageData,
  normals: ImageData,
  light: Point,
  depth: number,
) {
  const { width, height, data } = result
  const nx = normals.data
  const base = image.data
  const scale = 1 / Math.max(width, height)
  const z = 0.16
  let i = 0
  for (let y = 0; y < height; y++) {
    const ly = (y - light.y * height) * scale
    for (let x = 0; x < width; x++) {
      const lx = (light.x * width - x) * scale
      const a = (nx[i]! - 127.5) * depth
      const b = (nx[i + 1]! - 127.5) * depth
      const c = nx[i + 2]! - 127.5
      const distance2 = lx * lx + ly * ly + z * z
      const lambert = Math.max(
        0,
        (a * lx + b * ly + c * z) / Math.sqrt(distance2 * (a * a + b * b + c * c)),
      )
      const sun = (2.2 * lambert) / (1 + 4.3 * distance2)
      // Approximate linear-light mixing of a cool fill and a warm point light.
      data[i] = base[i]! * Math.sqrt(0.079 + sun)
      data[i + 1] = base[i + 1]! * Math.sqrt(0.104 + 0.85 * sun)
      data[i + 2] = base[i + 2]! * Math.sqrt(0.154 + 0.66 * sun)
      data[i + 3] = 255
      i += 4
    }
  }
}

function prepare(canvas: HTMLCanvasElement, diffuse: HTMLImageElement, normal: HTMLImageElement) {
  const { clientWidth, clientHeight } = canvas
  const ratio = Math.min(1.6, 1024 / Math.max(clientWidth, clientHeight))
  const w = (canvas.width = Math.round(clientWidth * ratio))
  const h = (canvas.height = Math.round(clientHeight * ratio))
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  const size = Math.max(w, h)
  function read(image: HTMLImageElement) {
    ctx.drawImage(image, (w - size) / 2, (h - size) / 2, size, size)
    return ctx.getImageData(0, 0, w, h)
  }
  const image = read(diffuse)
  const normals = read(normal)
  const result = ctx.createImageData(w, h)
  return (mode: string, light: Point, depth: number) => {
    if (mode === 'lit') illuminate(result, image, normals, light, depth)
    ctx.putImageData(mode === 'lit' ? result : mode === 'normal' ? normals : image, 0, 0)
  }
}

export function Material({ t }: { t: T }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [paint, setPaint] = useState<ReturnType<typeof prepare>>()
  const [failed, setFailed] = useState(false)
  const [mode, setMode] = useState('lit')
  const [depth, setDepth] = useState(1.4)
  const [light, setLight] = useState({ x: 0.32, y: 0.36 })
  const lit = mode === 'lit'
  const modes = {
    source: t('原图', 'Original'),
    normal: t('法线贴图', 'Normal map'),
    lit: t('移动光源', 'Relight'),
  }

  useEffect(() => {
    let active = true
    const target = canvas.current!
    let observer: ResizeObserver | undefined
    Promise.all([loadMaterial('diff'), loadMaterial('nor_gl')]).then(
      ([diffuse, normal]) => {
        if (!active) return
        observer = new ResizeObserver(() => {
          if (!target.clientWidth || !target.clientHeight) return
          const paint = prepare(target, diffuse, normal)
          setPaint(() => paint)
        })
        observer.observe(target)
      },
      () => {
        if (active) setFailed(true)
      },
    )
    return () => {
      active = false
      observer?.disconnect()
    }
  }, [])

  useEffect(() => {
    if (!paint) return
    const id = requestAnimationFrame(() => paint(mode, light, depth))
    return () => cancelAnimationFrame(id)
  }, [paint, mode, light, depth])

  function place(x: number, y: number) {
    const clamp = (n: number) => Math.max(0, Math.min(n, 1))
    setLight({ x: clamp(x), y: clamp(y) })
  }
  function move(event: PointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    place((event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height)
  }
  const hint = t('在墙上拖动光源，或用方向键移动', 'Drag the light or use arrow keys')
  return (
    <div className="spatial spatial-material">
      <div className="spatial-field">
        <canvas
          ref={canvas}
          data-lit={lit}
          aria-label={lit ? hint : mode === 'normal' ? modes.normal : modes.source}
          tabIndex={lit ? 0 : -1}
          onPointerDown={(e) => {
            if (!lit) return
            e.currentTarget.setPointerCapture(e.pointerId)
            move(e)
          }}
          onPointerMove={(e) => {
            if (lit && e.currentTarget.hasPointerCapture(e.pointerId)) move(e)
          }}
          onKeyDown={(e) => {
            if (!lit || !e.key.startsWith('Arrow')) return
            e.preventDefault()
            const dx = e.key === 'ArrowLeft' ? -0.05 : e.key === 'ArrowRight' ? 0.05 : 0
            const dy = e.key === 'ArrowUp' ? -0.05 : e.key === 'ArrowDown' ? 0.05 : 0
            place(light.x + dx, light.y + dy)
          }}
        />
        {lit && paint && (
          <span
            className="spatial-light"
            aria-hidden="true"
            style={{ left: light.x * 100 + '%', top: light.y * 100 + '%' }}
          >
            <Sun size={19} />
          </span>
        )}
        <span className="spatial-source">{t('配套材质', 'Sample maps')} · Poly Haven CC0</span>
        <output className="spatial-hint">
          {failed
            ? t('砖墙材质加载失败', 'Could not load the brick textures')
            : !paint
              ? t('正在载入纹理…', 'Loading textures…')
              : lit
                ? hint
                : mode === 'normal'
                  ? t('OpenGL 法线图 · 颜色记录表面朝向', 'OpenGL normals · Color encodes direction')
                  : t('砖墙的颜色，尚未打光', 'Brick color before lighting')}
        </output>
      </div>
      <div className="spatial-bar">
        <div role="group" className="spatial-modes" aria-label={t('材质预览', 'Material views')}>
          {Object.entries(modes).map(([key, label]) => (
            <button key={key} type="button" aria-pressed={mode === key} onClick={() => setMode(key)}>
              {label}
            </button>
          ))}
        </div>
        <label className="spatial-strength">
          {t('凹凸强度', 'Relief')}
          <input
            type="range"
            min="0"
            max="3"
            step=".1"
            value={depth}
            onChange={(e) => {
              setMode('lit')
              setDepth(e.target.valueAsNumber)
            }}
          />
          <span>{depth.toFixed(1)}×</span>
        </label>
      </div>
    </div>
  )
}
