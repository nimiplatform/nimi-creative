// The original habitat art, routes and character rigs are shared with the Utopia demo.
import { createRoot } from 'react-dom/client'
import { useEffect, useRef, useState } from 'react'
import { createUtopiaPreviewContent } from '../apps/web/src/landing/content/landing-content.utopia'
import {
  useUtopiaWalkers,
  UtopiaMiniChibiSvg,
  resolvePlacement,
} from '../apps/web/src/landing/components/demo-utopia-walkers'
import { ArrowRight, Moon, Sun, Pause, Play, RotateCcw } from 'lucide-react'
import { IslandTide } from './island-tide'
import { PolarAurora } from './polar-aurora'
import { TownLights } from './town-lights'
type Lang = 'zh' | 'en'
const scenes = [
  ['涨潮', 'High tide'],
  ['点灯', 'Lanterns'],
  ['极光', 'Aurora'],
  ['落雪', 'Snowfall'],
]

function Snowfall({ paused }: { paused: boolean }) {
  const [flakes] = useState(() =>
    Array.from({ length: 135 }, (_, i) => {
      const depth = Math.random() ** 1.5
      const duration = 10 - depth * 5 + Math.random() * 2
      // Start mid-fall. The same distribution stays visible with reduced motion.
      const phase = Math.random()
      return (
        <circle
          key={i}
          cx={Math.random() * 960}
          r={1.2 + depth * 1.8}
          opacity={0.65 + depth * 0.35}
          transform={`translate(0 ${phase * 540})`}
          style={{
            animationDuration: `${duration}s, ${2 + Math.random() * 2}s`,
            animationDelay: -phase * duration + 's',
          }}
        />
      )
    }),
  )
  return (
    <svg
      className="life-snow"
      viewBox="0 0 960 540"
      aria-hidden="true"
      style={{ animationPlayState: paused ? 'paused' : 'running' }}
    >
      {flakes}
    </svg>
  )
}

function Everyday({ lang }: { lang: Lang }) {
  const zh = lang === 'zh',
    t = (a: string, b: string) => (zh ? a : b)
  const [atlas] = useState(() => createUtopiaPreviewContent(lang).habitats)
  const url = new URL(location.href)
  const start = Math.max(
    0,
    atlas.findIndex((h) => h.id === url.searchParams.get('habitat')),
  )
  const [idx, setIdx] = useState(start)
  const [skies, setSkies] = useState<Record<number, boolean>>({
    [start]: url.searchParams.get('sky') === 'changed',
  })
  const scene = atlas[idx]!,
    tuned = !!skies[idx]
  const [solo, setSolo] = useState(false)
  const [greet, setGreet] = useState(false)
  const [night, setNight] = useState(false)
  const [paused, setPaused] = useState(false)
  const [onScreen, setOnScreen] = useState(false)
  const stageRef = useRef<HTMLDivElement>(null),
    actorRefs = useRef<Map<string, HTMLElement>>(new Map())
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setOnScreen(!!entry?.isIntersecting))
    observer.observe(stageRef.current!)
    return () => observer.disconnect()
  }, [])
  const still = paused || !onScreen
  const walkers = useUtopiaWalkers(scene.id, scene.residents, tuned, solo, still, {
    stageRef,
    actorRefs,
    zBase: 2,
    zScale: 0.04,
  })
  function changeScene(n: number, weather: boolean) {
    setIdx(n)
    setSkies((s) => ({ ...s, [n]: weather }))
    const u = new URL(location.href)
    u.searchParams.set('habitat', atlas[n]!.id)
    if (weather) u.searchParams.set('sky', 'changed')
    else u.searchParams.delete('sky')
    u.hash = 'everyday'
    history.replaceState(history.state, '', u)
    document.dispatchEvent(new Event('publicContext'))
  }
  function setting(label: string, value: boolean, change: () => void) {
    return (
      <button type="button" role="switch" aria-checked={value} onClick={change} className="life-toggle">
        <span>{label}</span>
        <i aria-hidden="true" />
      </button>
    )
  }
  const hours = night ? '23:30' : '15:00'
  const [weatherZh, weatherEn] = scenes[idx]!
  return (
    <div className="life-layout">
      <div className="life-atlas">
        <div className="life-picks" role="group" aria-label={t('选择地点', 'Choose a place')}>
          {atlas.map((h, i) => (
            <button
              type="button"
              key={h.id}
              aria-pressed={i === idx}
              onClick={() => changeScene(i, !!skies[i])}
            >
              {h.shortTitle}
            </button>
          ))}
        </div>
        <div className="life-art" ref={stageRef}>
          <div className="life-landscape" data-aurora={scene.id === 'polar-station' ? tuned : undefined}>
            <img
              className="terrain"
              src={scene.baseImageSrc}
              alt={scene.title}
              width="960"
              height="540"
            />
            {scene.id === 'seaside-island' && <IslandTide high={tuned} paused={still} />}
            {scene.id === 'starfield-town' && <TownLights lit={tuned} paused={still} />}
            {scene.id === 'cloud-bamboo-abode' && tuned && <Snowfall paused={still} />}
            {scene.id === 'polar-station' && <PolarAurora active={tuned} paused={still} />}
            {scene.residents.map((person, i) => {
              const place = resolvePlacement(person, tuned, solo),
                walk = walkers[person.id]
              return (
                <span
                  key={person.id}
                  ref={(el) => {
                    if (el) actorRefs.current.set(person.id, el)
                    else actorRefs.current.delete(person.id)
                  }}
                  className="walker"
                  data-quarter={solo || undefined}
                  style={{ left: place.x + '%', top: place.y + '%' }}
                  aria-hidden="true"
                >
                  <UtopiaMiniChibiSvg
                    cloakColor={person.defaultCloak}
                    headwear={person.defaultHeadwear}
                    size={45}
                    walking={walk?.walking}
                    facing={i ? 'left' : 'right'}
                  />
                  <b>{person.name}</b>
                </span>
              )
            })}
          </div>
          <div className="life-overlay">
            <button
              type="button"
              data-weather
              aria-pressed={tuned}
              onClick={() => changeScene(idx, !tuned)}
            >
              <span aria-hidden="true">✦</span>
              {tuned ? t('恢复原景', 'Restore scene') : t(weatherZh!, weatherEn!)}
            </button>
            <button
              type="button"
              className="pause-map"
              aria-label={paused ? t('继续动画', 'Resume animation') : t('暂停动画', 'Pause animation')}
              onClick={() => setPaused(!paused)}
            >
              {paused ? <Play size={16} /> : <Pause size={16} />}
            </button>
          </div>
        </div>
        <div className="life-report" aria-live="polite">
          {scene.residents.map((person) => {
            const place = resolvePlacement(person, tuned, solo)
            return (
              <a
                key={person.id}
                href={
                  '/' +
                  lang +
                  '/characters/' +
                  (person.id === 'liuwenxing' ? 'liu-wenxing' : person.id) +
                  '/'
                }
              >
                <img src={person.avatarSrc} alt="" width={44} height={44} />
                <div>
                  <b>{person.name}</b> <span>{place.placeName}</span>
                  <div>{place.activityTitle}</div>
                </div>
                <ArrowRight aria-hidden="true" size={18} strokeWidth={2.25} />
              </a>
            )
          })}
          <p>
            <strong>{tuned ? scene.tunedEnvLabel : scene.normalEnvLabel}</strong>
            {!solo && <span>{tuned ? scene.tunedConsequence : scene.normalConsequence}</span>}
          </p>
        </div>
      </div>
      <div className="life-rules">
        <h3>{t('相处设置', 'Companion settings')}</h3>
        <div className="life-time">
          <span id="life-time-label">{t('预览时刻', 'Preview time')}</span>
          <div className="life-clock" role="group" aria-labelledby="life-time-label">
            <button aria-pressed={!night} onClick={() => setNight(false)}>
              <Sun size={17} />
              15:00
            </button>
            <button aria-pressed={night} onClick={() => setNight(true)}>
              <Moon size={17} />
              23:30
            </button>
          </div>
        </div>
        {setting(t('允许主动问候', 'Allow a greeting'), greet, () => setGreet(!greet))}
        {setting(t('伙伴各自独处', 'Time apart'), solo, () => setSolo(!solo))}
        <div className="life-status" role="status">
          <b>
            {hours}{' '}
            {night
              ? t('免打扰', 'Quiet hours')
              : greet
                ? t('一张便签', 'A short note')
                : t('安静时光', 'No message')}
          </b>
          <p>
            {night
              ? t(
                  '夜里十一点到早上八点，开启了问候也不会被打扰。',
                  'Quiet hours run from 11 pm to 8 am, even with greetings on.',
                )
              : greet
                ? t(
                    '禾罐留了一句：“上次那块砖，等你有空再一起画吧。”',
                    'Heguan left a note. “Let’s finish painting that tile when you have a moment.”',
                  )
                : t(
                    '伙伴不会主动留言。你仍然可以去找他们。',
                    'No one will send a greeting. You can still visit.',
                  )}
          </p>
          <p>
            {solo
              ? t('他们各自回屋，不会串门。', 'Each is spending time alone.')
              : t(
                  '他们可以在外面偶遇，私聊各自保留。',
                  'They can meet outside. Private chats stay separate.',
                )}
          </p>
        </div>
        <div className="life-actions">
          <small>{t('仅影响本页示例', 'Only affects this preview')}</small>
          <button
            type="button"
            className="line"
            onClick={() => {
              setSolo(false)
              setNight(false)
              setGreet(false)
              setSkies({})
              setPaused(false)
              changeScene(0, false)
            }}
          >
            <RotateCcw size={15} />
            {t('重置示例', 'Reset preview')}
          </button>
        </div>
      </div>
    </div>
  )
}
export function mount(root: HTMLElement, lang: Lang) {
  createRoot(root).render(<Everyday lang={lang} />)
}
