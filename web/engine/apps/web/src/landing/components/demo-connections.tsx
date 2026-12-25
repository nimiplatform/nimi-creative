import { useState } from 'react';
import { History, Plus, ShieldCheck } from 'lucide-react';
import { Button, SearchField } from '@nimiplatform/kit/ui';
import type { HeroDemo } from '../content/landing-content.js';
import { DemoRow, DemoWorkspace, DemoServiceIcon, demoText } from './demo-home-ui.js';

type GlobalView = null | 'all-permissions' | 'all-logs';

export function DemoIntegrationsSurface({ demo, target }: { demo: HeroDemo; target?: string }) {
  const t = demoText(demo);
  const [id, setId] = useState(
    demo.home.integrations.some((entry) => entry.id === target) ? target! : 'telegram',
  );
  const [globalView, setGlobalView] = useState<GlobalView>(null);
  const [tab, setTab] = useState('permissions');
  const [query, setQuery] = useState('');
  const [details, setDetails] = useState(false);
  const item = demo.home.integrations.find((entry) => entry.id === id) ?? demo.home.integrations[0]!;
  const tabs = [
    ['permissions', t('应用授权', 'App permissions')],
    ['usage', t('使用记录', 'Usage history')],
    ['connection', t('连接信息', 'Connection details')],
  ];
  const allGrants = [
    { app: 'ParentOS', service: 'Telegram', scope: 'telegram.sendMessage', status: t('已授权', 'Granted') },
    { app: 'Open Notebook', service: 'MCP', scope: t('读取笔记工具', 'Read notebook tools'), status: t('已授权', 'Granted') },
    { app: 'NoteGen', service: t('应用提供的集成', 'App integrations'), scope: 'workspace.markdown.export', status: t('已授权', 'Granted') },
  ];
  const allLogs = [
    { time: '14:20', app: 'Open Notebook', service: 'MCP', action: t('读取连接状态', 'Read connection status') },
    { time: '12:05', app: 'ParentOS', service: 'Telegram', action: t('发送每周成长提醒', 'Send weekly growth reminder') },
    { time: '09:42', app: 'NoteGen', service: t('应用提供的集成', 'App integrations'), action: t('同步本地工作区索引', 'Sync local workspace index') },
  ];
  return (
    <DemoWorkspace
      title={demo.nav.integrations}
      sidebar={
        <>
          <p className="demo-muted px-4 mb-3">{t('7 类外部服务与工具', '7 external services & tools')}</p>
          <div className="px-3 mb-3">
            <SearchField
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onClear={() => setQuery('')}
              placeholder={t('搜索服务', 'Search services')}
              aria-label={t('搜索服务', 'Search services')}
            />
          </div>
          <div className="demo-sidebar-scroll">
            {demo.home.integrations
              .filter((entry) => entry.name.toLowerCase().includes(query.toLowerCase()))
              .map((entry) => (
                <DemoRow
                  key={entry.id}
                  label={entry.name}
                  detail={entry.connections ? String(entry.connections) : undefined}
                  active={!globalView && id === entry.id}
                  onClick={() => {
                    setGlobalView(null);
                    setId(entry.id);
                    setDetails(false);
                  }}
                >
                  <DemoServiceIcon id={entry.id} />
                </DemoRow>
              ))}
          </div>
          <div className="demo-sidebar-footer">
            <DemoRow
              label={t('全部使用许可', 'All permissions')}
              active={globalView === 'all-permissions'}
              onClick={() => setGlobalView('all-permissions')}
            >
              <ShieldCheck size={15} />
            </DemoRow>
            <DemoRow
              label={t('全部使用记录', 'All usage logs')}
              active={globalView === 'all-logs'}
              onClick={() => setGlobalView('all-logs')}
            >
              <History size={15} />
            </DemoRow>
          </div>
        </>
      }
    >
      {globalView === 'all-permissions' ? (
        <>
          <h1>{t('全部使用许可', 'All permissions')}</h1>
          <p className="demo-muted mt-2 mb-5">
            {t(
              '汇总查看已授权访问外部服务的本地应用与具体操作范围，随时可单独撤回。',
              'Review every app authorized to call external integrations and revoke scopes individually.',
            )}
          </p>
          <section className="demo-management-card">
            {allGrants.map((grant) => (
              <div key={`${grant.app}-${grant.service}`} className="demo-setting-row">
                <div>
                  <strong>{grant.app}</strong>
                  <small>{grant.service} · {grant.scope}</small>
                </div>
                <span className="demo-success">{grant.status}</span>
              </div>
            ))}
          </section>
        </>
      ) : globalView === 'all-logs' ? (
        <>
          <h1>{t('全部使用记录', 'All usage logs')}</h1>
          <p className="demo-muted mt-2 mb-5">
            {t(
              '记录应用经由 Nimi Home 发起的外部服务调用，凭据始终保留在本机。',
              'Chronological log of external integration calls routed through Nimi Home.',
            )}
          </p>
          <section className="demo-management-card">
            {allLogs.map((log) => (
              <div key={`${log.time}-${log.app}`} className="demo-setting-row">
                <div>
                  <strong>{log.action}</strong>
                  <small>{log.time} · {log.app} · {log.service}</small>
                </div>
                <span className="demo-success">{t('完成', 'Completed')}</span>
              </div>
            ))}
          </section>
        </>
      ) : (
        <>
          <div className="demo-section-title">
            <h1>{item.name}</h1>
            <Button size="sm" tone="secondary" aria-expanded={details} onClick={() => setDetails(!details)}>
              <Plus size={14} />
              {t('添加连接', 'Add connection')}
            </Button>
          </div>
          <div className="demo-disclosure" data-open={details} inert={!details || undefined}>
            <div className="demo-disclosure-inner">
              <div className="demo-management-card my-4">
                <h2>{t('连接此服务', 'Connect this service')}</h2>
                <p className="demo-muted mt-3">
                  {t(
                    '在 Nimi Home 中添加连接后，再选择允许使用此连接的应用与操作。',
                    'After connecting in Nimi Home, choose which apps and operations may use this connection.',
                  )}
                </p>
              </div>
            </div>
          </div>
          <div className="demo-status-band my-5">
            {t('当前连接', 'Current connection')}{' '}
            <strong>
              {item.connections
                ? `${item.name} · ${t('个人工作区', 'Personal workspace')}`
                : t('未连接', 'Not connected')}
            </strong>
            {item.connections > 0 && <span className="demo-success">{demo.home.ready}</span>}
          </div>
          <div className="demo-tabs">
            {tabs.map(([tabKey, label]) => (
              <button type="button" key={tabKey} aria-pressed={tab === tabKey} onClick={() => setTab(tabKey!)}>
                {label}
              </button>
            ))}
          </div>
          <section className="demo-management-card mt-5">
            {tab === 'permissions' ? (
              <>
                <h2>
                  <ShieldCheck size={18} className="inline mr-2" />
                  {t('已授权应用', 'Authorized apps')}
                </h2>
                {item.connections ? (
                  <div className="demo-setting-row">
                    <strong>{item.id === 'telegram' ? 'ParentOS' : 'Open Notebook'}</strong>
                    <span className="demo-chip">
                      {item.id === 'telegram' ? 'telegram.sendMessage' : t('读取笔记工具', 'Read notebook tools')}
                    </span>
                  </div>
                ) : (
                  <p className="demo-empty">
                    {t('连接服务后，可为应用授权。', 'Connect the service to authorize apps.')}
                  </p>
                )}
              </>
            ) : tab === 'usage' ? (
              <>
                <h2>{t('使用记录', 'Usage history')}</h2>
                {item.connections ? (
                  <div className="demo-setting-row">
                    <div>
                      <strong>{t('读取连接状态', 'Read connection status')}</strong>
                      <small>14:20 · {t('记录', 'Record')}</small>
                    </div>
                    <span className="demo-success">{t('完成', 'Completed')}</span>
                  </div>
                ) : (
                  <p className="demo-empty">{t('暂无记录', 'No records')}</p>
                )}
              </>
            ) : (
              <>
                <h2>{t('连接信息', 'Connection details')}</h2>
                <div className="demo-setting-row">
                  <span>{t('服务', 'Service')}</span>
                  <strong>{item.name}</strong>
                </div>
                <div className="demo-setting-row">
                  <span>{t('凭据', 'Credentials')}</span>
                  <span>{t('由电脑上的本机服务托管', 'Managed by your local Nimi service')}</span>
                </div>
              </>
            )}
          </section>
        </>
      )}
    </DemoWorkspace>
  );
}
