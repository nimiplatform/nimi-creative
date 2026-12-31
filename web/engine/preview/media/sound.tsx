import { useState } from 'react'
import {
  Play,
  Pause,
  RotateCcw,
  Waves,
  CloudRain,
  BellRing,
  Volume2,
  VolumeX,
  AudioLines,
  Piano,
  Music2,
} from 'lucide-react'
import { usePlayer, type Clip } from './player'
import peaks from './peaks.json'
import './media.css'
type Props = { sample: string; locale: 'zh' | 'en' }
type T = (zh: string, en: string) => string
type Track = { id: Clip; label: string }
const tt =
  (lang: string): T =>
  (a, b) =>
    lang === 'zh' ? a : b

function Wave({ clip, progress }: { clip: Clip; progress: number }) {
  return (
    <span className="nm-wave" aria-hidden="true">
      {peaks[clip].peaks.map((v, i) => (
        <i key={i} style={{ height: Math.max(3, v) + '%' }} data-past={i / 112 < progress} />
      ))}
    </span>
  )
}
function Controls({ player: p, t }: { player: ReturnType<typeof usePlayer>; t: T }) {
  const action =
    p.state === 'playing'
      ? t('暂停', 'Pause')
      : p.state === 'loading'
        ? t('加载中', 'Loading')
        : t('播放', 'Play')
  return (
    <>
      <div className="nm-row">
        <button
          className="nm-play"
          onClick={p.toggle}
          aria-label={action}
          disabled={p.state === 'loading'}
        >
          {p.state === 'playing' ? <Pause /> : p.time === p.duration ? <RotateCcw /> : <Play />}
        </button>
        <input
          className="nm-seek"
          type="range"
          aria-label={t('音频进度', 'Audio position')}
          min="0"
          step=".01"
          max={p.duration}
          value={p.time}
          disabled={p.state === 'loading'}
          onChange={(e) => p.seek(+e.target.value)}
        />
        <code>
          {p.state === 'loading' ? action : p.time.toFixed(1) + ' / ' + p.duration.toFixed(1) + 's'}
        </code>
      </div>
      {p.state === 'error' && (
        <span role="alert">
          {t('未能播放音频，请检查浏览器设置。', 'Audio unavailable. Check playback settings.')}
        </span>
      )}
    </>
  )
}

function Take({ id, title, desc, t }: { id: Clip; title: string; desc: string; t: T }) {
  const player = usePlayer([id], [1])
  return (
    <>
      <div className={'nm-cover nm-' + id}>
        <div>
          <h3>{title}</h3>
          <p>{desc}</p>
        </div>
        <Wave clip={id} progress={player.time / player.duration} />
      </div>
      <Controls player={player} t={t} />
    </>
  )
}

function Library({ t, sfx }: { t: T; sfx: boolean }) {
  const [index, set] = useState(sfx ? 1 : 0)
  const options = sfx
    ? ([
        {
          id: 'surf',
          icon: Waves,
          label: t('海浪', 'Surf'),
          name: t('潮水退去', 'A receding wave'),
          desc: t(
            '听海浪漫过卵石，泡沫消散，留下细碎的回响。',
            'A wave washes over pebbles. The foam fizzes and recedes.',
          ),
        },
        {
          id: 'bell',
          icon: BellRing,
          label: t('船钟', 'Bell'),
          name: t('码头的钟声', 'A bell on the pier'),
          desc: t(
            '近距离敲响一次黄铜船钟，让余音自然消失。',
            'One close strike on a brass ship’s bell. Let the ring fade away.',
          ),
        },
        {
          id: 'rain',
          icon: CloudRain,
          label: t('阵雨', 'Rain'),
          name: t('灯塔下的雨', 'Rain at the lighthouse'),
          desc: t(
            '细雨打在木甲板上，一阵风吹过，又渐渐平静。',
            'Fine rain on wooden decking. A brief gust rises and falls.',
          ),
        },
      ] as const)
    : ([
        {
          id: 'theme',
          icon: Music2,
          label: t('轻爵士', 'Jazz'),
          name: t('海岛清晨', 'Island morning'),
          desc: t(
            '先听钢琴独奏，再听贝斯和轻柔的鼓刷加入。',
            'Felt piano opens the piece. Listen for the bass and brushes joining in.',
          ),
        },
        {
          id: 'piano',
          icon: Piano,
          label: t('钢琴', 'Piano'),
          name: t('一封短信', 'A short letter'),
          desc: t(
            '让几个清晰的单音互相应答，最后一个音慢慢散去。',
            'A few notes trade questions and answers. Let the final note linger.',
          ),
        },
      ] as const)
  const item = options[index]!
  return (
    <>
      <header>
        <div>
          <small>OpenAI Sound</small>
          <h2>{sfx ? t('环境音效', 'Field sounds') : t('原创配乐', 'Original score')}</h2>
        </div>
        <div className="nm-tabs">
          {options.map(({ id, label, icon: Icon }, i) => (
            <button key={id} aria-pressed={index === i} onClick={() => set(i)}>
              <Icon size={15} />
              {label}
            </button>
          ))}
        </div>
      </header>
      <Take key={item.id} id={item.id} title={item.name} desc={item.desc} t={t} />
    </>
  )
}

function Mix({ t, voices }: { t: T; voices: boolean }) {
  const tracks: Track[] = voices
    ? [
        { id: 'voice-convert-orig', label: t('原唱', 'Original') },
        { id: 'voice-convert-0st', label: t('换声后', 'New voice') },
        { id: 'voice-convert-dn2', label: t('降低 2 半音', '−2 semitones') },
        { id: 'voice-convert-up2', label: t('升高 2 半音', '+2 semitones') },
      ]
    : [
        { id: 'vocals', label: t('人声', 'Voice') },
        { id: 'other', label: t('其他乐器', 'Other') },
        { id: 'bass', label: t('贝斯', 'Bass') },
        { id: 'drums', label: t('鼓', 'Drums') },
      ]
  const [mask, setMask] = useState(voices ? 1 : 15)
  const [original, setOriginal] = useState(false)
  const enabled = (i: number) => !!(mask & (1 << i))
  const levels = tracks.map((_, i) => (enabled(i) && !original ? 1 : 0))
  const ids = tracks.map((x) => x.id)
  if (!voices) {
    ids.push('mix')
    levels.push(original ? 1 : 0)
  }
  const p = usePlayer(ids, levels)
  const switchTrack = (i: number) => {
    setOriginal(false)
    setMask(voices || original ? 1 << i : mask ^ (1 << i))
  }
  return (
    <>
      <header>
        <div>
          <small>{voices ? 'Seed-VC · Rubber Band' : 'HTDemucs · 44.1 kHz'}</small>
          <h2>{voices ? t('歌声对照', 'Vocal takes') : t('分轨试听', 'Stem mixer')}</h2>
        </div>
        {voices ? (
          <AudioLines size={28} />
        ) : (
          <div className="nm-tabs">
            <button aria-pressed={original} onClick={() => setOriginal(true)}>
              {t('原混音', 'Mix')}
            </button>
            <button
              aria-pressed={!original && mask === 15}
              onClick={() => {
                setOriginal(false)
                setMask(15)
              }}
            >
              {t('全部', 'All')}
            </button>
            <button
              aria-pressed={!original && mask === 1}
              onClick={() => {
                setOriginal(false)
                setMask(1)
              }}
            >
              {t('人声', 'Voice')}
            </button>
          </div>
        )}
      </header>
      <div className="nm-mixer">
        {tracks.map(({ id, label }, i) => (
          <button
            disabled={p.state === 'loading'}
            key={id}
            aria-pressed={enabled(i) && !original}
            onClick={() => switchTrack(i)}
          >
            {enabled(i) && !original ? <Volume2 size={16} /> : <VolumeX size={16} />}
            <b>{label}</b>
            <Wave clip={id} progress={p.time / p.duration} />
          </button>
        ))}
        <p>
          {voices
            ? t('素材来自 LAION Singing Voice 1K · CC BY 4.0', 'LAION Singing Voice 1K · CC BY 4.0')
            : !original && !mask
              ? t('已静音。选择音轨恢复声音。', 'Muted. Select a stem to hear it.')
              : t(
                  '旁白从 3.3 秒开始，鼓和贝斯稍后加入。',
                  'Narration starts at 3.3s, then the drums and bass enter.',
                )}
        </p>
      </div>
      <Controls player={p} t={t} />
    </>
  )
}

// Basic Pitch on the original Sound solo. Each event stores start, end, MIDI pitch and onset activation.
const notes = [
  [0.093, 1.556, 60, 0.897],
  [0.824, 1.556, 60, 0.353],
  [0.836, 1.591, 67, 0.938],
  [1.591, 2.403, 74, 0.9],
  [2.415, 3.193, 76, 0.86],
  [3.297, 8.916, 60, 0.78],
  [3.309, 3.529, 72, 0.861],
  [8.278, 8.916, 60, 0.598],
  [8.429, 8.638, 48, 0.335],
] as const
function Transcription({ t }: { t: T }) {
  const [limit, set] = useState(0.65)
  const p = usePlayer(['piano'], [1])
  const visible = notes.filter((n) => n[3] >= limit)
  return (
    <>
      <header>
        <div>
          <small>Basic Pitch · MIDI</small>
          <h2>{t('钢琴音符估计', 'Piano transcription')}</h2>
        </div>
        <b>
          {visible.length} {t('个音符', 'notes')}
        </b>
      </header>
      <div className="nm-score">
        <div className="nm-roll">
          {[76, 72, 67, 60, 48].map((key) => (
            <span key={key} style={{ top: (78 - key) * 3 + '%' }}>
              {key}
            </span>
          ))}
          {visible.map(([a, b, k]) => (
            <button
              key={a}
              aria-label={t('试听音符', 'Hear note') + ' ' + k + ' · ' + a + 's'}
              title={k + ' · ' + a + 's'}
              style={{
                top: (78 - k) * 3 + '%',
                left: (a / p.duration) * 100 + '%',
                width: ((b - a) / p.duration) * 100 + '%',
              }}
              data-current={p.time >= a && p.time < b}
              onClick={() => p.seek(a)}
            />
          ))}
          <i style={{ left: (p.time / p.duration) * 100 + '%' }} />
        </div>
        <Wave clip="piano" progress={p.time / p.duration} />
        <label>
          {t('起音阈值', 'Onset cutoff')}
          <input
            type="range"
            min=".3"
            max=".9"
            step=".05"
            value={limit}
            onChange={(e) => set(+e.target.value)}
          />
          {limit.toFixed(2)}
        </label>
      </div>
      <Controls player={p} t={t} />
    </>
  )
}

export default function Sound({ sample, locale }: Props) {
  const t = tt(locale)
  return (
    <div className="nm-media nm-sound" data-audio={sample}>
      {sample === 'audio.sound_effect.generate' || sample === 'music.generate' ? (
        <Library t={t} sfx={sample === 'audio.sound_effect.generate'} />
      ) : sample === 'music.transcribe' ? (
        <Transcription t={t} />
      ) : (
        <Mix t={t} voices={sample === 'audio.voice.convert'} />
      )}
    </div>
  )
}
