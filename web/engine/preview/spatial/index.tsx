import { Island } from './island'
import { Material } from './material'
import './spatial.css'

export type T = (zh: string, en: string) => string

export default function Spatial({ sample, locale }: { sample: string; locale: 'zh' | 'en' }) {
  const t: T = (zh, en) => (locale === 'zh' ? zh : en)
  return sample === 'world.generate' ? <Island t={t} /> : <Material t={t} />
}
