import { useEffect, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { NimiMotionProvider } from '@nimiplatform/kit/ui'
import { DemoErrorBoundary } from '../apps/web/src/landing/components/demo-error-boundary'
import '../apps/web/src/foundation.css'
import './window.css'
import { query, lang, exit } from './frame'
const WindowBody = lazy(() => (query.has('cap') ? import('./lab') : import('./workspace')))
function Experience() {
  useEffect(() => {
    // Let the browser dismiss the open picker before the app or the preview handles Escape.
    function pickerKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && e.target instanceof HTMLOptionElement) e.stopPropagation()
    }
    function cancel(e: KeyboardEvent) {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      const blockers = document.querySelectorAll(
        '[role=dialog],dialog[open],[role=listbox],[data-demo-nested-dialog],[role=menu],[data-demo-app-id]',
      )
      for (const el of blockers) {
        if (el.getAttribute('data-state') === 'closed') continue
        if (el.closest('[aria-hidden="true"]')) continue
        return
      }
      exit()
    }
    document.addEventListener('keydown', pickerKey, true)
    window.addEventListener('keydown', cancel)
    return () => {
      document.removeEventListener('keydown', pickerKey, true)
      window.removeEventListener('keydown', cancel)
    }
  }, [])
  return <WindowBody />
}
document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN'
document.documentElement.dataset.nimiScheme = 'light'
createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <NimiMotionProvider>
      <DemoErrorBoundary
        fallback={
          <p role="alert">
            {lang === 'zh' ? '示例加载出错，请重试。' : 'Could not load preview. Try again.'}
          </p>
        }
      >
        <Suspense fallback={null}>
          <Experience />
        </Suspense>
      </DemoErrorBoundary>
    </NimiMotionProvider>
  </BrowserRouter>,
)
