// The original habitat art, routes and character rigs are shared with the Utopia demo.
import { createRoot } from 'react-dom/client'
import { useEffect, useRef, useState } from 'react'
import { createUtopiaPreviewContent } from '../apps/web/src/landing/content/landing-content.utopia'
import {
  useUtopiaWalkers,
  UtopiaMiniChibiSvg,
  resolvePlacement,
} from '../apps/web/src/landing/components/demo-utopia-walkers'
import { Moon, Sun, Pause, Play, RotateCcw } from 'lucide-react'
type Lang = 'zh' | 'en'
const scenes = [
  ['涨潮', 'High tide'],
  ['点灯', 'Lanterns'],
  ['极光', 'Aurora'],
  ['落雪', 'Snowfall'],
]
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
  const walkers = useUtopiaWalkers(scene.id, scene.residents, tuned, solo, paused || !onScreen, {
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
          <img className="terrain" src={scene.baseImageSrc} alt={scene.title} width="960" height="540" />
          <img
            key={scene.id}
            className={'life-weather ' + (tuned ? 'on' : '')}
            src={scene.overlayImageSrc}
            alt=""
            width="960"
            height="540"
          />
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
              aria-label={paused ? t('继续走动', 'Resume walking') : t('暂停走动', 'Pause walking')}
              onClick={() => setPaused(!paused)}
            >
              {paused ? <Play size={16} /> : <Pause size={16} />}
            </button>
          </div>
        </div>
        <div className="life-report" aria-live="polite">
          <strong>{tuned ? scene.tunedEnvLabel : scene.normalEnvLabel}</strong>
          <p>{tuned ? scene.tunedConsequence : scene.normalConsequence}</p>
          {scene.residents.map((person, i) => {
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
                <img src={person.avatarSrc} alt="" width={38} height={38} />
                <div>
                  <b>
                    {person.name} · {place.placeName}
                  </b>
                  <span>{place.activityTitle}</span>
                </div>
                <span aria-hidden="true">↗</span>
              </a>
            )
          })}
        </div>
      </div>
      <div className="life-rules">
        <span className="eyebrow">{t('相处设置 · 本页示例', 'Companion settings · Sample')}</span>
        <h3>{t('什么时候，可以来打个招呼？', 'When is a hello welcome?')}</h3>
        <div className="life-clock">
          <button aria-pressed={!night} onClick={() => setNight(false)}>
            <Sun size={17} />
            15:00
          </button>
          <button aria-pressed={night} onClick={() => setNight(true)}>
            <Moon size={17} />
            23:30
          </button>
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
        <small>
          {t(
            '问候决定是否联系你，独处决定伙伴之间能否相遇。这里的选择只影响画卷。',
            'Greetings affect contact with you. Time apart affects encounters between companions. These choices only affect this preview.',
          )}
        </small>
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
          {t('重置示例', 'Reset example')}
        </button>
      </div>
    </div>
  )
}
export function mount(root: HTMLElement, lang: Lang) {
  createRoot(root).render(<Everyday lang={lang} />)
}
