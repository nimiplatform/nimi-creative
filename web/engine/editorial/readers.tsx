import { createRoot } from 'react-dom/client'
import { DualWindowDemo } from './dual-window'
export function mount(root: HTMLElement, lang: 'zh' | 'en') {
  createRoot(root).render(<DualWindowDemo locale={lang} />)
}
