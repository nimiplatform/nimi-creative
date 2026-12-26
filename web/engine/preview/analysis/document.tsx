import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import { Check, ChevronLeft, ChevronRight, Copy, Search, ZoomIn, ZoomOut } from 'lucide-react'
import type { Translate } from './index'
import regions from './regions.json'
import paragraphs from './words.json'

const sheet = '/lab/analysis/tide.webp'
const fullPage = '0 0 1440 1860'

function Scan({ viewBox = fullPage, children }: { viewBox?: string; children?: ReactNode }) {
  return (
    <svg viewBox={viewBox} className="na-sheet" aria-hidden="true">
      <image href={sheet} width={1440} height={1860} />
      {children}
    </svg>
  )
}

// PP-DocLayout-S (stefanj0 ONNX export), score >= 0.55, ordered by column.
export function Layout({ t }: { t: Translate }) {
  const [index, setIndex] = useState(() => regions.findIndex((area) => area.label === 'table'))
  const current = regions[index]!
  const labels: Record<string, string> = {
    header: t('页眉', 'Header'),
    title: t('标题', 'Title'),
    text: t('正文', 'Text'),
    abstract: t('摘要', 'Abstract'),
    heading: t('小标题', 'Heading'),
    table: t('表格', 'Table'),
    tableTitle: t('表题', 'Table title'),
    chart: t('图表', 'Chart'),
    footer: t('页脚', 'Footer'),
    number: t('页码', 'Page number'),
  }
  const { x, y, w, h } = current
  const crop = [x - 16, y - 13, w + 32, h + 26].join(' ')
  return (
    <div className="na na-document na-layout">
      <div className="na-desk">
        <Scan>
          {regions.map((area, i) => (
            <rect
              key={i}
              x={area.x}
              y={area.y}
              width={area.w}
              height={area.h}
              className={'na-' + area.label}
              data-selected={i === index}
              onClick={() => setIndex(i)}
            />
          ))}
        </Scan>
      </div>
      <div className="na-areas">
        <small>PP-DocLayout-S</small>
        <h2>
          {regions.length}
          {t(' 个版面区域', ' regions')}
        </h2>
        <div className="na-presets">
          {['title', 'text', 'table', 'chart'].map((label) => (
            <button
              key={label}
              aria-pressed={current.label === label}
              onClick={() =>
                setIndex(
                  regions.findIndex(
                    (area) => area.label === label && (label !== 'text' || area.y > 600),
                  ),
                )
              }
            >
              {labels[label]}
            </button>
          ))}
        </div>
      </div>
      <div className="na-crop">
        <div className="na-dial">
          <button
            aria-label={t('上一区域', 'Previous region')}
            onClick={() => setIndex((index + regions.length - 1) % regions.length)}
          >
            <ChevronLeft size={18} />
          </button>
          <output>
            <strong>{labels[current.label]}</strong> {index + 1} / {regions.length}
          </output>
          <button
            aria-label={t('下一区域', 'Next region')}
            onClick={() => setIndex((index + 1) % regions.length)}
          >
            <ChevronRight size={18} />
          </button>
        </div>
        <div className="na-paper">
          <svg
            viewBox={crop}
            style={{ maxWidth: (w + 32) * 1.5 }}
            role="img"
            aria-label={t('选中区域的原图', 'Selected region') + ' · ' + labels[current.label]}
          >
            <svg x={x - 16} y={y - 13} width={w + 32} height={h + 26} viewBox={crop} overflow="hidden">
              <image href={sheet} width={1440} height={1860} />
            </svg>
          </svg>
        </div>
        <div className="na-stats">
          <span>
            {w} × {h} px
          </span>
          <span>
            {t('置信度', 'Confidence')} {(current.score * 100).toFixed(1)}%
          </span>
        </div>
      </div>
    </div>
  )
}

// Tesseract 5.5.0 English TSV. Preserve detected words and boxes as-is,
// grouped by region (table rows separately), excluding page furniture and the plot.
const transcript = paragraphs.map((row) => row.map((word) => word.text).join(' ')).join('\n')
const words = paragraphs.flat()
const searchable = transcript.toLowerCase().replaceAll('\n', ' ')
let offset = 0
const ends = words.map((w) => {
  offset += w.text.length + 1
  return offset - 1
})

function findMatches(term: string) {
  const query = term.trim().toLowerCase()
  const matches: typeof paragraphs = []
  if (!query) return matches
  let i = 0
  for (
    let start = searchable.indexOf(query);
    start !== -1;
    start = searchable.indexOf(query, ends[i]!)
  ) {
    while (ends[i]! <= start) i++
    const first = i
    while (ends[i]! < start + query.length) i++
    matches.push(words.slice(first, i + 1))
  }
  return matches
}

export function OCR({ t }: { t: Translate }) {
  const [query, setQuery] = useState('tide')
  const [index, setIndex] = useState(0)
  const [zoom, setZoom] = useState(() => matchMedia('(max-width: 580px)').matches)
  const [copyState, setCopyState] = useState<'ready' | 'copied' | 'manual'>('ready')
  const text = useRef<HTMLDivElement>(null)
  const matches = findMatches(query)
  const active = matches[index]
  const marked = new Set(matches.flat())
  const selected = active?.[0]
  const focus =
    selected &&
    (paragraphs[0]!.includes(selected)
      ? '0 0 1440 630'
      : [
          Math.max(0, Math.min(840, selected.x + selected.w / 2 - 300)),
          Math.max(0, Math.min(1520, selected.y - 140)),
          600,
          340,
        ].join(' '))
  const move = (by: number) => setIndex((index + by + matches.length) % matches.length)
  useEffect(() => {
    const pane = text.current!
    const mark = pane.querySelector<HTMLElement>('[data-current=true]')
    pane.scrollTop = mark ? Math.max(0, mark.offsetTop - pane.clientHeight * 0.35) : 0
  }, [selected])
  useEffect(() => {
    if (copyState !== 'ready') {
      const id = setTimeout(() => setCopyState('ready'), 3000)
      return () => clearTimeout(id)
    }
    return undefined
  }, [copyState])

  async function copyText() {
    try {
      await navigator.clipboard.writeText(transcript)
      setCopyState('copied')
    } catch {
      if (text.current) {
        window.getSelection()?.selectAllChildren(text.current)
        setCopyState('manual')
      }
    }
  }
  const boxes = matches.map((match, i) =>
    match.map((word, j) => (
      <rect
        key={i + '-' + j}
        x={word.x - 4}
        y={word.y - 5}
        width={word.w + 8}
        height={word.h + 10}
        data-selected={i === index}
        onClick={() => setIndex(i)}
      />
    )),
  )
  return (
    <div className="na na-document na-ocr">
      <div className="na-desk">
        <Scan viewBox={zoom ? focus : undefined}>{boxes}</Scan>
        <button
          className="na-zoom"
          aria-pressed={zoom}
          disabled={!focus}
          aria-label={t('放大匹配位置', 'Zoom to match')}
          onClick={() => setZoom(!zoom)}
        >
          {zoom ? <ZoomOut size={19} /> : <ZoomIn size={19} />}
        </button>
      </div>
      <div className="na-search">
        <Search size={17} />
        <input
          type="search"
          value={query}
          aria-label={t('在识别结果中搜索', 'Search recognized text')}
          placeholder={t('搜索英文原文', 'Search the page')}
          onChange={(e) => {
            setQuery(e.currentTarget.value)
            setIndex(0)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && matches.length) move(e.shiftKey ? -1 : 1)
          }}
        />
        <output>{matches.length ? index + 1 + ' / ' + matches.length : t('无匹配', 'No hits')}</output>
        <button
          disabled={matches.length < 2}
          onClick={() => move(-1)}
          aria-label={t('上一处', 'Previous match')}
        >
          <ChevronLeft size={17} />
        </button>
        <button
          disabled={matches.length < 2}
          onClick={() => move(1)}
          aria-label={t('下一处', 'Next match')}
        >
          <ChevronRight size={17} />
        </button>
      </div>
      <div className="na-text" ref={text} tabIndex={0} lang="en">
        {paragraphs.map((row, i) => (
          <p key={i}>
            {row.map((word, j) => (
              <Fragment key={j}>
                {j > 0 && ' '}
                {marked.has(word) ? (
                  <mark data-current={active?.includes(word)}>{word.text}</mark>
                ) : (
                  word.text
                )}
              </Fragment>
            ))}
          </p>
        ))}
      </div>
      <div className="na-stats">
        <small>
          Tesseract · {words.length}
          {t(' 词', ' words')}
        </small>
        <button onClick={copyText} aria-live="polite">
          {copyState === 'copied' ? <Check size={16} /> : <Copy size={16} />}
          {copyState === 'manual'
            ? t('请手动复制', 'Copy manually')
            : copyState === 'copied'
              ? t('已复制', 'Copied')
              : t('复制文字', 'Copy text')}
        </button>
      </div>
    </div>
  )
}
