import { useEffect } from 'react'
import { PLATFORM_CAPABILITIES } from '../apps/web/src/pages/platform-capability-samples'
import {
  PlatformCapabilityRichStage,
  PHASE1_RICH_CAPABILITIES,
} from '../apps/web/src/pages/platform-capability-stages'
import { PlatformCapabilityAudioStage } from '../apps/web/src/pages/platform-capability-audio-stages'
import { query, lang, send } from './frame'
const cap = Object.values(PLATFORM_CAPABILITIES)
  .flat()
  .find((k) => k === query.get('cap'))
export default function Lab() {
  useEffect(() => {
    send('ready')
  }, [])
  if (cap)
    return (
      <div className="story-site public-site-shell public-platform-page lab-view">
        <section className="platform-lab-main">
          <div className="platform-lab-stage is-rich-stage" data-sample={cap}>
            <div className="platform-lab-hero-stage">
              {PHASE1_RICH_CAPABILITIES.has(cap) ? (
                <PlatformCapabilityRichStage capability={cap} locale={lang} />
              ) : (
                <PlatformCapabilityAudioStage capability={cap} locale={lang} />
              )}
            </div>
          </div>
        </section>
      </div>
    )
  return <p>{lang === 'zh' ? '找不到这项能力。' : 'Example unavailable.'}</p>
}
