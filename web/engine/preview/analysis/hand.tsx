import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Translate } from './index'
import landmarks from './landmarks.json'

// MediaPipe Hand Landmarker, float16 v1. Image x/y are in pixels.
// Relative z uses the input width as its scale and the wrist as its origin.
const paths = [
  [0, 1, 2, 3, 4],
  [5, 6, 7, 8],
  [9, 10, 11, 12],
  [13, 14, 15, 16],
  [17, 18, 19, 20],
]
const palm = [0, 5, 9, 13, 17, 0]

function pointName(i: number, t: Translate) {
  if (!i) return t('手腕', 'Wrist')
  const finger = Math.floor((i - 1) / 4)
  const part = (i - 1) % 4
  const names = [
    t('拇指', 'Thumb'),
    t('食指', 'Index'),
    t('中指', 'Middle'),
    t('无名指', 'Ring'),
    t('小指', 'Little'),
  ]
  const joints =
    finger === 0
      ? [t('腕掌关节', 'CMC'), t('掌指关节', 'MCP'), t('指间关节', 'IP')]
      : [t('掌指关节', 'MCP'), t('近端指间关节', 'PIP'), t('远端指间关节', 'DIP')]
  return names[finger] + ' · ' + (part === 3 ? t('指尖', 'tip') : joints[part])
}

export default function Hand({ t }: { t: Translate }) {
  const [mode, setMode] = useState(1)
  const [point, setPoint] = useState(8)
  const [yaw, setYaw] = useState(28)
  const angle = mode === 2 ? (yaw * Math.PI) / 180 : 0
  const positions = landmarks.map(([x, y, z]) => [
    720 + (x! - 720) * Math.cos(angle) + z! * 1536 * Math.sin(angle),
    y!,
  ])
  const [x, y, z] = landmarks[point]!
  return (
    <div className="na na-hand" data-mode={mode}>
      <div className="na-top">
        <small>MediaPipe · {t('21 个关键点', '21 landmarks')}</small>
        <div className="na-tabs" role="group" aria-label={t('显示方式', 'View')}>
          {[t('原图', 'Photo'), t('关键点', 'Overlay'), t('骨架', 'Skeleton')].map((label, i) => (
            <button key={label} aria-pressed={i === mode} onClick={() => setMode(i)}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="na-figure">
        <svg
          viewBox="0 0 1536 1024"
          className="na-palm"
          preserveAspectRatio="xMidYMid slice"
          aria-label={t('张开手掌的手部样图', 'An open palm')}
        >
          {mode !== 2 && <image href="/lab/analysis/hand.webp" width="1536" height="1024" />}
          {mode !== 0 && (
            <>
              {[palm, ...paths].map((path, i) => (
                <polyline
                  key={i}
                  points={path.map((id) => positions[id]!.join(',')).join(' ')}
                  className={i > 0 && path.includes(point) ? 'is-active' : undefined}
                />
              ))}
              {positions.map(([cx, cy], i) => (
                <g
                  key={i}
                  role="button"
                  tabIndex={0}
                  aria-pressed={point === i}
                  aria-label={i + ' · ' + pointName(i, t)}
                  onClick={() => setPoint(i)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      setPoint(i)
                    }
                  }}
                >
                  <circle cx={cx} cy={cy} r="35" fill="transparent" />
                  {point === i && (
                    <circle cx={cx} cy={cy} r="32" stroke="#102d39" strokeWidth="4" fill="#a6fcea70" />
                  )}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={point === i ? 18 : 13}
                    stroke="#153946"
                    strokeWidth="5"
                    fill={point === i ? '#7cffe3' : 'white'}
                  />
                </g>
              ))}
            </>
          )}
        </svg>
      </div>
      {mode === 2 && (
        <label className="na-rotate">
          {t('旋转视角', 'Rotate')}
          <input
            type="range"
            min={-75}
            max={75}
            value={yaw}
            onChange={(e) => setYaw(Number(e.currentTarget.value))}
          />
          <span>{yaw}°</span>
        </label>
      )}
      {mode === 0 ? (
        <div className="na-original">
          1536 × 1024 px · {t('AI 生成的手部样图', 'AI-generated sample')}
        </div>
      ) : (
        <div className="na-dial">
          <button aria-label={t('上一点', 'Previous point')} onClick={() => setPoint((point + 20) % 21)}>
            <ChevronLeft size={19} />
          </button>
          <output>
            <strong>
              <b>{String(point).padStart(2, '0')}</b> {pointName(point, t)}
            </strong>
            <span>
              x {x}px　y {y}px　{t('相对深度', 'rel. z')} {z}
            </span>
          </output>
          <button aria-label={t('下一点', 'Next point')} onClick={() => setPoint((point + 1) % 21)}>
            <ChevronRight size={19} />
          </button>
        </div>
      )}
    </div>
  )
}
