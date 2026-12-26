import { useEffect, useRef, useState } from 'react'
import { Download, Grid2x2, Move3D, Pause, Play, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react'
import { openViewer, type Capture } from './viewer'
import './face.css'

const clipURL = '/lab/face/performance'
const neutral = { smile: 0, blink: 0, jaw: 0, gaze: 0 }
type Track = {
  timeBase: { num: number; den: number }
  durationTicks: number
  frames: Capture[]
}

type Props = { sample: string; locale: 'zh' | 'en' }

export default function Face({ sample, locale }: Props) {
  const t = (zh: string, en: string) => (locale === 'zh' ? zh : en)
  const tracking = sample === 'vision.face_track'
  const canvas = useRef<HTMLCanvasElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const [viewer, setViewer] = useState<Awaited<ReturnType<typeof openViewer>>>()
  const [track, setTrack] = useState<Track>()
  const [frame, setFrame] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [wire, setWire] = useState(false)
  const [view, setView] = useState(0)
  const [expression, setExpression] = useState(neutral)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    async function load() {
      const player = await openViewer(canvas.current!, tracking, signal)
      setViewer(player)
      if (tracking) {
        const response = await fetch(clipURL + '.json', { signal })
        if (!response.ok) throw new Error(response.statusText)
        setTrack(await response.json())
      }
    }
    load().catch(() => {
      if (!signal.aborted) setFailed(true)
    })
    return () => controller.abort()
  }, [tracking])

  useEffect(() => {
    viewer?.pose?.(track ? track.frames[frame]! : expression, wire)
  }, [expression, frame, track, viewer, wire])

  // Match each presented video frame to its original motion sample, including paused seeks.
  useEffect(() => {
    const media = video.current
    if (!media || !track) return
    const { num, den } = track.timeBase
    const { frames } = track
    function sync(seconds: number) {
      const ticks = Math.round((seconds * den) / num)
      const next = frames.findIndex((f) => f.pts > ticks)
      setFrame(next < 0 ? frames.length - 1 : Math.max(next - 1, 0))
    }
    const seek = () => sync(media.currentTime)
    seek()
    media.addEventListener('seeked', seek)
    if (typeof media.requestVideoFrameCallback !== 'function') {
      // WebKit builds without video callbacks still expose the media clock.
      let frameId = 0
      function follow() {
        seek()
        if (!media!.paused) frameId = requestAnimationFrame(follow)
      }
      media.addEventListener('play', follow)
      return () => {
        media.removeEventListener('play', follow)
        media.removeEventListener('seeked', seek)
        cancelAnimationFrame(frameId)
      }
    }
    const tick: VideoFrameRequestCallback = (_, info) => {
      sync(info.mediaTime)
      id = media.requestVideoFrameCallback(tick)
    }
    let id = media.requestVideoFrameCallback(tick)
    return () => {
      media.removeEventListener('seeked', seek)
      media.cancelVideoFrameCallback(id)
    }
  }, [track])

  function play() {
    const media = video.current!
    if (media.paused)
      media.play().catch((error) => {
        if (error.name !== 'AbortError') setFailed(true)
      })
    else media.pause()
  }

  const reset = tracking ? t('重置视角', 'Reset view') : t('重置视角和表情', 'Reset view and expression')
  const zoomIn = t('放大', 'Zoom in')
  const zoomOut = t('缩小', 'Zoom out')
  const action = playing ? t('暂停', 'Pause') : t('播放', 'Play')
  const seconds = (ticks: number) => (ticks * track!.timeBase.num) / track!.timeBase.den
  const controls = viewer?.controls
  const preRendered = !!viewer && !controls
  const views =
    locale === 'zh'
      ? ['斜侧', '正面', '侧面', '微笑', '闭眼', '视线']
      : ['Angled', 'Front', 'Profile', 'Smile', 'Blink', 'Gaze']
  const ready = !!viewer && (!tracking || !!track) && !failed
  const channels = [
    [t('抬眉', 'Brow'), 'outer_brow_raiser_l'],
    [t('提唇', 'Lip lift'), 'upper_lip_raiser_l'],
    [t('吐舌', 'Tongue'), 'tongue_out'],
  ] as const

  return (
    <div className="face-lab" data-mode={tracking ? 'motion' : 'head'}>
      <div className="face-stage">
        <div className="face-source">
          {tracking ? (
            <video
              ref={video}
              muted
              playsInline
              preload="auto"
              src={clipURL + '.mp4'}
              aria-label={t('合成表演视频', 'Synthetic performance video')}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onError={() => setFailed(true)}
              onClick={() => {
                if (ready) play()
              }}
            />
          ) : (
            <img
              src="/lab/face/portrait.webp"
              alt={t('重建用的合成人像', 'Synthetic portrait used for reconstruction')}
            />
          )}
          <span className="face-caption">{tracking ? t('源视频', 'Video') : t('原图', 'Portrait')}</span>
          {tracking && <small>Google GNM · Veo</small>}
        </div>
        <div className="face-model">
          {preRendered && (
            <div className="face-atlas">
              <div>
                <img
                  src={tracking ? '/lab/face/motion-views.webp' : '/lab/face/head-views.webp'}
                  alt={tracking ? t('动作回放', 'Motion replay') : views[view]}
                  onError={() => setFailed(true)}
                  style={
                    tracking
                      ? {
                          width: '1000%',
                          height: '1000%',
                          left: -(frame % 10) * 100 + '%',
                          top: -Math.floor(frame / 10) * 100 + '%',
                        }
                      : {
                          width: '600%',
                          height: '200%',
                          left: -view * 100 + '%',
                          top: wire ? '-100%' : '0%',
                        }
                  }
                />
              </div>
            </div>
          )}
          <canvas
            ref={canvas}
            hidden={preRendered}
            tabIndex={0}
            role="img"
            aria-label={t(
              '三维头模。拖动或用方向键旋转。',
              '3D head. Drag or use the arrow keys to rotate.',
            )}
            onKeyDown={(e) => {
              const rotate: Record<string, () => void> = {
                ArrowLeft: () => controls?.rotateLeft(-0.16),
                ArrowRight: () => controls?.rotateLeft(0.16),
                ArrowUp: () => controls?.rotateUp(0.13),
                ArrowDown: () => controls?.rotateUp(-0.13),
              }
              if (rotate[e.key]) {
                e.preventDefault()
                rotate[e.key]!()
              }
            }}
          />
          {!ready && (
            <span className="face-loading" role="status">
              {failed
                ? t(
                    '无法加载预览。请检查网络后重试。',
                    'Preview unavailable. Check your connection and try again.',
                  )
                : t('正在加载头模…', 'Loading head…')}
            </span>
          )}
          <div className="face-tools">
            {!(preRendered && tracking) && (
              <button type="button" aria-pressed={wire} disabled={!ready} onClick={() => setWire(!wire)}>
                <Grid2x2 size={15} />
                {t('网格', 'Mesh')}
              </button>
            )}
            <a
              href={tracking ? clipURL + '.json' : viewer?.download}
              download={tracking ? 'performance.json' : 'portrait.glb'}
            >
              <Download size={15} />
              {tracking ? 'JSON' : 'GLB'}
            </a>
          </div>
          {preRendered ? (
            <div className="face-nav">
              <small>{t('预渲染头模', 'Pre-rendered head')}</small>
            </div>
          ) : (
            <div className="face-nav">
              <span>
                <Move3D size={16} />
                {t('拖动旋转', 'Drag to rotate')}
              </span>
              <div>
                <button
                  type="button"
                  disabled={!ready}
                  aria-label={zoomOut}
                  title={zoomOut}
                  onClick={() => controls?.dollyOut(0.85)}
                >
                  <ZoomOut size={17} />
                </button>
                <button
                  type="button"
                  disabled={!ready}
                  aria-label={zoomIn}
                  title={zoomIn}
                  onClick={() => controls?.dollyIn(0.85)}
                >
                  <ZoomIn size={17} />
                </button>
                <button
                  type="button"
                  disabled={!ready}
                  aria-label={reset}
                  title={reset}
                  onClick={() => {
                    controls?.reset()
                    setExpression(neutral)
                    setWire(false)
                  }}
                >
                  <RotateCcw size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      {tracking ? (
        <div className="face-motion">
          {track && viewer && (
            <>
              <div className="face-values">
                {channels.map(([label, name]) => (
                  <span key={name}>
                    {label}{' '}
                    <output>
                      {Math.round(track.frames[frame]!.weights[viewer.indices[name]!]! * 100)}%
                    </output>
                  </span>
                ))}
                <small>
                  {t('第 ' + (frame + 1) + ' 帧', 'Frame ' + (frame + 1))} / {track.frames.length}
                </small>
              </div>
              <div className="face-playback">
                <button
                  type="button"
                  aria-label={action}
                  title={action}
                  onClick={play}
                  disabled={!ready}
                >
                  {playing ? (
                    <Pause size={16} fill="currentColor" />
                  ) : (
                    <Play size={16} fill="currentColor" />
                  )}
                </button>
                <div className="face-scrub">
                  <svg
                    viewBox={'0 0 ' + (track.frames.length - 1) + ' 100'}
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    {channels.map(([, name]) => (
                      <polyline
                        key={name}
                        fill="none"
                        stroke="currentColor"
                        vectorEffect="non-scaling-stroke"
                        points={track.frames
                          .map((f, i) => i + ',' + (96 - 90 * f.weights[viewer.indices[name]!]!))
                          .join(' ')}
                      />
                    ))}
                  </svg>
                  <input
                    type="range"
                    min="0"
                    max={track.frames.length - 1}
                    value={frame}
                    aria-label={t('逐帧查看', 'Scrub by frame')}
                    aria-valuetext={seconds(track.frames[frame]!.pts).toFixed(1) + ' s'}
                    onChange={(e) => {
                      const i = e.target.valueAsNumber
                      video.current!.pause()
                      video.current!.currentTime = seconds(track.frames[i]!.pts)
                      setFrame(i)
                    }}
                  />
                </div>
                <span>
                  {seconds(track.frames[frame]!.pts).toFixed(1)} /{' '}
                  {seconds(track.durationTicks).toFixed(1)} s
                </span>
              </div>
            </>
          )}
        </div>
      ) : preRendered ? (
        <div className="face-views">
          {views.map((label, i) => (
            <button type="button" key={label} aria-pressed={i === view} onClick={() => setView(i)}>
              {label}
            </button>
          ))}
        </div>
      ) : (
        <div className="face-controls">
          {(
            [
              ['smile', t('微笑', 'Smile')],
              ['blink', t('闭眼', 'Blink')],
              ['jaw', t('张嘴', 'Jaw open')],
              ['gaze', t('视线', 'Gaze')],
            ] as const
          ).map(([key, label]) => (
            <label key={key}>
              <span>{label}</span>
              <input
                type="range"
                min={key === 'gaze' ? -25 : 0}
                max={key === 'gaze' ? 25 : 100}
                value={expression[key]}
                aria-label={label}
                disabled={!ready}
                style={{
                  backgroundSize:
                    (key === 'gaze' ? 50 + 2 * expression[key] : expression[key]) + '% 4px, 100% 4px',
                }}
                onChange={(e) => setExpression({ ...expression, [key]: e.target.valueAsNumber })}
              />
              <output>
                {expression[key]}
                {key === 'gaze' ? '°' : '%'}
              </output>
            </label>
          ))}
        </div>
      )}
    </div>
  )
}
