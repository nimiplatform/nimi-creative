import { useState } from 'react'
import { ArrowRight, Bike, Ship, Ticket } from 'lucide-react'
import { Layout, OCR } from './document'
import Hand from './hand'
import ranking from './ranking.json'
import './analysis.css'

export type Translate = (zh: string, en: string) => string

export default function Analysis({ sample, locale }: { sample: string; locale: 'zh' | 'en' }) {
  const t: Translate = (zh, en) => (locale === 'zh' ? zh : en)
  switch (sample) {
    case 'text.rerank':
      return <Rerank data={ranking[locale]} t={t} />
    case 'document.layout':
      return <Layout t={t} />
    case 'document.ocr':
      return <OCR t={t} />
    case 'vision.hand_landmarks':
      return <Hand t={t} />
    default:
      return null
  }
}

// The original passage order also indexes each score array. Scores are sigmoid(logit)
// for each (question, passage text) pair from Horizon-Labs/multilingual-reranker-small.
function Rerank({ data, t }: { data: typeof ranking.en; t: Translate }) {
  const [question, setQuestion] = useState(0)
  const [picked, setPicked] = useState<number>()
  const query = data.queries[question]!
  const source = data.passages.map((_, i) => i)
  const order = source.slice().sort((a, b) => query.scores[b]! - query.scores[a]!)
  const active = picked ?? order[0]!
  const passage = data.passages[active]!
  const position = order.indexOf(active)
  const line = (id: number) => {
    const from = id + 0.5
    const to = order.indexOf(id) + 0.5
    return 'M 0 ' + from + ' C 0.46 ' + from + ' 0.54 ' + to + ' 1 ' + to
  }
  return (
    <div className="na na-rank">
      <div className="na-top">
        <small>{t('渡轮指南', 'Ferry guide')} · Horizon Labs</small>
        <div className="na-tabs" role="group" aria-label={t('换个问题', 'Choose a question')}>
          {data.queries.map(({ label }, i) => {
            const Icon = [Ticket, Bike, Ship][i]!
            return (
              <button
                key={label}
                aria-pressed={question === i}
                onClick={() => {
                  setQuestion(i)
                  setPicked(undefined)
                }}
              >
                <Icon size={16} />
                {label}
              </button>
            )
          })}
        </div>
      </div>
      <h2>{query.text}</h2>
      <div className="na-columns">
        <span>{t('原始顺序', 'Original')}</span>
        <span>{t('重排后', 'Reranked')}</span>
        <span>{t('相关得分', 'Score')}</span>
      </div>
      <div className="na-flow">
        <svg viewBox={'0 0 1 ' + source.length} preserveAspectRatio="none" aria-hidden="true">
          {source.map((i) => (
            <path key={i} d={line(i)} />
          ))}
          <path className="na-wire" key={question + '-' + active} d={line(active)} />
        </svg>
        {source.map((i) => (
          <button
            key={i}
            style={{ gridRow: i + 1, gridColumn: 1 }}
            aria-pressed={active === i}
            onClick={() => setPicked(i)}
          >
            <b>{i + 1}</b>
            {data.passages[i]!.title}
          </button>
        ))}
        {order.map((id, rank) => {
          const score = query.scores[id]!
          return (
            <button
              key={'r' + id}
              style={{ gridRow: rank + 1, gridColumn: 3 }}
              aria-pressed={active === id}
              onClick={() => setPicked(id)}
            >
              <b>{rank + 1}</b>
              {data.passages[id]!.title}
              <span className="na-score" title={score.toFixed(6)}>
                {score < 0.001 ? '<0.001' : score.toFixed(3)}
                <i>
                  <span style={{ width: score * 100 + '%' }} />
                </i>
              </span>
            </button>
          )
        })}
      </div>
      <output className="na-passage">
        <strong>
          {active + 1} <ArrowRight size={17} /> {position + 1}
        </strong>
        <span>{passage.text}</span>
      </output>
    </div>
  )
}
