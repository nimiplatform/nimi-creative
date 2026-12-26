import { useEffect, useRef, useState } from 'react'
import {
  Play,
  Pause,
  StepForward,
  StepBack,
  RotateCcw,
  Volume2,
  VolumeX,
  Columns2,
  ZoomIn,
} from 'lucide-react'
import './media.css'

const reels = {
  'video.generate': { file: 'boat', fps: 24, seconds: 81 / 24, columns: 1, credit: 'Wan 2.2 · TI2V 5B' },
  'video.portrait.animate': {
    file: 'narrator',
    fps: 25,
    seconds: 10.08,
    columns: 1,
    credit: 'Ditto · 25 fps',
  },
  'video.transform': { file: 'transform', fps: 25, seconds: 5.6, columns: 3, credit: 'MediaPipe' },
  'video.face_swap': { file: 'paired', fps: 25, seconds: 5.4, columns: 2, credit: 'ImageGen + Ditto' },
  'video.upscale': { file: 'enlarge', fps: 24, seconds: 81 / 24, columns: 2, credit: 'ESPCN · ×3' },
} as const
export type FilmId = keyof typeof reels
type Props = { sample: FilmId; locale: 'zh' | 'en' }

// A single composite clip keeps all treatments frame-locked, including during a seek.
export default function Film({ sample, locale }: Props) {
  const t = (zh: string, en: string) => (locale === 'zh' ? zh : en)
  const { file, fps, seconds, columns, credit } = reels[sample]
  const speech = file === 'narrator'
  const styles = file === 'transform'
  const square = speech || styles
  const comparison = columns > 1
  const [variant, setVariant] = useState(1)
  const [split, setSplit] = useState(45)
  const [zoom, setZoom] = useState(false)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState<number>(seconds)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(!speech)
  const [failed, setFailed] = useState(false)
  const [reference, setReference] = useState(false)
  const video = useRef<HTMLVideoElement>(null)
  const surface = useRef<HTMLCanvasElement>(null)
  const poster = useRef<HTMLImageElement>(null)
  const root = '/lab/media/' + file
  const position = useRef({ variant, split, zoom })
  function draw() {
    const v = video.current,
      canvas = surface.current,
      img = poster.current
    if (!v || !canvas || !img) return
    const isVideo = v.readyState >= 2
    if (!isVideo && !img.naturalWidth) return
    const w = (isVideo ? v.videoWidth : img.naturalWidth) / columns,
      h = isVideo ? v.videoHeight : img.naturalHeight
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    const c = canvas.getContext('2d')!
    const { variant, split, zoom } = position.current
    const z = zoom ? 2 : 1
    const paint = (col: number) =>
      c.drawImage(
        isVideo ? v : img,
        w * col + (w * (1 - 1 / z)) / 2,
        (h * (1 - 1 / z)) / 2,
        w / z,
        h / z,
        0,
        0,
        w,
        h,
      )
    paint(0)
    if (comparison) {
      c.save()
      c.beginPath()
      c.rect((w * split) / 100, 0, w, h)
      c.clip()
      paint(variant)
      c.restore()
    }
  }
  useEffect(() => {
    position.current = { variant, split, zoom }
    draw()
  }, [variant, split, zoom])
  useEffect(() => {
    if (!playing) return
    let id = 0
    const frame = () => {
      const v = video.current
      if (!v) return
      setTime(v.currentTime)
      if (comparison && !v.seeking) draw()
      id = requestAnimationFrame(frame)
    }
    frame()
    return () => cancelAnimationFrame(id)
  }, [playing, comparison])
  function seek(s: number) {
    const v = video.current!
    setReference(false)
    v.currentTime = Math.max(0, Math.min(duration, s))
    setTime(v.currentTime)
  }
  function step(by: number) {
    video.current!.pause()
    seek((Math.round(video.current!.currentTime * fps) + by) / fps)
  }
  function toggle() {
    const v = video.current!
    if (!v.paused) {
      v.pause()
      return
    }
    setReference(false)
    if (v.ended) seek(0)
    v.play().catch((e) => {
      if (e.name !== 'AbortError') setFailed(true)
    })
  }
  const labels = {
    boat: [t('纸船漂过水面', 'Paper boat'), t('参考图', 'Still'), t('生成片段', 'Clip')],
    narrator: [
      t('海边的天气预报', 'A coastal forecast'),
      t('人像原图', 'Portrait'),
      t('语音驱动', 'Speaking'),
    ],
    paired: [
      t('同一段台词，两张面孔', 'One line, two faces'),
      t('原人像', 'Original'),
      t('融合后', 'Blend'),
    ],
    transform: [
      t('重新布置镜头', 'Restyle a shot'),
      t('原片', 'Original'),
      variant === 1 ? t('海岸', 'Coast') : t('彩绘', 'Mosaic'),
    ],
    enlarge: [t('放大水面的细节', 'Closer to the ripples'), '240 × 138', '720 × 414'],
  } as const
  const [title, before, after] = labels[file]
  const note = speech
    ? time < 3.74
      ? t('新厦门，今晚九点后东北风转强。', 'In New Xiamen, northeast winds pick up after 9 p.m.')
      : time < 6.92
        ? t('四十七层的阳台会有六级阵风。', 'Expect strong gusts on the 47th-floor balcony.')
        : t('番茄，记得收进来。', 'Remember to bring the tomatoes in.')
    : file === 'boat'
      ? t(
          '让纸船随波漂动，镜头缓缓靠近。',
          'Let the boat drift with the ripples as the camera moves closer.',
        )
      : file === 'enlarge'
        ? t(
            '左侧放大原帧，右侧用模型逐帧增强。',
            'Compare the enlarged input on the left with each enhanced frame on the right.',
          )
        : file === 'paired'
          ? t(
              '同一段语音分别驱动原图与融合图。',
              'The same speech drives the original and blended portraits.',
            )
          : variant === 1
            ? t(
                '保留人物动作，用海岸景色替换背景。',
                'Keep the performance and replace the backdrop with a coastline.',
              )
            : t(
                '逐帧迁移风格，观察表情和色块。',
                'Follow the expressions through frame-by-frame style transfer.',
              )
  const action = playing ? t('暂停', 'Pause') : t('播放', 'Play')
  return (
    <div className={'nm-film nm-media' + (square ? ' nm-square' : '')} data-film={file}>
      <header>
        <div>
          <small>{styles && variant === 2 ? 'Fast Neural Style' : credit}</small>
          <h2>{title}</h2>
        </div>
        <div className="nm-tabs">
          {styles ? (
            [t('换背景', 'Backdrop'), t('风格迁移', 'Style')].map((s, i) => (
              <button key={s} aria-pressed={variant === i + 1} onClick={() => setVariant(i + 1)}>
                {s}
              </button>
            ))
          ) : comparison ? (
            <button aria-pressed={zoom} onClick={() => setZoom(!zoom)}>
              <ZoomIn size={15} /> {zoom ? '2×' : '1×'}
            </button>
          ) : (
            [before, after].map((s, i) => (
              <button
                key={s}
                aria-pressed={i === Number(!reference)}
                onClick={() => {
                  if (i === 0) video.current!.pause()
                  setReference(i === 0)
                }}
              >
                {s}
              </button>
            ))
          )}
        </div>
      </header>
      <div className="nm-screen">
        <img className="nm-bleed" src={root + '.webp'} alt="" />
        <div className="nm-shot" style={{ aspectRatio: square ? '1' : '16/9' }}>
          <video
            ref={video}
            src={root + '.mp4'}
            poster={comparison ? undefined : root + '.webp'}
            preload="auto"
            playsInline
            muted={muted}
            hidden={comparison || reference}
            aria-label={title}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
            onSeeked={draw}
            onLoadedData={draw}
            onEnded={() => {
              setTime(duration)
              draw()
            }}
            onError={() => setFailed(true)}
          />
          {comparison ? (
            <>
              <img hidden ref={poster} src={root + '.webp'} alt="" onLoad={draw} />
              <canvas ref={surface} aria-label={title} />
              <span className="nm-left">{before}</span>
              <span className="nm-right">{after}</span>
              <i className="nm-divider" style={{ left: split + '%' }}>
                <Columns2 size={18} />
              </i>
              <input
                className="nm-wipe"
                type="range"
                aria-label={t('拖动对照线', 'Drag comparison divider')}
                value={split}
                min="0"
                max="100"
                onChange={(e) => setSplit(+e.target.value)}
              />
            </>
          ) : reference ? (
            <img
              src={
                speech ? '/lab/face/portrait.webp' : '/platform/capabilities/video-generate-boat.webp'
              }
              alt={before}
            />
          ) : null}
          {failed && (
            <p role="alert">
              {t('视频加载失败，请重新打开样例。', 'Video unavailable. Reopen the sample to retry.')}
            </p>
          )}
        </div>
      </div>
      <div className="nm-tools">
        <p className="nm-note">{note}</p>
        <div className="nm-row">
          <button className="nm-play" aria-label={action} onClick={toggle}>
            {playing ? <Pause /> : time === duration ? <RotateCcw /> : <Play />}
          </button>
          <button aria-label={t('上一帧', 'Previous frame')} onClick={() => step(-1)}>
            <StepBack />
          </button>
          <input
            className="nm-seek"
            type="range"
            aria-label={t('视频进度', 'Video position')}
            min={0}
            max={duration}
            step={1 / fps}
            value={time}
            onChange={(e) => seek(+e.target.value)}
          />
          <button aria-label={t('下一帧', 'Next frame')} onClick={() => step(1)}>
            <StepForward />
          </button>
          <code>
            {time.toFixed(1)} / {duration.toFixed(1)}s
          </code>
          {speech && (
            <button
              aria-label={muted ? t('打开声音', 'Unmute') : t('静音', 'Mute')}
              onClick={() => setMuted(!muted)}
            >
              {muted ? <VolumeX /> : <Volume2 />}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
