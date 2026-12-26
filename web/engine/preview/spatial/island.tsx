import { useEffect, useRef, useState } from 'react'
import { Plus, Minus, RotateCcw, Sun, Moon } from 'lucide-react'
import type { T } from './index'
import type { createIsland } from './scene'

export function Island({ t }: { t: T }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const controller = useRef<ReturnType<typeof createIsland>>(null)
  const [scene, setScene] = useState<'loading' | 'ready' | 'photos'>('loading')
  const [preset, setPreset] = useState(0)
  const [dark, setDark] = useState(false)
  const presets = [t('全景', 'Island'), t('灯塔', 'Lighthouse'), t('俯瞰', 'Aerial')]
  function show(index: number) {
    controller.current?.view(index)
    setPreset(index)
  }

  useEffect(() => {
    const target = canvas.current!
    let active = true
    if (!window.WebGL2RenderingContext || !target.getContext('webgl2', { antialias: true })) {
      setScene('photos')
      return
    }
    function fallback() {
      if (active) {
        active = false
        controller.current?.dispose()
        controller.current = null
        setScene('photos')
        setPreset(0)
      }
    }
    target.addEventListener('webglcontextlost', fallback)
    import('./scene')
      .then(({ createIsland }) => {
        if (!active) return
        controller.current = createIsland(target, () => setPreset(-1))
        setScene('ready')
      })
      .catch(fallback)
    return () => {
      active = false
      target.removeEventListener('webglcontextlost', fallback)
      controller.current?.dispose()
      controller.current = null
    }
  }, [])

  const hint = t('拖动旋转 · 滚轮或双指缩放', 'Drag to orbit · Scroll or pinch to zoom')
  const reset = t('重置视角', 'Reset view')
  const zoomIn = t('放大', 'Zoom in')
  const zoomOut = t('缩小', 'Zoom out')
  return (
    <div className="spatial spatial-world">
      <div className="spatial-field">
        {scene === 'photos' ? (
          <picture>
            <source
              media="(max-aspect-ratio: 1/1)"
              srcSet={'/lab/spatial/view-tall-' + preset + '.jpg'}
            />
            <img
              className="spatial-still"
              src={'/lab/spatial/view-' + preset + '.jpg'}
              alt={presets[preset]}
            />
          </picture>
        ) : (
          <canvas
            ref={canvas}
            aria-label={hint}
            tabIndex={0}
            onKeyDown={(e) => {
              if (controller.current?.key(e.key)) e.preventDefault()
            }}
          />
        )}
        <span className="spatial-source">{t('灯塔岛 · 程序建模', 'Island · Procedural model')}</span>
        {scene === 'ready' && (
          <div className="spatial-zoom">
            <button
              type="button"
              aria-label={dark ? t('切到黄昏', 'Show sunset') : t('切到夜景', 'Show night')}
              title={dark ? t('黄昏', 'Sunset') : t('夜景', 'Night')}
              onClick={() => {
                controller.current?.twilight(!dark)
                setDark(!dark)
              }}
            >
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button
              type="button"
              aria-label={zoomIn}
              title={zoomIn}
              onClick={() => controller.current?.zoom(0.8)}
            >
              <Plus size={18} />
            </button>
            <button
              type="button"
              aria-label={zoomOut}
              title={zoomOut}
              onClick={() => controller.current?.zoom(1.25)}
            >
              <Minus size={18} />
            </button>
            <button type="button" aria-label={reset} title={reset} onClick={() => show(0)}>
              <RotateCcw size={16} />
            </button>
          </div>
        )}
      </div>
      <div className="spatial-bar">
        <output className="spatial-hint">
          {scene === 'ready'
            ? hint
            : scene === 'photos'
              ? t('静态预览 · 可切换机位', 'Still preview · Switch views')
              : t('正在载入场景…', 'Loading the island…')}
        </output>
        <div className="spatial-modes" role="group" aria-label={t('机位', 'Views')}>
          {presets.map((label, index) => (
            <button
              key={label}
              type="button"
              aria-pressed={preset === index}
              disabled={scene === 'loading'}
              onClick={() => show(index)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
