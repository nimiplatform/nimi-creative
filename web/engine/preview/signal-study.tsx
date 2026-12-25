import { useState } from 'react'
import type { LandingLocale } from '../apps/web/src/landing/i18n/locale'
import type { CapabilityId } from '../apps/web/src/pages/platform-capability-samples'

// The supplied archive omits these recordings. Illustrate the data contract
// visually, without any media request, playback, or inference.
export function SignalStudy({
  locale,
  capability,
}: {
  locale: LandingLocale
  capability: CapabilityId
}) {
  const t = (zh: string, en: string) => (locale === 'zh' ? zh : en)
  const [mask, setMask] = useState(15)
  const [choice, setChoice] = useState(0)
  const [amount, setAmount] = useState(60)
  const bands = [t('人声', 'Vocals'), t('鼓', 'Drums'), t('低音', 'Bass'), t('其余', 'Other')]
  const colors = ['#386ac4', '#d15129', '#7d4eb7', '#0b8068']
  const separate = capability === 'audio.separate',
    convert = capability === 'audio.voice.convert',
    detect = capability === 'music.transcribe'
  const labels = convert
    ? [t('输入声线', 'Source voice'), t('目标声线', 'Target voice')]
    : [t('开始', 'Start'), t('处理中', 'Processing'), t('交付', 'Delivery')]
  const levels = [
    0.32, 0.77, 0.93, 0.14, 0.44, 0.72, 0.46, 0.84, 0.65, 0.92, 0.37, 0.71, 0.95, 0.63, 0.41, 0.24, 0.78,
    0.93, 0.56, 0.73, 0.24, 0.87, 0.63, 0.96, 0.34, 0.48, 0.19, 0.68,
  ]
  const track = (seed: number) => (
    <div className="signal-track" style={{ color: colors[seed] }} aria-hidden="true">
      {levels.map((_, i) => (
        <i
          key={i}
          style={{
            height: 12 + levels[(i + seed * 5) % levels.length]! * 86 + '%',
            opacity: detect && levels[i]! * 100 < amount ? 0.14 : 1,
          }}
        />
      ))}
    </div>
  )
  return (
    <div className="signal">
      <div className="signal-head">
        <strong>{t('无声交互流程图', 'Silent workflow diagram')}</strong>
        <span>
          {t(
            '仅演示步骤与参数变化 · 不播放音频，不发起任务',
            'Visualizes workflow stages only · No audio playback or model run',
          )}
        </span>
      </div>
      {separate ? (
        <>
          <p>
            {t(
              '逐层开关，查看一次分离会留下哪些独立声部。',
              'Toggle layers to see what a separation job can keep independently.',
            )}
          </p>
          {bands.map((b, i) => (
            <button key={b} aria-pressed={!!(mask & (1 << i))} onClick={() => setMask(mask ^ (1 << i))}>
              {b}
              {track(i)}
            </button>
          ))}
          <output>
            {t('当前选择', 'Selected')}　{bands.filter((_, i) => mask & (1 << i)).join(' + ') || '—'}
          </output>
        </>
      ) : detect ? (
        <>
          <p>
            {t(
              '提高识别门槛，看看哪些候选事件会被忽略。',
              'Raise the confidence cutoff to screen out weaker detections.',
            )}
          </p>
          {track(2)}
          <label>
            {t('置信度门槛', 'Confidence threshold')}　{amount}%
            <input
              type="range"
              min="0"
              max="100"
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
            />
          </label>
          <output>
            {t('保留的候选事件', 'Events kept')}　{levels.filter((n) => n * 100 >= amount).length} /{' '}
            {levels.length}
          </output>
          <p>
            {t(
              '弱信号也可能是有意的细节。导出之前仍要人工校对。',
              'A faint signal can be intentional. Review detected events before export.',
            )}
          </p>
        </>
      ) : (
        <>
          <p>
            {convert
              ? t(
                  '对照两个阶段。输入的时长保持不变，改变的是表达声音的特征。',
                  'Compare two stages. Timing is retained while vocal characteristics change.',
                )
              : t(
                  '查看一次生成请求经过的阶段。这里没有发起任务。',
                  'Inspect the stages of a generation request. No job is sent.',
                )}
          </p>
          {track(convert ? choice : choice + 1)}
          <div className="signal-switch">
            {labels.map((s, i) => (
              <button key={s} aria-pressed={choice === i} onClick={() => setChoice(i)}>
                {s}
              </button>
            ))}
          </div>
          <output>
            {convert
              ? choice
                ? t(
                    '输出 · 切换音色不代表取得声音的使用许可。',
                    'Output · A change of timbre grants no right to use a voice.',
                  )
                : t(
                    '输入 · 先确认对原始材料和目标声音都有授权。',
                    'Input · Check permission for both the source material and target voice.',
                  )
              : [
                  t('核对任务条件与提供方。', 'Check the provider and task requirements.'),
                  t(
                    '授权后才由模型处理。中途状态不能当作成功交付。',
                    'Processing requires permission. Progress is not a finished result.',
                  ),
                  t(
                    '音频文件与可编辑的制作工程是两种不同的成果。',
                    'An audio file and an editable project are different deliverables.',
                  ),
                ][choice]}
          </output>
        </>
      )}
    </div>
  )
}
