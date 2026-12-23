import { HeroDemoSessionProvider } from '../apps/web/src/landing/components/hero-demo-session'
import { useHeroDemoSession } from '../apps/web/src/landing/components/hero-demo-context'
import { DemoAppPreview } from '../apps/web/src/landing/components/demo-app-preview'
import { createCoreHeroDemo } from '../apps/web/src/landing/content/core-hero-demo'
import { getStoryCopy, type StoryKey } from '../apps/web/src/landing/content/story-copy'
import { DEFAULT_STORY_AGENT } from '../apps/web/src/landing/content/story-model'
import { previewApps } from '../apps/web/src/landing/content/preview-apps'
import { useEffect, lazy } from 'react'
import { lang, query, send, exit } from './frame'
const HeroDemoView = lazy(async () => ({
  default: (await import('../apps/web/src/landing/components/hero-demo')).HeroDemoView,
}))
const copy = getStoryCopy(lang)
const t = (k: StoryKey) => copy[k]
const item = previewApps.find((a) => a.id === query.get('app'))
const surface =
  (['home', 'runtime', 'apps', 'explore', 'chat', 'integrations', 'cloud'] as const).find(
    (s) => s === query.get('view'),
  ) || 'home'
const initialDemo = createCoreHeroDemo(lang)
const focus = query.get('focus')
const focused = (
  surface === 'runtime'
    ? initialDemo.home.capabilities
    : surface === 'apps'
      ? initialDemo.apps.items
      : []
).find((row) => row.id === focus)
const continuity = {
  partnerId: DEFAULT_STORY_AGENT,
  zhiyuWindowTitle: t('hero.zhiyuWindowTitle'),
  ariaLabel: t('hero.continuityAriaLabel'),
  quickSendLabel: t('hero.continuityQuickSend'),
  viewSyncedLabel: t('hero.continuityViewSynced'),
  sampleText: t('hero.continuitySampleText'),
  sampleReply: t('hero.continuitySampleReply'),
  tabZhiyu: lang === 'zh' ? '织羽' : 'Zhiyu',
  tabHomeChat: lang === 'zh' ? '接着聊' : 'Resume',
  tabHomeOverview: 'Home',
  formatSyncedBadge: (n: number) => t('hero.continuitySyncedBadge').replace('{count}', String(n)),
  guide:
    surface !== 'home'
      ? undefined
      : {
          formatStepLabel: (n: number) => t('hero.guideStepLabel').replace('{step}', String(n)),
          skipLabel: t('hero.guideSkip'),
          step1Title: t('hero.guideStep1Title'),
          step1Action: t('hero.guideStep1Action'),
          step2Title: t('hero.guideStep2Title'),
          step2Action: t('hero.guideStep2Action'),
          step3Title: t('hero.guideStep3Title'),
          step3Action: t('hero.guideStep3Action'),
          doneText: t('hero.guideDoneText'),
        },
}
function Desktop() {
  const session = useHeroDemoSession()
  const { demo, preview } = session
  useEffect(() => send('active', item?.id || preview?.appId || ''), [preview?.appId])
  if (item)
    return (
      <DemoAppPreview
        opened={{
          appId: item.id,
          screen:
            item.id === 'nimi.odd-bureau' || (item.id === 'nimi.zhiyu' && query.has('person'))
              ? 'discovery'
              : 'home',
        }}
        inline
        guiding={false}
        apps={demo.apps}
        preview={demo.appPreview}
        onClose={exit}
      />
    )
  return <HeroDemoView expanded stageActive inlinePreview continuitySwitcher={continuity} />
}

export default function Workspace() {
  if (query.has('cap') || (query.has('app') && !item))
    return <p>{lang === 'zh' ? '找不到这份示例。' : 'Example unavailable.'}</p>
  return (
    <div className={item ? 'story-site desktop-view solo' : 'story-site desktop-view'}>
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
      >
        <Desktop />
      </HeroDemoSessionProvider>
    </div>
  )
}
