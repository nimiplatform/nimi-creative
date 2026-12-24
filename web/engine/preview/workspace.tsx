import { HeroDemoSessionProvider } from '../apps/web/src/landing/components/hero-demo-session'
import { useHeroDemoSession } from '../apps/web/src/landing/components/hero-demo-context'
import { createCoreHeroDemo } from '../apps/web/src/landing/content/core-hero-demo'
import { DEFAULT_STORY_AGENT } from '../apps/web/src/landing/content/story-model'
import { previewApps } from '../apps/web/src/landing/content/preview-apps'
import type { PreviewDestination } from '../apps/web/src/landing/content/demo-navigation'
import { useEffect, lazy } from 'react'
import { lang, query, send } from './frame'
const HeroDemoView = lazy(async () => ({
  default: (await import('../apps/web/src/landing/components/hero-demo')).HeroDemoView,
}))
const requestedApp = query.get('app')
const item = requestedApp ? previewApps.find((a) => a.id === requestedApp) : undefined
const surface =
  (['home', 'runtime', 'apps', 'explore', 'chat', 'integrations', 'cloud'] as const).find(
    (s) => s === query.get('view'),
  ) || (item ? 'apps' : 'home')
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
      screen:
        item.id === 'nimi.odd-bureau' || (item.id === 'nimi.zhiyu' && query.has('person'))
          ? 'discovery'
          : 'home',
    }
  : undefined

function Desktop() {
  const { preview } = useHeroDemoSession()
  useEffect(() => send('active', preview?.appId || ''), [preview?.appId])
  return <HeroDemoView expanded stageActive inlinePreview />
}

export default function Workspace() {
  if (query.has('cap') || (query.has('app') && !item))
    return <p>{lang === 'zh' ? '找不到这份示例。' : 'Example unavailable.'}</p>
  return (
    <div className="story-site desktop-view">
      <HeroDemoSessionProvider
        demo={initialDemo}
        initialView={surface === 'apps' && focused ? 'access' : undefined}
        initialSurface={surface}
        initialTarget={
          surface === 'explore'
            ? 'characters'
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
