import { Pause, Play } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import summary from './summary.json'
import './speaker.css'

// The opening and closing phrases of two Explore recordings were decoded to 16 kHz mono.
// summary.json contains only times, 92 relative RMS levels per clip and the four
// pairwise cosines from sherpa-onnx 2.0.4 and 3D-Speaker CAM++ (VoxCeleb).
// The browser receives no embedding vectors.
const speakers = ['peiyu', 'heguan'] as const
type Voice = (typeof speakers)[number]
const slots = ['reference', 'compare'] as const
type Slot = (typeof slots)[number]
const root = '/demo/explore/'

export default function Speaker({ locale }: { locale: 'zh' | 'en' }) {
  const zh = locale === 'zh'
  const names = zh ? { peiyu: '佩榆', heguan: '禾罐' } : { peiyu: 'Peiyu', heguan: 'Heguan' }
  const phrases = zh
    ? { reference: '开场', compare: '结尾' }
    : { reference: 'Opening', compare: 'Closing' }
  const [voices, setVoices] = useState<Record<Slot, Voice>>({ reference: 'peiyu', compare: 'heguan' })
  const [playing, setPlaying] = useState<Slot>()
  const [failed, setFailed] = useState<Slot>()
  const audio = useRef<Partial<Record<Slot, HTMLAudioElement>>>({})
  const score = summary.scores[voices.reference][voices.compare]

  useEffect(() => {
    const players = audio.current
    return () => {
      for (const player of Object.values(players)) player.pause()
    }
  }, [])

  function toggle(slot: Slot) {
    const current = audio.current[slot]!
    if (!current.paused) {
      current.pause()
      return
    }
    if (playing) audio.current[playing]!.pause()
    const clip = summary.media[voices[slot]][slots.indexOf(slot)]!
    if (current.currentTime < clip.start || current.currentTime >= clip.stop - 0.02)
      current.currentTime = clip.start
    setFailed(undefined)
    current.play().catch((error) => {
      if (error.name !== 'AbortError') setFailed(slot)
    })
  }

  return (
    <div className="speaker-lab">
      <div className="speaker-pair">
        {slots.map((slot, i) => {
          const voice = voices[slot]
          const clip = summary.media[voice][i]!
          const active = slot === playing
          const action = active ? (zh ? '暂停' : 'Pause') : zh ? '试听' : 'Play'
          return (
            <section key={slot} className="speaker-sample" data-voice={voice}>
              <div className="speaker-picker" role="group" aria-label={phrases[slot]}>
                {speakers.map((name) => (
                  <button
                    type="button"
                    key={name}
                    aria-pressed={name === voice}
                    data-reference={i === 0 ? name : undefined}
                    data-compare={i === 1 ? name : undefined}
                    onClick={() => {
                      if (name === voice) return
                      audio.current[slot]!.pause()
                      if (slot === playing) setPlaying(undefined)
                      setVoices({ ...voices, [slot]: name })
                      setFailed(undefined)
                    }}
                  >
                    {names[name]}
                  </button>
                ))}
              </div>
              <img
                key={voice + '-portrait'}
                src={root + 'emberware-court-character-' + (voice === 'peiyu' ? 1 : 0) + '.png'}
                alt=""
              />
              <div className="speaker-caption">
                <strong>{phrases[slot]}</strong>
                <span>{(clip.stop - clip.start).toFixed(1)} s</span>
              </div>
              <button
                type="button"
                className="speaker-player"
                data-listen={slot}
                aria-label={[action, names[voice], phrases[slot]].join(' ')}
                aria-pressed={active}
                onClick={() => toggle(slot)}
              >
                <span>
                  {active ? (
                    <Pause size={15} fill="currentColor" />
                  ) : (
                    <Play size={15} fill="currentColor" />
                  )}
                </span>
                <Wave
                  key={voice}
                  levels={clip.wave}
                  start={clip.start}
                  stop={clip.stop}
                  getAudio={() => audio.current[slot]!}
                  active={active}
                />
              </button>
              <audio
                key={voice}
                ref={(node) => {
                  if (node) audio.current[slot] = node
                }}
                src={root + voice + '-voice.mp3'}
                onLoadedMetadata={(e) => {
                  e.currentTarget.currentTime = clip.start
                }}
                preload="metadata"
                onPlay={() => setPlaying(slot)}
                onPause={() => setPlaying((current) => (current === slot ? undefined : current))}
                onEnded={() => setPlaying((current) => (current === slot ? undefined : current))}
              />
            </section>
          )
        })}
      </div>
      <div className="speaker-result">
        <div className="speaker-score">
          <span>{zh ? '余弦相似度' : 'Cosine similarity'}</span>
          <output>{score.toFixed(3)}</output>
        </div>
        <div className="speaker-measure">
          <div className="speaker-axis" aria-hidden="true">
            <div style={{ left: (score + 1) * 50 + '%' }} />
          </div>
          <div className="speaker-ticks">
            <span>−1</span>
            <span>0</span>
            <span>1</span>
          </div>
        </div>
        <p>
          {failed
            ? zh
              ? '音频无法播放，请重试。'
              : 'Audio unavailable. Try again.'
            : zh
              ? '越接近 1，两段声音的特征越相似。相似度不能证明身份。'
              : 'Closer to 1 means more similar voice features. Similarity cannot verify identity.'}
        </p>
        <small>
          CAM++ ·{' '}
          {zh ? summary.dim + ' 维 · 本地预计算' : summary.dim + ' dimensions · Precomputed locally'}
        </small>
      </div>
    </div>
  )
}

function Wave({
  levels,
  start,
  stop,
  getAudio,
  active,
}: {
  levels: number[]
  start: number
  stop: number
  getAudio: () => HTMLAudioElement
  active: boolean
}) {
  const [cursor, setCursor] = useState(0)
  useEffect(() => {
    if (!active) return
    const media = getAudio()
    let id: number
    function sync() {
      const elapsed = media.currentTime - start
      setCursor(Math.floor((levels.length * elapsed) / (stop - start)))
      if (media.currentTime >= stop) media.pause()
      else id = requestAnimationFrame(sync)
    }
    sync()
    return () => cancelAnimationFrame(id)
  }, [active, getAudio, levels, start, stop])

  return (
    <span className="speaker-wave" aria-hidden="true">
      {levels.map((level, i) => (
        <i key={i} data-played={i < cursor} style={{ height: Math.max(level, 6) + '%' }} />
      ))}
    </span>
  )
}
