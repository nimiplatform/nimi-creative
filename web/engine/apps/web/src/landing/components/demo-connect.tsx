import { useState } from 'react';
import {
  Check,
  Copy,
  Globe2,
  Laptop,
  Network,
  Radio,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { Button, Popover, PopoverContent, PopoverTrigger, StatusBadge } from '@nimiplatform/kit/ui';
import type { HeroDemo } from '../content/landing-content.js';
import { demoText } from './demo-home-ui.js';

type TunnelState = 'connected' | 'pending' | 'paused';
type TunnelFilter = 'all' | 'connected' | 'pending';

interface SampleTunnel {
  id: string;
  name: string;
  origin: string;
  noteZh: string;
  noteEn: string;
  official?: boolean;
  initialState: TunnelState;
}

const SAMPLE_TUNNELS: readonly SampleTunnel[] = [
  {
    id: 'web-manager',
    name: 'Nimi Web Manager',
    origin: 'account.nimi.xyz',
    noteZh: '官方网页管理端 · 查看主电脑状态与远程授权',
    noteEn: 'Official web console · Inspect primary PC status and remote access',
    official: true,
    initialState: 'connected',
  },
  {
    id: 'open-notebook-web',
    name: 'Open Notebook Web',
    origin: 'notebook.nimi.xyz',
    noteZh: '远程应用隧道 · 使用主电脑本机模型与研究笔记本',
    noteEn: 'Remote app tunnel · Uses your primary PC models and local notebooks',
    initialState: 'connected',
  },
  {
    id: 'parentos-web',
    name: 'ParentOS Web',
    origin: 'parentos.nimi.xyz',
    noteZh: '待确认访问请求 · 允许后可在浏览器查看主电脑成长记录',
    noteEn: 'Pending access request · Approve to view local records from a browser',
    initialState: 'pending',
  },
];

// @nimi-authority: rule.nimi.runtime.remote-access.primary-host-control
export function DemoConnectSurface({ demo }: { demo: HeroDemo }) {
  const t = demoText(demo);
  const [remoteEnabled, setRemoteEnabled] = useState(true);
  const [filter, setFilter] = useState<TunnelFilter>('all');
  const [tunnelStates, setTunnelStates] = useState<Record<string, TunnelState>>(() =>
    Object.fromEntries(SAMPLE_TUNNELS.map((item) => [item.id, item.initialState])),
  );
  const [copied, setCopied] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState('');

  const visibleTunnels = SAMPLE_TUNNELS.filter((item) => {
    const state = tunnelStates[item.id] ?? item.initialState;
    if (filter === 'all') return true;
    return state === filter;
  });

  const handleCopy = () => {
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleRefresh = () => {
    setStatusFeedback(
      t(
        '状态已刷新（示例数据 · 网页演示不连接真实设备）。',
        'Status refreshed (sample data · browser preview does not connect to your PC).',
      ),
    );
  };

  const toggleTunnel = (id: string) => {
    setTunnelStates((previous) => {
      const current = previous[id] ?? 'pending';
      const next: TunnelState = current === 'connected' ? 'paused' : 'connected';
      return { ...previous, [id]: next };
    });
  };

  return (
    <div className="demo-simple-page demo-connect-page">
      <header className="demo-connect-header">
        <div>
          <h1>{demo.nav.connect}</h1>
          <p className="demo-muted mt-1">
            {t(
              '管理主电脑绑定、远程直连与网页客户端访问授权。所有模型与文件始终留在你的电脑上。',
              'Manage your primary PC binding, direct remote access, and authorized web clients. Models and files stay on your computer.',
            )}
          </p>
        </div>
        <div className="demo-connect-actions">
          <Popover>
            <PopoverTrigger asChild>
              <Button size="sm" tone="secondary">
                <Globe2 size={14} aria-hidden="true" />
                <span>{t('网页管理端', 'Web console')}</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              data-demo-nested-dialog
              className="demo-connect-popover"
            >
              <div className="demo-connect-popover-body">
                <strong>{t('网页账户与远程入口', 'Web account & remote entry')}</strong>
                <p className="demo-muted">
                  {t(
                    '在手机或其他电脑的浏览器打开此入口，即可访问已授权的主电脑服务。',
                    'Open this address on another device to access authorized services on your primary PC.',
                  )}
                </p>
                <div className="demo-connect-url-row">
                  <code>https://account.nimi.xyz</code>
                  <Button size="sm" tone="ghost" onClick={handleCopy}>
                    {copied ? <Check size={13} /> : <Copy size={13} />}
                    <span>{copied ? t('已复制', 'Copied') : t('复制', 'Copy')}</span>
                  </Button>
                </div>
              </div>
            </PopoverContent>
          </Popover>
          <Button size="sm" tone="ghost" onClick={handleRefresh}>
            <RefreshCw size={14} aria-hidden="true" />
            <span>{t('刷新状态', 'Refresh')}</span>
          </Button>
        </div>
      </header>

      {statusFeedback && (
        <p role="status" className="demo-status-band my-4">
          <i className="demo-status-dot" />
          <span>{statusFeedback}</span>
        </p>
      )}

      <section className="demo-connect-grid my-5">
        <article className="demo-management-card">
          <div className="demo-section-title">
            <div className="flex items-center gap-2.5">
              <span className="demo-model-icon">
                <Laptop size={20} aria-hidden="true" />
              </span>
              <div>
                <h2>{t('主电脑（Primary PC）', 'Primary PC')}</h2>
                <p className="demo-muted">{t('这台 MacBook Pro · macOS', 'This MacBook Pro · macOS')}</p>
              </div>
            </div>
            <StatusBadge tone="success">{t('在线 · 本机', 'Online · This PC')}</StatusBadge>
          </div>
          <div className="mt-4">
            <div className="demo-setting-row">
              <div>
                <strong>{t('本机运行服务', 'Local runtime daemon')}</strong>
                <small>{t('负责托管本地模型、应用权限与端到端加密通道。', 'Hosts local models, app permissions, and encrypted tunnels.')}</small>
              </div>
              <span className="demo-success">{demo.home.ready}</span>
            </div>
            <div className="demo-setting-row">
              <div>
                <strong>{t('账户绑定状态', 'Account binding')}</strong>
                <small>{t('当前电脑已设为默认主电脑，可随时在网页账户中更换。', 'This computer is bound as your primary PC; change anytime in account settings.')}</small>
              </div>
              <span className="demo-chip">primary-pc-01</span>
            </div>
          </div>
        </article>

        <article className="demo-management-card">
          <div className="demo-section-title">
            <div className="flex items-center gap-2.5">
              <span className="demo-model-icon">
                <Radio size={20} aria-hidden="true" />
              </span>
              <div>
                <h2>{t('远程直连', 'Direct remote access')}</h2>
                <p className="demo-muted">
                  {remoteEnabled
                    ? t('端到端加密 · 局域网优先，跨网自动中继', 'End-to-end encrypted · LAN preferred, relay fallback')
                    : t('已暂停 · 仅允许本机桌面应用访问', 'Paused · Local desktop apps only')}
                </p>
              </div>
            </div>
            <button
              type="button"
              className="demo-toggle"
              role="switch"
              aria-label={t('开启远程直连', 'Enable direct remote access')}
              aria-checked={remoteEnabled}
              onClick={() => setRemoteEnabled((value) => !value)}
            >
              <span />
            </button>
          </div>
          <div className="mt-4">
            <div className="demo-setting-row">
              <div>
                <strong>{t('访问确认策略', 'Access confirmation')}</strong>
                <small>{t('新的网页端或外部设备首次连接前，需在主电脑手动批准。', 'New web clients or devices require approval on your primary PC first.')}</small>
              </div>
              <span className="demo-chip">
                <ShieldCheck size={12} className="inline mr-1" aria-hidden="true" />
                {t('逐项授权', 'Per-client')}
              </span>
            </div>
            <div className="demo-setting-row">
              <div>
                <strong>{t('网页账户接入', 'Web account access')}</strong>
                <small>{t('支持从浏览器查看主电脑运行状态与授权已安装应用。', 'Inspect runtime health and authorize installed apps from the browser.')}</small>
              </div>
              <span className="demo-success">
                {remoteEnabled ? t('已启用', 'Enabled') : t('已暂停', 'Paused')}
              </span>
            </div>
          </div>
        </article>
      </section>

      <section className="demo-management-card">
        <div className="demo-section-title flex-wrap">
          <div className="flex items-center gap-2">
            <Network size={17} aria-hidden="true" />
            <h2>{t('已授权的远程隧道与客户端', 'Authorized remote tunnels & clients')}</h2>
          </div>
          <div className="demo-tabs">
            {(
              [
                ['all', t('全部', 'All')],
                ['connected', t('已连接', 'Connected')],
                ['pending', t('待确认', 'Pending')],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={filter === id}
                onClick={() => setFilter(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-2">
          {visibleTunnels.map((item) => {
            const state = tunnelStates[item.id] ?? item.initialState;
            const tone =
              state === 'connected' ? 'success' : state === 'pending' ? 'warning' : 'neutral';
            const stateLabel =
              state === 'connected'
                ? t('已连接', 'Connected')
                : state === 'pending'
                  ? t('待确认', 'Pending')
                  : t('已暂停', 'Paused');
            return (
              <div key={item.id} className="demo-setting-row">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <strong>{item.name}</strong>
                    <code>{item.origin}</code>
                    <StatusBadge tone={tone}>{stateLabel}</StatusBadge>
                  </div>
                  <small>{t(item.noteZh, item.noteEn)}</small>
                </div>
                {!item.official && (
                  <Button
                    size="sm"
                    tone={state === 'pending' ? 'primary' : 'secondary'}
                    onClick={() => toggleTunnel(item.id)}
                  >
                    {state === 'connected'
                      ? t('暂停', 'Pause')
                      : state === 'pending'
                        ? t('允许接入', 'Approve')
                        : t('恢复连接', 'Resume')}
                  </Button>
                )}
              </div>
            );
          })}
          {!visibleTunnels.length && (
            <p className="demo-empty">{t('当前筛选下没有远程隧道记录。', 'No remote tunnels match this filter.')}</p>
          )}
        </div>
      </section>
      <p className="demo-simulation-note">
        {t(
          '界面演示使用内置样例数据。下载 Nimi Home 后可在本机绑定主电脑并管理真实的端到端加密通道。',
          'This UI tour displays sample data. Install Nimi Home to bind your primary PC and manage real encrypted tunnels.',
        )}
      </p>
    </div>
  );
}
