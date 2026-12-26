import { lazy, useEffect } from 'react'
import { PLATFORM_CAPABILITIES } from '../apps/web/src/pages/platform-capability-samples'
import {
  PlatformCapabilityRichStage,
  PHASE1_RICH_CAPABILITIES,
} from '../apps/web/src/pages/platform-capability-stages'
import { PlatformCapabilityAudioStage } from '../apps/web/src/pages/platform-capability-audio-stages'
import { query, lang, send } from './frame'
import Sound from './media/sound'
import Film from './media/film'
import Analysis from './analysis'
import type { LandingLocale } from '../apps/web/src/landing/i18n/locale'

const Face = lazy(() => import('./face'))
const Spatial = lazy(() => import('./spatial'))
const capabilities = Object.values(PLATFORM_CAPABILITIES).flat()

export default function Lab({
  sample = query.get('cap') ?? '',
  locale = lang,
}: {
  sample?: string
  locale?: LandingLocale
}) {
  useEffect(() => {
    send('ready')
  }, [])
  const cap = capabilities.find((id) => id === sample)
  let stage
  if (sample === 'vision.head_reconstruct' || sample === 'vision.face_track') {
    stage = <Face key={sample} sample={sample} locale={locale} />
  } else if (sample === 'world.generate' || sample === 'image.normal_map') {
    stage = <Spatial sample={sample} locale={locale} />
  } else if (sample === 'video.transform' || sample === 'video.portrait.animate') {
    stage = <Film key={sample} sample={sample} locale={locale} />
  } else if (sample === 'audio.sound_effect.generate') {
    stage = <Sound sample={sample} locale={locale} />
  } else if (
    sample === 'text.rerank' ||
    sample === 'document.layout' ||
    sample === 'document.ocr' ||
    sample === 'vision.hand_landmarks'
  ) {
    stage = <Analysis sample={sample} locale={locale} />
  } else if (cap) {
    stage = PHASE1_RICH_CAPABILITIES.has(cap) ? (
      <PlatformCapabilityRichStage capability={cap} locale={locale} />
    ) : (
      <PlatformCapabilityAudioStage capability={cap} locale={locale} />
    )
  } else {
    return <p>{locale === 'zh' ? '找不到这项能力。' : 'Example unavailable.'}</p>
  }
  return (
    <div className="story-site public-site-shell public-platform-page lab-view">
      <section className="platform-lab-main">
        <div className="platform-lab-stage is-rich-stage" data-sample={sample}>
          <div className="platform-lab-hero-stage">{stage}</div>
        </div>
      </section>
    </div>
  )
}
