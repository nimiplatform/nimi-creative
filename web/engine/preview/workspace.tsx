import { useEffect } from 'react'
import { HeroDemoView } from '../apps/web/src/landing/components/hero-demo'
import { HeroDemoSessionProvider } from '../apps/web/src/landing/components/hero-demo-session'
import { useHeroDemoSession } from '../apps/web/src/landing/components/hero-demo-context'
import { createCoreHeroDemo } from '../apps/web/src/landing/content/core-hero-demo'
import { DEFAULT_STORY_AGENT } from '../apps/web/src/landing/content/story-model'
import { previewApps } from '../apps/web/src/landing/content/preview-apps'
import type { HeroDemoSurface } from '../apps/web/src/landing/content/landing-content'
import type { PreviewDestination } from '../apps/web/src/landing/content/demo-navigation'
import { lang, query, send } from './frame'

const SUPPORTED_SURFACES = [
  'home',
  'explore',
  'apps',
  'runtime',
  'cloud',
  'connect',
  'integrations',
  'chat',
  'downloads',
  'messages',
  'settings',
  'diagnostics',
] as const satisfies readonly HeroDemoSurface[]

function resolveSurface(value: unknown): HeroDemoSurface | undefined {
  if (typeof value !== 'string') return undefined
  return (SUPPORTED_SURFACES as readonly string[]).includes(value)
    ? (value as HeroDemoSurface)
    : undefined
}

function previewScreenFor(appId: string, hasPerson = false): PreviewDestination['screen'] {
  if (appId === 'nimi.odd-bureau') return 'discovery'
  if (appId === 'nimi.zhiyu') return hasPerson ? 'discovery' : 'companion'
  return 'home'
}

const requestedApp = query.get('app')
const item = requestedApp ? previewApps.find((a) => a.id === requestedApp) : undefined
const surface: HeroDemoSurface = resolveSurface(query.get('view')) || (item ? 'apps' : 'home')
const initialDemo = createCoreHeroDemo(lang)
const focus = query.get('focus')
const focused = (
  surface === 'runtime'
    ? initialDemo.home.capabilities
    : surface === 'apps'
      ? initialDemo.apps.items
      : []
).find((row) => row.id === focus)
const initialPreview: PreviewDestination | undefined = item
  ? {
      appId: item.id,
      screen: previewScreenFor(item.id, query.has('person')),
    }
  : undefined

function Desktop() {
  const { demo, surface: currentSurface, current, preview, navigate, openPreview, closePreview } =
    useHeroDemoSession()

  useEffect(() => {
    send('ready')
  }, [])

  useEffect(() => {
    send('active', preview?.appId || '')
  }, [preview?.appId])

  useEffect(() => {
    send('surface', {
      surface: currentSurface,
      focus: current.target || '',
      app: preview?.appId || '',
    })
  }, [currentSurface, current.target, preview?.appId])

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== location.origin || event.data?.channel !== 'nimi-demo') return
      if (event.data.type !== 'set-surface') return
      const nextApp = typeof event.data.app === 'string' ? event.data.app : ''
      const nextFocus = typeof event.data.focus === 'string' ? event.data.focus : ''
      const nextSurface = resolveSurface(event.data.surface)

      if (nextApp) {
        const matched = previewApps.find((candidate) => candidate.id === nextApp)
        if (matched) {
          if (currentSurface !== 'apps') navigate('apps')
          openPreview(matched.id, previewScreenFor(matched.id))
          return
        }
      }

      closePreview()
      if (!nextSurface) return
      let target: string | undefined
      let view: 'access' | undefined
      if (nextSurface === 'runtime' && nextFocus) {
        const cap = demo.home.capabilities.find((row) => row.id === nextFocus)
        if (cap) target = cap.id
      } else if (nextSurface === 'apps' && nextFocus) {
        const appRow = demo.apps.items.find((row) => row.id === nextFocus)
        if (appRow) {
          target = appRow.id
          view = 'access'
        }
      } else if (nextSurface === 'explore' && nextFocus) {
        target = nextFocus
      } else if (nextSurface === 'chat') {
        target = nextFocus || DEFAULT_STORY_AGENT
      }
      navigate(nextSurface, target, view)
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [closePreview, currentSurface, demo, navigate, openPreview])

  return <HeroDemoView expanded stageActive inlinePreview />
}

function Unavailable() {
  useEffect(() => {
    send('ready')
  }, [])
  return <p>{lang === 'zh' ? '找不到这份示例。' : 'Example unavailable.'}</p>
}

export default function Workspace() {
  if (query.has('cap') || (query.has('app') && !item)) return <Unavailable />
  return (
    <div className="story-site desktop-view">
      <HeroDemoSessionProvider
        demo={initialDemo}
        initialView={surface === 'apps' && focused ? 'access' : undefined}
        initialSurface={surface}
        initialTarget={
          surface === 'explore'
            ? focus || undefined
            : surface === 'home' || surface === 'chat'
              ? DEFAULT_STORY_AGENT
              : focused?.id
        }
        initialPreview={initialPreview}
      >
        <Desktop />
      </HeroDemoSessionProvider>
    </div>
  )
}
