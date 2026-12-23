import { useEffect, useLayoutEffect, useRef } from 'react'
export type Note = { title: string; body: string }
type Copy = { pages: Note[]; index: number; minutes?: number }
const local = (data: object) => {
  if (window !== parent) parent.postMessage({ channel: 'nimi-demo', ...data }, location.origin)
}

// Only real changes become recoverable. Opening an example must not create a note.
export function useCopies(
  app: 'note-gen' | 'open-notebook',
  pages: Note[],
  index: number,
  restore: (copy: Copy) => void,
) {
  const previous = useRef(pages)
  const initial = useRef(restore)
  const skip = useRef(false)
  useLayoutEffect(() => {
    if (previous.current === pages) return
    previous.current = pages
    if (skip.current) {
      skip.current = false
      return
    }
    local({ type: 'work-edited', app, pages, index })
  }, [app, pages, index])
  useEffect(() => {
    const receive = (e: MessageEvent) => {
      const d = e.data
      if (
        window === parent ||
        e.source !== parent ||
        e.origin !== location.origin ||
        d?.channel !== 'nimi-demo' ||
        d.type !== 'draft-copy' ||
        d.app !== app
      )
        return
      if (
        !Array.isArray(d.pages) ||
        !d.pages.length ||
        !d.pages.every((n: Note) => typeof n?.title === 'string' && typeof n?.body === 'string') ||
        !Number.isInteger(d.index) ||
        !d.pages[d.index]
      )
        return
      if (
        d.minutes != null &&
        (!Number.isInteger(d.minutes) || d.minutes < 10 || d.minutes > 40 || d.minutes % 5)
      )
        return
      window.removeEventListener('message', receive)
      skip.current = true
      initial.current(d)
    }
    window.addEventListener('message', receive)
    local({ type: 'editor-ready', app })
    return () => window.removeEventListener('message', receive)
  }, [app])
}
export function egretStudy(minutes: number, zh: boolean) {
  const rate = Number((180 / minutes).toFixed(1))
  const t = (a: string, b: string) => (zh ? a : b)
  return {
    name: t('日出时的白鹭', 'Egrets at sunrise'),
    question: t('哪一岸更常见到白鹭？', 'Where were egrets spotted more often?'),
    sources: [
      {
        name: t('日出计数 · 观测图', 'Sunrise count · Field figure'),
        type: t('Open Notebook 发行画面', 'Open Notebook gallery'),
        text: t(
          '西岸 18 只，东岸 11 只。画面未给出两边的观测时长。',
          'West 18, east 11. The figure does not specify observation times.',
        ),
      },
      {
        name: t('两岸观测时长', 'Observation times'),
        type: t('本站试算 · 假设', 'Site exercise · Assumption'),
        text: t(
          '假设西岸看了 ' + minutes + ' 分钟，东岸看了 10 分钟。',
          'Assume ' + minutes + ' minutes in the west and 10 minutes in the east.',
        ),
      },
      {
        name: t('怎样比较两岸', 'Comparing the banks'),
        type: t('计算方法', 'Method'),
        text: t(
          '记录数除以观测分钟数，再乘以十。视野、天气和重复计数也会影响结果。',
          'Divide each count by the minutes observed and multiply by ten. Weather, visibility and repeat sightings can affect the result.',
        ),
      },
    ],
    answer: t(
      '西岸总数多了 7 只。按假设时长折算，西岸每十分钟记录 ' +
        rate +
        ' 只，东岸 11 只。这种情况下，' +
        (rate > 11 ? '西' : '东') +
        '岸的记录频率更高。无法由此推断两岸的种群数量。',
      'The west had seven more sightings overall. Under these assumptions the west recorded ' +
        rate +
        ' sightings per ten minutes and the east recorded 11. The ' +
        (rate > 11 ? 'west' : 'east') +
        ' had the higher rate. This says little about population size.',
    ),
  }
}

// Triggered synchronously by the editor's download button. In our trusted,
// same-origin window, start the download from the document hosting the frame.
// Firefox treats blob navigation in a frame as a parent frame-src check.
// A standalone editor uses its own document. No new cross-origin message.
export function downloadMarkdown(name: 'Notebook.md' | 'Nimi-notes.md', text: string) {
  const doc = window.frameElement?.ownerDocument ?? document
  const links = doc.defaultView?.URL ?? URL
  const link = doc.createElement('a')
  link.href = links.createObjectURL(new Blob([text], { type: 'text/markdown;charset=utf-8' }))
  link.download = name
  link.click()
  ;(doc.defaultView ?? window).setTimeout(() => links.revokeObjectURL(link.href), 8000)
}
