import { useState } from 'react';
import {
  AudioLines,
  CheckCircle2,
  ChevronRight,
  Cpu,
  FileBox,
  Image,
  MessageSquare,
  Mic,
  Server,
  SlidersHorizontal,
} from 'lucide-react';
import { Button, SearchField, StatusBadge, capabilityIcon } from '@nimiplatform/kit/ui';
import type { HeroDemo } from '../content/landing-content.js';
import type { DemoNavigate } from './demo-home.js';
import { DemoBack, DemoRow, DemoWorkspace, demoText } from './demo-home-ui.js';

// @nimi-authority: rule.nimi.desktop.ai-consumption.capability-workspace
export function DemoRuntimeSurface({ demo, onNavigate, initialCapability }: { demo: HeroDemo; onNavigate: DemoNavigate; initialCapability?: string }) {
  const c = demo.home;
  const t = demoText(demo);
  const [selected, setSelected] = useState<string | null>(initialCapability ?? null);
  const [section, setSection] = useState<'overview' | 'files' | 'saved' | 'executors'>('overview');
  const [config, setConfig] = useState(false);
  const [query, setQuery] = useState('');
  const [showMoreCaps, setShowMoreCaps] = useState(
    Boolean(initialCapability && !c.capabilities.find((item) => item.id === initialCapability)?.ready),
  );
  const capability = c.capabilities.find((item) => item.id === selected);
  const matchingApps = capability
    ? demo.apps.items.filter(
        (app) => app.catalogStatus === 'published' && app.capabilities.some((cap) => cap.key === capability.id),
      )
    : [];
  const needle = query.trim().toLowerCase();
  const matchesQuery = (item: (typeof c.capabilities)[number]) =>
    !needle || `${item.label} ${item.model} ${item.id}`.toLowerCase().includes(needle);
  const readyAll = c.capabilities.filter((item) => item.ready);
  const ready = readyAll.filter(matchesQuery);
  const extra = c.capabilities.filter((item) => !item.ready).filter(matchesQuery);
  const extraExpanded = showMoreCaps || Boolean(needle);
  const icons = [MessageSquare, FileBox, Image, AudioLines, Mic];

  const renderCapIcon = (id: string, isReady: boolean) => {
    const Icon = capabilityIcon(id);
    return (
      <span className="demo-runtime-cap-glyph" data-ready={isReady || undefined}>
        <Icon size={15} aria-hidden="true" />
      </span>
    );
  };

  return (
    <DemoWorkspace
      title={demo.nav.runtime}
      sidebar={
        <>
          <p className="demo-muted px-4 pb-2">{t(`${readyAll.length} 项常用能力已就绪`, `${readyAll.length} core capabilities ready`)}</p>
          <div className="px-3 pb-2">
            <SearchField
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onClear={() => setQuery('')}
              placeholder={t('搜索 AI 能力或模型', 'Search capabilities or models')}
              aria-label={t('搜索 AI 能力或模型', 'Search capabilities or models')}
            />
          </div>
          <div className="demo-sidebar-scroll demo-runtime-sidebar-scroll">
            <div>
              <p className="demo-sidebar-label">{t('常用本地能力', 'Ready on this PC')}</p>
              {ready.map((item) => (
                <DemoRow
                  key={item.id}
                  label={item.label}
                  detail={item.model}
                  active={selected === item.id}
                  onClick={() => {
                    setSelected(item.id);
                    setConfig(false);
                  }}
                >
                  {renderCapIcon(item.id, true)}
                </DemoRow>
              ))}
            </div>
            {extra.length > 0 && (
              <div className="demo-runtime-more-wrap mt-2">
                {!needle && (
                  <button
                    type="button"
                    className="demo-runtime-more-btn"
                    aria-expanded={extraExpanded}
                    onClick={() => setShowMoreCaps(!showMoreCaps)}
                  >
                    <span>
                      {extraExpanded
                        ? t('收起扩展能力', 'Hide extra capabilities')
                        : t(`展开其余 ${extra.length} 项按需能力`, `Show ${extra.length} more capabilities`)}
                    </span>
                    <ChevronRight size={14} className={extraExpanded ? 'rotate-90 transition-transform' : 'transition-transform'} />
                  </button>
                )}
                <div className="demo-disclosure" data-open={extraExpanded} inert={!extraExpanded || undefined}>
                  <div className="demo-disclosure-inner">
                    {c.capabilityGroups.map((group, index) => {
                      const items = extra.filter((item) => item.group === index);
                      if (!items.length) return null;
                      return (
                        <div key={group}>
                          <p className="demo-sidebar-label">{group}</p>
                          {items.map((item) => (
                            <DemoRow
                              key={item.id}
                              label={item.label}
                              detail={c.unset}
                              active={selected === item.id}
                              onClick={() => {
                                setSelected(item.id);
                                setConfig(false);
                              }}
                            >
                              {renderCapIcon(item.id, false)}
                            </DemoRow>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
            {!ready.length && !extra.length && (
              <p className="demo-empty">{t('未找到匹配的 AI 能力', 'No matching capabilities')}</p>
            )}
          </div>
          <div className="demo-sidebar-footer">
            <DemoRow
              label={t('外部执行器（Ollama / ComfyUI）', 'External executors (Ollama / ComfyUI)')}
              active={!selected && section === 'executors'}
              onClick={() => {
                setSelected(null);
                setSection('executors');
              }}
            >
              <Server size={15} />
            </DemoRow>
            <DemoRow
              label={t('管理模型文件', 'Manage model files')}
              active={!selected && section === 'files'}
              onClick={() => {
                setSelected(null);
                setSection('files');
              }}
            >
              <FileBox size={15} />
            </DemoRow>
            <DemoRow label={c.diagnostics} onClick={() => onNavigate('diagnostics')}>
              <SlidersHorizontal size={15} />
            </DemoRow>
          </div>
        </>
      }
    >
      {capability ? (
        <>
          <DemoBack demo={demo} onClick={() => setSelected(null)} />
          <h1>{capability.label}</h1>
          <p className="demo-muted my-3">
            {capability.description ??
              t('在支持此能力的应用中使用。', 'Use this capability in supported apps.')}
          </p>
          <div className="demo-status-band">
            <i className={capability.ready ? 'demo-status-dot' : 'demo-unset-dot'} />
            {capability.ready ? t('已就绪', 'Ready') : c.unset}
          </div>
          <h2 className="mt-6 mb-3">{capability.cloud ? t('云服务', 'Cloud service') : t('模型', 'Models')}</h2>
          <div className="demo-management-card" data-tour-anchor="model">
            <div className="demo-section-title">
              <span className="demo-model-icon">
                {capability.cloud ? <Server size={23} /> : <Cpu size={23} />}
              </span>
              <div className="min-w-0 flex-1">
                <h2>{capability.cloud ? t('连接支持此任务的服务', 'Connect a compatible provider') : capability.model || t('本机尚未配置', 'Not configured on this PC')}</h2>
                <p className="demo-muted">
                  {capability.cloud
                    ? t('在云服务中选择账号和模型', 'Choose an account and model in Cloud services')
                    : capability.ready
                    ? t('本机当前模型', 'Current local model')
                    : t('尚未准备', 'Not prepared')}
                </p>
              </div>
              {capability.model && (
                <Button tone="secondary" size="sm" aria-expanded={config} onClick={() => setConfig(!config)}>
                  {t('设置', 'Settings')}
                </Button>
              )}
            </div>
            {capability.size && (
              <p className="demo-muted mt-4">
                {capability.size} · {t('模型文件已在本机', 'Model files on this device')}
              </p>
            )}
            {config && capability.model && (
              <div className="mt-4 border-t border-slate-200 pt-4">
                <h3>{t('模型配置', 'Model configuration')}</h3>
                <p className="demo-muted mt-2">{capability.model} · {t('本机', 'Local')}</p>
              </div>
            )}
          </div>
          <p className="demo-muted my-4">
            {capability.cloud
              ? t('请求会把任务所需的内容发送给所选服务。请先核对数据处理方式、费用与额度。',
                  'Requests send task inputs to the selected provider. Check data handling, pricing and quota before use.')
              : capability.localSetup || t(
                  '本机默认配置可用于兼容的空白选项。应用已保存的选择会保留。',
                  'Local defaults can fill compatible empty settings. Apps keep their saved choices.',
                )}
          </p>
          <Button
            tone="ghost"
            size="sm"
            onClick={() => {
              setSelected(null);
              setSection('saved');
            }}
          >
            {t('管理保存的配置', 'Manage saved configurations')}
          </Button>
          <h2 className="mt-6 mb-3">{t('使用此能力的应用', 'Apps using this capability')}</h2>
          {matchingApps.length > 0 ? (
            <div className="demo-actions">
              {matchingApps.slice(0, 6).map((app) => (
                <Button tone="secondary" size="sm" key={app.id} onClick={() => onNavigate('apps', app.id)}>
                  <span>{app.name}</span>
                  {app.sensitiveAdult && (
                    <span className="demo-badge-18" aria-label={t('仅限 18 岁以上', 'Adults 18+')}>
                      18+
                    </span>
                  )}
                </Button>
              ))}
            </div>
          ) : (
            <p className="demo-muted">
              {t(
                '当前示例应用列表中暂未收录声明此能力的应用。在电脑上安装支持此能力的 Nimi 应用后，会自动出现在这里。',
                'No sample apps in this tour declare this capability yet. Installed apps that use it appear here automatically.',
              )}
            </p>
          )}
        </>
      ) : section === 'executors' ? (
        <>
          <DemoBack demo={demo} onClick={() => setSection('overview')} />
          <h1>{t('外部执行器（Ollama / ComfyUI）', 'External executors (Ollama / ComfyUI)')}</h1>
          <p className="demo-muted mt-2 mb-5">
            {t(
              '除了内置本机引擎，Nimi Home 也可以接入本机已运行的 Ollama 或 ComfyUI 实例，把它们作为兼容应用的 AI 能力来源。',
              'Alongside the built-in runtime, Nimi Home can bridge local Ollama or ComfyUI instances as capability backends for installed apps.',
            )}
          </p>
          <div className="grid gap-3">
            <article className="demo-management-card">
              <div className="demo-section-title">
                <div className="flex items-center gap-3">
                  <span className="demo-model-icon"><Server size={20} /></span>
                  <div>
                    <h2>Ollama</h2>
                    <p className="demo-muted"><code>http://127.0.0.1:11434</code> · {t('本机大语言模型与向量服务', 'Local LLM & embeddings')}</p>
                  </div>
                </div>
                <StatusBadge tone="success">{t('已检测到示例', 'Sample detected')}</StatusBadge>
              </div>
              <p className="demo-muted mt-3">
                {t(
                  '可向 NoteGen、Open Notebook、NextChat 等应用提供已下载的 Ollama 模型（示例：qwen3:8b、nomic-embed-text）。',
                  'Supplies existing Ollama models (e.g. qwen3:8b, nomic-embed-text) to NoteGen, Open Notebook, and NextChat.',
                )}
              </p>
            </article>
            <article className="demo-management-card">
              <div className="demo-section-title">
                <div className="flex items-center gap-3">
                  <span className="demo-model-icon"><Image size={20} /></span>
                  <div>
                    <h2>ComfyUI</h2>
                    <p className="demo-muted"><code>http://127.0.0.1:8188</code> · {t('自定义图像与视频工作流', 'Custom image & video workflows')}</p>
                  </div>
                </div>
                <StatusBadge tone="neutral">{t('未启动（只读示例）', 'Idle (read-only sample)')}</StatusBadge>
              </div>
              <p className="demo-muted mt-3">
                {t(
                  '接入后可为图像生成、超清与视频工作流应用复用你本机已调好的 ComfyUI 节点图。',
                  'Reuses your custom local ComfyUI graphs across image generation, upscaling, and video apps.',
                )}
              </p>
            </article>
          </div>
        </>
      ) : (
        <>
          {section !== 'overview' && <DemoBack demo={demo} onClick={() => setSection('overview')} />}
          <h1>
            {section === 'files'
              ? t('本机模型与资源', 'Local models & resources')
              : section === 'saved'
                ? t('已保存的配置', 'Saved configurations')
                : c.overview}
          </h1>
          {section === 'overview' && (
            <>
              <section className="demo-ready-panel" data-tour-anchor="ready">
                <h2>
                  <i className="demo-status-dot" />
                  {t(`可用能力 · ${readyAll.length}`, `Available capabilities · ${readyAll.length}`)}
                </h2>
                <div className="demo-capability-grid">
                  {readyAll.map((item, index) => {
                    const Icon = icons[index % icons.length]!;
                    return (
                      <button key={item.id} type="button" onClick={() => setSelected(item.id)}>
                        <span className="demo-model-icon">
                          <Icon size={23} />
                        </span>
                        <span>
                          <strong>{item.model}</strong>
                          <small>{item.label}</small>
                        </span>
                        <ChevronRight size={16} />
                      </button>
                    );
                  })}
                </div>
              </section>
              <div className="demo-section-title my-5">
                <h2>{t('AI 配置方案', 'AI configurations')}</h2>
              </div>
              <button
                type="button"
                className="demo-management-card demo-config-card"
                onClick={() => setSection('saved')}
              >
                <FileBox size={24} />
                <span>
                  <strong>{t('日常创作配置', 'Everyday creativity')}</strong>
                  <small>
                    {t(
                      '文本生成 · 文本向量 · 图像生成 · 自然朗读 · 语音转写',
                      'Text · Embeddings · Images · Speech synthesis · Transcription',
                    )}
                  </small>
                </span>
                <ChevronRight size={16} />
              </button>
            </>
          )}
          <h2 className="mt-6 mb-4">
            {section === 'saved'
              ? t('日常创作配置', 'Everyday creativity')
              : t('本机模型与资源', 'Local models & resources')}{' '}
            <span className="demo-muted">{readyAll.length}</span>
          </h2>
          {readyAll.map((item) => (
            <button
              key={item.id}
              type="button"
              className="demo-model-file"
              onClick={() => setSelected(item.id)}
            >
              <span className="demo-model-icon">
                <FileBox size={20} />
              </span>
              <span>
                <strong>{item.model}</strong>
                <small>
                  {item.label} · {item.size}
                </small>
              </span>
              <CheckCircle2 size={17} className="text-green-600" />
              <ChevronRight size={15} />
            </button>
          ))}
        </>
      )}
    </DemoWorkspace>
  );
}
