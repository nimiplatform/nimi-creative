import { useEffect, useRef, useState } from 'react';
import FilmStage from '../../../../preview/media/film';
import embeddings from '../../../../preview/analysis/text-embeddings.json';
import { createJevSearchPreviewContent } from '../landing/content/landing-content.third-party.js';
import { jevSearchMessagesZh } from '../landing/content/app-preview-copy/jevSearch.zh.js';
import { jevSearchMessagesEn } from '../landing/content/app-preview-copy/jevSearch.en.js';
import { createPreviewTranslate } from '../landing/i18n/preview-messages.js';
import '../../../../preview/analysis/analysis.css';
import '../../../../preview/analysis/text.css';
import {
  Check,
  Code2,
  Crosshair,
  Film,
  Lock,
  MoveHorizontal,
  Search,
  Sparkles,
  Wrench,
} from 'lucide-react';
import type { LandingLocale } from '../landing/i18n/locale.js';
import type { CapabilityId } from './platform-capability-samples.js';

export const PHASE1_RICH_CAPABILITIES = new Set<CapabilityId>([
  'text.generate',
  'text.embed',
  'text.decide',
  'text.annotate',
  'image.generate',
  'image.upscale',
  'image.face_swap',
  'vision.locate',
  'video.generate',
  'video.upscale',
  'video.face_swap',
]);

interface BeforeAfterSliderProps {
  beforeSrc: string;
  afterSrc: string;
  beforeAlt: string;
  afterAlt: string;
  beforeLabel: string;
  afterLabel: string;
  dragHint: string;
  ariaLabel: string;
  initialPosition?: number;
  position?: number;
  onPositionChange?: (value: number) => void;
  overlayTopRight?: React.ReactNode;
  overlayBottom?: React.ReactNode;
  className?: string;
}

function BeforeAfterSlider({
  beforeSrc,
  afterSrc,
  beforeAlt,
  afterAlt,
  beforeLabel,
  afterLabel,
  dragHint,
  ariaLabel,
  initialPosition = 50,
  position: controlledPosition,
  onPositionChange,
  overlayTopRight,
  overlayBottom,
  className,
}: BeforeAfterSliderProps) {
  const [internalPosition, setInternalPosition] = useState(initialPosition);
  const [isDragging, setIsDragging] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const grabOffsetPxRef = useRef(0);

  const split = controlledPosition ?? internalPosition;
  const updateSplit = (next: number) => {
    const clamped = Math.max(6, Math.min(94, Math.round(next)));
    if (onPositionChange) onPositionChange(clamped);
    else setInternalPosition(clamped);
  };

  const updateFromClientX = (clientX: number, offsetPx = 0) => {
    const rect = frameRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const pct = ((clientX - offsetPx - rect.left) / rect.width) * 100;
    updateSplit(pct);
  };

  return (
    <div
      ref={frameRef}
      className={`platform-compare-stage${isDragging ? ' is-dragging' : ''}${className ? ` ${className}` : ''}`}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        const rect = frameRef.current?.getBoundingClientRect();
        if (rect && rect.width > 0) {
          const handleCenterX = rect.left + (split / 100) * rect.width;
          const delta = e.clientX - handleCenterX;
          if (Math.abs(delta) <= 22) {
            grabOffsetPxRef.current = delta;
          } else {
            grabOffsetPxRef.current = 0;
            updateFromClientX(e.clientX, 0);
          }
        }
        e.currentTarget.setPointerCapture(e.pointerId);
        setIsDragging(true);
      }}
      onPointerMove={(e) => {
        if (!isDragging) return;
        updateFromClientX(e.clientX, grabOffsetPxRef.current);
      }}
      onPointerUp={(e) => {
        if (!isDragging) return;
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
        grabOffsetPxRef.current = 0;
        setIsDragging(false);
      }}
      onPointerCancel={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
        grabOffsetPxRef.current = 0;
        setIsDragging(false);
      }}
    >
      {/* After (Right / Enhanced) Base Layer */}
      <img src={afterSrc} alt={afterAlt} className="platform-compare-img" draggable={false} />

      {/* Before (Left / Original) Clipped Layer */}
      <img
        src={beforeSrc}
        alt={beforeAlt}
        className="platform-compare-img is-before"
        style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
        draggable={false}
      />

      {/* Divider Line & Handle (compositor translate3d track) */}
      <div
        className="platform-compare-divider-track"
        style={{ transform: `translate3d(${split}%, 0, 0)` }}
        aria-hidden="true"
      >
        <div className="platform-compare-divider">
          <span className="platform-compare-handle">
            <MoveHorizontal size={14} />
          </span>
        </div>
      </div>

      {/* Accessible Range Control (keyboard-focusable, pointer-events: none so pointer capture runs) */}
      <input
        type="range"
        min={6}
        max={94}
        value={split}
        aria-label={ariaLabel}
        className="platform-compare-range"
        onChange={(e) => updateSplit(Number(e.target.value))}
      />

      {/* Corner Badges */}
      <span className="platform-stage-pill is-before-pill">{beforeLabel}</span>
      <span className="platform-stage-pill is-after-pill">{afterLabel}</span>
      {overlayTopRight}
      {overlayBottom ?? (
        <span className="platform-compare-hint">{dragHint}</span>
      )}
    </div>
  );
}

/* ==========================================================================
   Text samples. All model outputs were captured locally. No inference or tools run in the page.
   ========================================================================== */

function TextGenerateStage({ locale }: { locale: LandingLocale }) {
  const [tab, setTab] = useState<'reply' | 'json' | 'tool'>('reply');
  const tabOrder = ['reply', 'json', 'tool'] as const;
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const isZh = locale === 'zh';

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const idx = tabOrder.indexOf(tab);
    let nextIdx = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') nextIdx = (idx + 1) % tabOrder.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') nextIdx = (idx - 1 + tabOrder.length) % tabOrder.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = tabOrder.length - 1;
    if (nextIdx >= 0) {
      e.preventDefault();
      setTab(tabOrder[nextIdx]!);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  const formats = isZh ? ['自然回答', 'JSON', '工具请求'] : ['Reply', 'JSON', 'Tool request'];
  const prompts = isZh
    ? [
        '描述杯身的颜色、光泽和把手的位置与形状。',
        '把杯子类型、颜色、表面质感和把手方位写成 JSON。',
        '为杯子生成一条物品登记请求。',
      ]
    : [
        'Describe the color, finish and handle of the mug.',
        'Return the object type, color, finish and handle side as JSON.',
        'Prepare a request to catalog this mug.',
      ];
  const result = isZh
    ? '杯身呈明亮的橙色，表面光滑泛着柔和光泽。把手位于右侧，呈圆润的环形设计。'
    : 'The mug has a glossy, vibrant orange finish. Its handle is attached to the right side and curves outward in a smooth, rounded shape.';
  const fields = { object_type: 'mug', color: 'orange', finish: 'glossy ceramic', handle_side: 'right' };
  const args = { name: 'mug', color: 'orange', material: 'ceramic' };
  return (
    <div className="na nt-generate">
      <img
        src="/platform/capabilities/text-generate-mug.webp"
        alt={isZh ? '木桌上的橙色马克杯' : 'An orange mug on a wooden table'}
      />
      <div className="nt-response">
        <div
          className="na-tabs"
          role="tablist"
          aria-label={isZh ? '输出形式' : 'Output format'}
          onKeyDown={handleTabKeyDown}
        >
          {tabOrder.map((key, i) => {
            const Icon = [Sparkles, Code2, Wrench][i]!;
            return (
              <button
                key={key}
                role="tab"
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                aria-selected={tab === key}
                tabIndex={tab === key ? 0 : -1}
                onClick={() => setTab(key)}
              >
                <Icon size={15} />
                {formats[i]}
              </button>
            );
          })}
        </div>
        <div className="nt-answer" role="tabpanel" aria-label={formats[tabOrder.indexOf(tab)]}>
          <strong>{prompts[tabOrder.indexOf(tab)]}</strong>
          {tab === 'reply' ? (
            <p>{result}</p>
          ) : (
            <pre>
              {tab === 'tool' && 'catalog_object\n'}
              {JSON.stringify(tab === 'tool' ? args : fields, null, 2)}
            </pre>
          )}
        </div>
        <small>
          Qwen3.5-4B ·{' '}
          {tab === 'tool'
            ? isZh
              ? '仅生成请求，未执行'
              : 'Request only, not executed'
            : isZh
              ? '读图结果'
              : 'Image analysis'}
        </small>
      </div>
    </div>
  );
}

function VectorStrip({ values }: { values: number[] }) {
  return (
    <span className="nt-stripe" aria-hidden="true">
      {values.map((value, i) => (
        <i
          key={i}
          style={{ background: value < 0 ? '#c66937' : '#007d72', opacity: 0.08 + Math.abs(value) * 11 }}
        />
      ))}
    </span>
  );
}

// Qwen3-Embedding-0.6B Q8_0, last-token pooling. Scores use all 1024 coordinates.
// Preview strips show dimensions 1–48, with sign encoded in color.
function TextEmbedStage({ locale }: { locale: LandingLocale }) {
  const [question, setQuestion] = useState(0);
  const [picked, setPicked] = useState<number>();
  const zh = locale === 'zh';
  const { queries, notes } = embeddings[locale];
  const query = queries[question]!;
  const ranked = notes
    .map((note, id) => ({ ...note, id, score: query.scores[id]! }))
    .sort((a, b) => b.score - a.score);
  const active = picked ?? ranked[0]!.id;
  return (
    <div className="na nt-search">
      <div className="na-top">
        <small>Qwen3-Embedding · 1024 {zh ? '维' : 'dimensions'}</small>
        <div className="na-tabs" role="group" aria-label={zh ? '切换问题' : 'Choose a query'}>
          {queries.map((q, i) => (
            <button
              key={i}
              aria-pressed={question === i}
              onClick={() => {
                setQuestion(i);
                setPicked(undefined);
              }}
            >
              {q.label}
            </button>
          ))}
        </div>
      </div>
      <h2>
        <Search size={18} />
        {query.text}
      </h2>
      <div className="nt-results">
        {ranked.map((item) => (
          <button key={item.id} aria-pressed={active === item.id} onClick={() => setPicked(item.id)}>
            <span>
              <strong>{item.title}</strong>
              <span>{item.text}</span>
            </span>
            <code>{item.score.toFixed(4)}</code>
          </button>
        ))}
      </div>
      <div className="nt-comparison">
        <small>{zh ? '前 48 维' : 'First 48 dimensions'}</small>
        <output>
          {zh ? '余弦相似度' : 'Cosine similarity'} {query.scores[active]!.toFixed(4)}
        </output>
        <span>{zh ? '问题' : 'Query'}</span>
        <VectorStrip values={query.preview} />
        <span>{notes[active]!.title}</span>
        <VectorStrip values={notes[active]!.preview} />
      </div>
    </div>
  );
}

// Use the same authored result sets and independent relevance ratings as the Jev Search tour.
function TextDecideStage({ locale }: { locale: LandingLocale }) {
  const zh = locale === 'zh';
  const [scenario, setScenario] = useState(1);
  const [vote, setVote] = useState<number>();
  const { examples, results } = createJevSearchPreviewContent(
    createPreviewTranslate(zh ? jevSearchMessagesZh : jevSearchMessagesEn),
  );
  const topics = zh ? ['Rust', '笔记本', '论文'] : ['Rust', 'Laptops', 'Papers'];
  const options = results.filter((result) => result.example === scenario).reverse();
  const best = Math.max(...options.map((result) => result.relevance));
  const picked = vote === undefined ? undefined : options[vote];
  return (
    <div className="na nt-choice">
      <div className="na-top">
        <small>Jev Search · {zh ? '相关性评分示例' : 'Sample relevance ratings'}</small>
        <div className="na-tabs" role="group" aria-label={zh ? '切换搜索问题' : 'Search topic'}>
          {topics.map((topic, i) => (
            <button
              key={i}
              aria-pressed={i === scenario}
              onClick={() => {
                setScenario(i);
                setVote(undefined);
              }}
            >
              {topic}
            </button>
          ))}
        </div>
      </div>
      <h2>{examples[scenario]}</h2>
      <div className="nt-options">
        {options.map((option, i) => {
          return (
            <button key={option.title} aria-pressed={i === vote}
              data-best={!!picked && option.relevance === best} onClick={() => setVote(i)}>
              <b>{'ABC'[i]}</b>
              <span><small>{option.source} · {option.url}</small>{option.title}</span>
              {picked && <code>{option.relevance}%</code>}
            </button>
          );
        })}
      </div>
      <output>
        {picked ? (
          <>
            <strong><Check size={16} />{zh ? '你选了' : 'You chose'} {'ABC'[vote!]} · {picked.relevance}%</strong>
            <span>{picked.description}</span>
          </>
        ) : (zh ? '你会先读哪条？选一条，查看每条结果的相关度。' : 'Which would you read first? Pick a result to see the ratings.')}
      </output>
      <small>
        {zh
          ? '每条结果单独评分。分数来自应用演示，未发起搜索或模型调用。'
          : 'Each result has its own preset rating. This demo runs no live search or model.'}
      </small>
    </div>
  );
}

// Sentence boundaries and dependencies from spaCy en_core_web_sm 3.8.0.
function TextAnnotateStage({ locale }: { locale: LandingLocale }) {
  const [split, setSplit] = useState(0);
  const [index, setIndex] = useState(3);
  const zh = locale === 'zh';
  const sentences = ['Passengers wait on the platform.', 'The next train leaves at 10:00.'];
  const words = sentences.join(' ').split(' ');
  const lines = split === 0 ? sentences : [0, 4, 8].map((i) => words.slice(i, i + 4).join(' '));
  const tokens = [
    ['The', 'DET', 'det', 'train', '限定词', 'Determiner'],
    ['next', 'ADJ', 'amod', 'train', '形容词', 'Adjective'],
    ['train', 'NOUN', 'nsubj', 'leaves', '名词，主语', 'Noun, subject'],
    ['leaves', 'VERB', 'ROOT', 'leaves', '动词，句法根', 'Verb, sentence root'],
    ['at', 'ADP', 'prep', 'leaves', '介词', 'Preposition'],
    ['10:00', 'NUM', 'pobj', 'at', '数词，介词宾语', 'Number, object of preposition'],
  ];
  const token = tokens[index]!;
  return (
    <div className="na nt-annotate">
      <div className="nt-frame">
        <img
          src="/platform/capabilities/text-annotate-train.webp"
          alt={zh ? '站台上的列车和旅客' : 'Passengers and a train at the platform'}
        />
        <div className="na-top">
          <small>
            <Film size={15} />
            spaCy · en_core_web_sm
          </small>
          <div className="na-tabs" role="group" aria-label={zh ? '断句方式' : 'Caption breaks'}>
            {[zh ? '按句换行' : 'By sentence', zh ? '每四词换行' : 'Every four words'].map((mode, i) => (
              <button key={i} aria-pressed={i === split} onClick={() => setSplit(i)}>
                {mode}
              </button>
            ))}
          </div>
        </div>
        <div className="nt-caption" lang="en">
          {lines.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </div>
      </div>
      <div className="nt-tokens" role="group" aria-label={zh ? '查看第二句词性' : 'Inspect the second sentence'}>
        {tokens.map(([word, pos], i) => (
          <button key={word} aria-pressed={i === index} onClick={() => setIndex(i)}>
            {word}
            <code>{pos}</code>
          </button>
        ))}
      </div>
      <output>
        <strong>
          {token[0]} · {zh ? token[4] : token[5]}
        </strong>
        <span>
          {token[2]}
          {token[2] !== 'ROOT' && ' → ' + token[3]}
        </span>
      </output>
    </div>
  );
}

/* ==========================================================================
   5. image.generate — Real Blue Mug -> Warm Terracotta Orange Mug Edit Slider
   ========================================================================== */
function ImageGenerateStage({ locale }: { locale: LandingLocale }) {
  const [split, setSplit] = useState(53);
  const isZh = locale === 'zh';

  return (
    <div className="platform-rich-stage platform-stage-media-full">
      <BeforeAfterSlider
        className="is-mug-recolor"
        beforeSrc="/platform/capabilities/image-generate-blue.webp"
        afterSrc="/platform/capabilities/image-generate-orange.webp"
        beforeAlt={isZh ? '窗边大理石台面上的蓝色陶瓷杯' : 'Cobalt-blue ceramic mug on sunlit marble windowsill'}
        afterAlt={isZh ? '保持窗景光影不变、局部改色为暖橙色的陶瓷杯' : 'Same sunlit windowsill with only the mug recolored to warm orange'}
        beforeLabel={isZh ? 'Step 1 · 文生图（蓝杯）' : 'Step 1 · Generated (Blue)'}
        afterLabel={isZh ? 'Step 2 · 局部改色（暖橙）' : 'Step 2 · Local Edit (Orange)'}
        dragHint={isZh ? '左右拖动对比：窗景、叶影与杯把分毫不差' : 'Drag to compare: window light, shadows & handle stay intact'}
        ariaLabel={isZh ? '拖动对比文生图与局部改色前后效果' : 'Drag slider to compare generated blue mug and local orange edit'}
        position={split}
        onPositionChange={setSplit}
        overlayBottom={(
          <div className="platform-compare-quickbar" role="group" aria-label={isZh ? '快速对比视角' : 'Quick compare presets'}>
            <button type="button" aria-pressed={split >= 88} className={split >= 88 ? 'is-active' : undefined} onClick={() => setSplit(92)}>
              {isZh ? '看蓝色原图' : 'Blue Original'}
            </button>
            <button type="button" aria-pressed={split > 15 && split < 88} className={split > 15 && split < 88 ? 'is-active' : undefined} onClick={() => setSplit(53)}>
              {isZh ? '分屏对比' : 'Split View'}
            </button>
            <button type="button" aria-pressed={split <= 15} className={split <= 15 ? 'is-active' : undefined} onClick={() => setSplit(8)}>
              {isZh ? '看暖橙成图' : 'Orange Edit'}
            </button>
          </div>
        )}
      />
    </div>
  );
}

/* ==========================================================================
   6. image.upscale — Real 1x Blurry vs 4x 4K Macro Texture Slider
   ========================================================================== */
function ImageUpscaleStage({ locale }: { locale: LandingLocale }) {
  const [split, setSplit] = useState(48);
  const isZh = locale === 'zh';

  return (
    <div className="platform-rich-stage platform-stage-media-full">
      <BeforeAfterSlider
        beforeSrc="/platform/capabilities/image-upscale-1x.webp"
        afterSrc="/platform/capabilities/image-upscale-4k.webp"
        beforeAlt={isZh ? '1倍低分辨率模糊茶杯与蕨叶原图' : '1x low-resolution blurry stoneware teacup and fern leaf'}
        afterAlt={isZh ? '清晰参考图中的茶杯釉面、亚麻织纹与露珠细节' : 'Reference teacup showing glaze speckles, linen weave, and fern dewdrops'}
        beforeLabel={isZh ? '1× 低清输入' : '1× Low-Res Input'}
        afterLabel={isZh ? '清晰参考图' : 'Sharp reference'}
        dragHint={isZh ? '拖动滑块，细看陶杯釉点、亚麻织纹与蕨叶露珠重建' : 'Drag slider to inspect ceramic speckles, linen weave & dewdrops'}
        ariaLabel={isZh ? '拖动滑块对比低清图与参考画质' : 'Drag slider to compare blurred and sharp images'}
        position={split}
        onPositionChange={setSplit}
      />
    </div>
  );
}

/* ==========================================================================
   7. image.face_swap — Reference Portrait + Storyboard Scene -> Local Fusion
   ========================================================================== */
function ImageFaceSwapStage({ locale }: { locale: LandingLocale }) {
  const [view, setView] = useState<'fused' | 'target'>('fused');
  const isZh = locale === 'zh';

  return (
    <div className="platform-rich-stage platform-stage-faceswap">
      <div className="platform-faceswap-inputs">
        <figure className="platform-faceswap-input-card">
          <img
            src="/platform/capabilities/faceswap-ref.webp"
            alt={isZh ? '参考人物正面棚拍肖像' : 'Reference studio portrait headshot'}
          />
          <figcaption>{isZh ? '参考人像' : 'Ref Portrait'}</figcaption>
        </figure>
        <span className="platform-faceswap-plus" aria-hidden="true">+</span>
        <figure className="platform-faceswap-input-card">
          <img
            src="/platform/capabilities/faceswap-scene.webp"
            alt={isZh ? '海边日落车站分镜原图' : 'Golden-hour coastal station storyboard frame'}
          />
          <figcaption>{isZh ? '目标分镜' : 'Target Scene'}</figcaption>
        </figure>
      </div>

      <div className="platform-faceswap-hero">
        <img
          src={view === 'fused' ? '/platform/capabilities/faceswap-result.webp' : '/platform/capabilities/faceswap-scene.webp'}
          alt={
            view === 'fused'
              ? (isZh ? '本机自然光影人像融合后的海边车站成片' : 'On-device identity-fused golden-hour coastal station frame')
              : (isZh ? '融合前的原始分镜画面' : 'Original storyboard scene before fusion')
          }
          className="platform-faceswap-hero-img"
        />
        <span className="platform-stage-pill is-tl is-emerald">
          <Lock size={11} aria-hidden="true" />
          {isZh ? '预设素材 · 未读取相册' : 'Sample images only'}
        </span>
        <div className="platform-compare-quickbar" role="group" aria-label={isZh ? '切换融合前后视图' : 'Switch original vs blended frame'}>
          <button type="button" aria-pressed={view === 'target'} className={view === 'target' ? 'is-active' : undefined} onClick={() => setView('target')}>
            {isZh ? '原始分镜' : 'Original Scene'}
          </button>
          <button type="button" aria-pressed={view === 'fused'} className={view === 'fused' ? 'is-active' : undefined} onClick={() => setView('fused')}>
            {isZh ? '融合示例' : 'Sample blend'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   8. vision.locate — Real Tabletop Photo + Interactive Grounding Reticle
   ========================================================================== */
const LOCATE_TARGETS = [
  {
    id: 'mug',
    label: { zh: '蓝色陶瓷杯', en: 'Blue ceramic mug' },
    coords: '[0.501, 0.655]',
    box: { left: 46.6, top: 51.8, width: 26.2, height: 25.8 },
    point: { x: 56.5, y: 64.7 },
  },
  {
    id: 'notebook',
    label: { zh: '绿色笔记本', en: 'Green notebook' },
    coords: '[0.296, 0.204]',
    box: { left: 10.8, top: 1.2, width: 37.4, height: 38.6 },
    point: { x: 29.6, y: 20.4 },
  },
  {
    id: 'glasses',
    label: { zh: '玳瑁眼镜', en: 'Eyeglasses' },
    coords: '[0.729, 0.230]',
    box: { left: 60.0, top: 12.0, width: 25.8, height: 22.2 },
    point: { x: 72.9, y: 23.0 },
  },
  {
    id: 'succulent',
    label: { zh: '多肉盆栽', en: 'Succulent pot' },
    coords: '[0.202, 0.623]',
    box: { left: 9.0, top: 48.6, width: 22.4, height: 27.2 },
    point: { x: 20.2, y: 62.3 },
  },
] as const;

function VisionLocateStage({ locale }: { locale: LandingLocale }) {
  const [targetId, setTargetId] = useState<(typeof LOCATE_TARGETS)[number]['id']>('mug');
  const active = LOCATE_TARGETS.find((item) => item.id === targetId) ?? LOCATE_TARGETS[0];
  const isZh = locale === 'zh';

  return (
    <div className="platform-rich-stage platform-stage-locate">
      <div className="platform-locate-sidebar">
        <div className="platform-locate-prompt">
          <Crosshair size={13} aria-hidden="true" />
          <span>{isZh ? '点选自然语言目标' : 'Click target phrase'}</span>
        </div>
        <div className="platform-locate-chips" role="group" aria-label={isZh ? '选择画面定位目标' : 'Select object to locate'}>
          {LOCATE_TARGETS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={item.id === targetId}
              className={item.id === targetId ? 'is-active' : undefined}
              onClick={() => setTargetId(item.id)}
            >
              <span>{item.label[locale]}</span>
              <code>{item.coords}</code>
            </button>
          ))}
        </div>
        <div className="platform-locate-readout">
          <small>{isZh ? '锁定坐标（归一化）' : 'Locked Coords (Norm)'}</small>
          <strong>{active.coords}</strong>
        </div>
      </div>

      <div className="platform-locate-canvas-wrap">
        <div className="platform-locate-frame">
          <img
            src="/platform/capabilities/vision-locate-desk.webp"
            alt={isZh ? '摆放着蓝色陶瓷杯、绿色笔记本、眼镜与多肉盆栽的阳光木桌俯拍图' : 'Top-angle sunlit wooden desk with blue ceramic mug, green notebook, eyeglasses, and succulent'}
            className="platform-locate-img"
          />
          <span className="platform-locate-guide-h" style={{ top: `${active.point.y}%` }} aria-hidden="true" />
          <span className="platform-locate-guide-v" style={{ left: `${active.point.x}%` }} aria-hidden="true" />
          <div
            className="platform-locate-bbox"
            style={{
              left: `${active.box.left}%`,
              top: `${active.box.top}%`,
              width: `${active.box.width}%`,
              height: `${active.box.height}%`,
            }}
          >
            <span className="platform-locate-tag">
              {active.label[locale]} · {active.coords}
            </span>
          </div>
          <span
            className="platform-locate-dot"
            style={{ left: `${active.point.x}%`, top: `${active.point.y}%` }}
            aria-hidden="true"
          />
        </div>
      </div>
    </div>
  );
}

export function PlatformCapabilityRichStage({
  capability,
  locale,
}: {
  capability: CapabilityId;
  locale: LandingLocale;
}) {
  switch (capability) {
    case 'text.generate':
      return <TextGenerateStage locale={locale} />;
    case 'text.embed':
      return <TextEmbedStage locale={locale} />;
    case 'text.decide':
      return <TextDecideStage locale={locale} />;
    case 'text.annotate':
      return <TextAnnotateStage locale={locale} />;
    case 'image.generate':
      return <ImageGenerateStage locale={locale} />;
    case 'image.upscale':
      return <ImageUpscaleStage locale={locale} />;
    case 'image.face_swap':
      return <ImageFaceSwapStage locale={locale} />;
    case 'vision.locate':
      return <VisionLocateStage locale={locale} />;
    case 'video.generate':
    case 'video.upscale':
    case 'video.face_swap':
      return <FilmStage key={capability} sample={capability} locale={locale} />;
    default:
      return null;
  }
}
