import { useEffect, useState, type ReactNode, type Ref } from 'react';
import {
  AppWindow,
  Bell,
  Cloud,
  Compass,
  Cpu,
  Download,
  Filter,
  Home,
  Network,
  Plug,
  Search,
  Settings,
  UserRound,
  UsersRound,
} from 'lucide-react';
import { Button, OverlayShell, SearchField, capabilityIcon } from '@nimiplatform/kit/ui';
import type { HeroDemo, HeroDemoSurface } from '../content/landing-content.js';
import type { DemoHomeMessage } from '../content/home-demo-content.js';
import { AppArtworkIcon } from './demo-app-artwork.js';
import { DemoHomeComposer } from './demo-home-composer.js';
import { demoText } from './demo-home-ui.js';
import { useHeroDemoSession } from './hero-demo-context.js';

export type DemoNavigate = (surface: HeroDemoSurface, target?: string) => void;
export type DemoMessageProps = {
  demo: HeroDemo;
  messages: DemoHomeMessage[];
  onNavigate: DemoNavigate;
  onRead: (id: string) => void;
  onHide: (id: string) => void;
};

type HomeActions = {
  onNavigate: DemoNavigate;
  onOpenApp: (appId: string) => void;
  onOpenChat: (id: string, text?: string, reply?: string) => void;
};

const PAGE_ICONS: Partial<Record<HeroDemoSurface, typeof Home>> = {
  home: Home,
  explore: Compass,
  apps: AppWindow,
  runtime: Cpu,
  cloud: Cloud,
  connect: Network,
  integrations: Plug,
  chat: UsersRound,
  downloads: Download,
  messages: Bell,
  settings: Settings,
};

export function DemoQuickJumpModal({
  open,
  demo,
  onOpenApp,
  onOpenChat,
  onNavigate,
  onClose,
}: HomeActions & {
  open: boolean;
  demo: HeroDemo;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const zh = demo.appPreview.locale === 'zh';

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
    }
  }, [open]);

  const publishedApps = demo.apps.items.filter(item => item.catalogStatus !== 'unpublished');
  const needle = query.trim().toLowerCase();

  type JumpItem = {
    id: string;
    label: string;
    group: string;
    icon: ReactNode;
    sensitiveAdult?: boolean;
    open: () => void;
  };

  const allItems: JumpItem[] = [
    ...publishedApps.map(app => ({
      id: `app:${app.id}`,
      label: app.name,
      group: demo.nav.apps,
      icon: <AppArtworkIcon item={app} size="xs" />,
      sensitiveAdult: app.sensitiveAdult,
      open: () => onOpenApp(app.id),
    })),
    ...demo.chat.agents.map(agent => ({
      id: `partner:${agent.id}`,
      label: agent.name,
      group: demo.home.partners,
      icon: <UserRound size={15} aria-hidden="true" />,
      open: () => onOpenChat(agent.id),
    })),
    ...demo.home.capabilities.map(item => {
      const CapIcon = capabilityIcon(item.id);
      return {
        id: `cap:${item.id}`,
        label: item.label,
        group: demo.nav.runtime,
        icon: <CapIcon size={15} aria-hidden="true" />,
        open: () => onNavigate('runtime', item.id),
      };
    }),
    ...(Object.entries(demo.nav) as Array<[HeroDemoSurface, string]>)
      .filter(([surface]) => surface !== 'diagnostics')
      .map(([surface, label]) => {
        const PageIcon = PAGE_ICONS[surface] ?? Compass;
        return {
          id: `page:${surface}`,
          label,
          group: demo.windowTitle,
          icon: <PageIcon size={15} aria-hidden="true" />,
          open: () => onNavigate(surface),
        };
      }),
  ];

  const destinations = needle
    ? allItems.filter(item => item.label.toLowerCase().includes(needle) || item.group.toLowerCase().includes(needle))
    : allItems.slice(0, 18);

  const boundedIndex = Math.min(activeIndex, Math.max(0, destinations.length - 1));

  const jump = (item: JumpItem) => {
    onClose();
    item.open();
  };

  const groups = [...new Set(destinations.map(item => item.group))];

  return (
    <OverlayShell
      open={open}
      kind="dialog"
      size="sm"
      onClose={onClose}
      closeLabel={demo.home.close}
      title={demo.home.quickJump}
      data-testid="home-quick-jump-modal"
      panelClassName="demo-quick-jump-dialog"
    >
      <div className="demo-quick-jump-body" data-demo-nested-dialog="true">
        <SearchField
          autoFocus
          value={query}
          aria-label={demo.home.search}
          placeholder={demo.home.searchHint}
          onChange={event => {
            setQuery(event.target.value);
            setActiveIndex(0);
          }}
          onClear={() => {
            setQuery('');
            setActiveIndex(0);
          }}
          onKeyDown={event => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === 'ArrowDown' && destinations.length) {
              event.preventDefault();
              setActiveIndex(current => (current + 1) % destinations.length);
            } else if (event.key === 'ArrowUp' && destinations.length) {
              event.preventDefault();
              setActiveIndex(current => (current - 1 + destinations.length) % destinations.length);
            } else if (event.key === 'Enter' && destinations[boundedIndex]) {
              event.preventDefault();
              jump(destinations[boundedIndex]!);
            }
          }}
        />
        <div className="demo-quick-jump-list" role="listbox" aria-label={demo.home.quickJump}>
          {groups.map(group => (
            <section key={group} className="demo-quick-jump-group">
              <h3>{group}</h3>
              {destinations
                .filter(item => item.group === group)
                .map(item => {
                  const flatIndex = destinations.indexOf(item);
                  const active = flatIndex === boundedIndex;
                  return (
                    <button
                      type="button"
                      key={item.id}
                      role="option"
                      aria-selected={active}
                      className="demo-quick-jump-row"
                      onMouseEnter={() => setActiveIndex(flatIndex)}
                      onClick={() => jump(item)}
                    >
                      <span className="demo-quick-jump-icon">{item.icon}</span>
                      <span className="truncate">{item.label}</span>
                      {item.sensitiveAdult && (
                        <span className="demo-badge-18" aria-label={zh ? '仅限 18 岁以上' : 'Adults 18+'}>
                          18+
                        </span>
                      )}
                      <small className="ml-auto">{item.group}</small>
                    </button>
                  );
                })}
            </section>
          ))}
          {!destinations.length && <p className="demo-empty">{demo.home.noResults}</p>}
        </div>
      </div>
    </OverlayShell>
  );
}

export function DemoMessagesDrawer({
  open,
  demo,
  messages,
  onClose,
  onNavigate,
  onRead,
  onHide,
}: DemoMessageProps & {
  open: boolean;
  onClose: () => void;
}) {
  const t = demoText(demo);
  return (
    <OverlayShell
      open={open}
      kind="drawer"
      side="right"
      size="sm"
      onClose={onClose}
      closeLabel={demo.home.close}
      title={demo.home.messages}
      data-testid="home-messages-drawer"
      contentClassName="flex min-h-0 flex-1 flex-col overflow-hidden px-5 py-2"
      footer={(
        <div className="demo-messages-drawer-footer">
          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigate('settings', 'notifications');
            }}
          >
            {t('通知设置', 'Notification settings')}
          </button>
          <button
            type="button"
            className="demo-messages-view-all"
            onClick={() => {
              onClose();
              onNavigate('messages');
            }}
          >
            {t('查看全部 →', 'View all →')}
          </button>
        </div>
      )}
    >
      <div className="flex min-h-0 flex-1 flex-col" data-demo-nested-dialog="true">
        <DemoMessages
          demo={demo}
          messages={messages}
          onNavigate={(surface, target) => {
            onClose();
            onNavigate(surface, target);
          }}
          onRead={onRead}
          onHide={onHide}
        />
      </div>
    </OverlayShell>
  );
}

// @nimi-authority: rule.nimi.desktop.product-surfaces.r015
export function DemoHomeSurface({
  demo,
  messages,
  onNavigate,
  onOpenChat,
  openChatRef,
  partnerId,
  guideHighlightAppId,
  onOpenApp,
  onOpenQuickJump,
  onOpenMessages,
  messagesOpen = false,
}: DemoMessageProps & HomeActions & {
  openChatRef?: Ref<HTMLButtonElement>;
  partnerId?: string;
  guideHighlightAppId?: string;
  onOpenQuickJump?: () => void;
  onOpenMessages?: () => void;
  messagesOpen?: boolean;
}) {
  const c = demo.home;
  const t = demoText(demo);
  const { recentApps } = useHeroDemoSession();
  const [localQuickJump, setLocalQuickJump] = useState(false);
  const [localMessages, setLocalMessages] = useState(false);

  const pending = messages.filter(item => item.pending).length;
  const ready = c.capabilities.filter(item => item.ready).length;
  const publishedApps = demo.apps.items.filter(item => item.catalogStatus === 'published');
  const curatedDock = [
    'io.github.nimiplatform.open-notebook',
    'io.github.nimiplatform.note-gen',
    'io.github.nimiplatform.meetily',
    'io.github.nimiplatform.next-ai-draw-io',
    'io.github.nimiplatform.presenton',
    'io.github.nimiplatform.nextchat',
    'nimi.overtone',
  ];
  const dockIds = new Set([...recentApps, ...curatedDock, ...publishedApps.map(item => item.id)]);
  const dock = [...dockIds]
    .map(id => demo.apps.items.find(item => item.id === id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item))
    .slice(0, 7);
  const samplePrompts = [
    {
      label: t('整理一份读书笔记要点', 'Summarize reading notes'),
      text: t('帮我把今天读完的《书店的星期四》整理成三条核心要点。', 'Summarize today’s reading notes into three clear takeaways.'),
      reply: t(
        '好的，这是基于当前示例文稿整理的三条要点：\n1. 延长营业两小时共多售出七本书，但原稿并未证明全部来自新顾客。\n2. 建议把标题改为“延长营业后多售出七本书”，避免过度推断。\n3. 如需继续核对原文引用，可以直接在左侧「应用」打开 Open Notebook 或 NoteGen 查看。',
        'Here are three takeaways from the sample notes:\n1. Staying open two extra hours sold seven more books, though the source does not prove they were all new visitors.\n2. Keep the headline grounded in the recorded sales count.\n3. Open Open Notebook or NoteGen from Apps on the left to inspect sample workspaces.',
      ),
    },
    {
      label: t('看看模型如何跨应用复用', 'How models work across apps'),
      text: t('装好 Nimi Home 后，我的本地模型怎么给多个软件共用？', 'Once I set up a model in Nimi Home, how do multiple apps share it?'),
      reply: t(
        '只需在左侧「AI 能力」页准备好本机模型（如 Gemma 4），或在「云服务」页接入自己的服务，之后在「应用」里安装的 NoteGen、Open Notebook、Next AI Draw.io、Presenton 等软件，经你确认授权后就能直接共用，不用重复下载或到处填密钥。',
        'Set up a local model (like Gemma 4) under AI Capabilities, or add your provider under Cloud Services. Compatible apps you install—such as NoteGen, Open Notebook, Next AI Draw.io, or Presenton—can reuse it after your approval without re-downloading or retyping API keys.',
      ),
    },
    {
      label: t('和示例伙伴打个招呼', 'Say hello to a sample companion'),
      text: t('你好，介绍一下你在 Nimi Home 里能帮我做什么？', 'Hi! What can we try together inside Nimi Home?'),
      reply: t(
        '你好！我是 Nimi Home 里的示例伙伴。你可以直接在这里和我聊天，也可以点左侧「探索」认识更多角色，或打开「应用」体验把配好的模型复用到笔记、流程图和会议转写软件里。',
        'Hi there! I’m a sample companion in Nimi Home. You can chat with me here, meet more characters under Explore, or open Apps to see how one model setup works across notes, diagrams, and meeting tools.',
      ),
    },
  ];
  const defaultAgentId = partnerId ?? demo.chat.agents[0]?.id ?? demo.chat.defaultTargetId;
  const openMessages = onOpenMessages ?? (() => setLocalMessages(true));
  const openQuickJump = onOpenQuickJump ?? (() => setLocalQuickJump(true));

  return (
    <div className="demo-home" data-demo-home>
      <header className="demo-home-header">
        <span>{c.date}</span>
        <button
          type="button"
          className="demo-home-notifications"
          aria-expanded={onOpenMessages ? messagesOpen : localMessages}
          aria-haspopup="dialog"
          onClick={openMessages}
        >
          <Bell size={14} aria-hidden="true" />
          {pending ? t(`${pending} 项待确认 · 消息`, `${pending} pending · Messages`) : c.messages}
        </button>
        <button
          type="button"
          aria-keyshortcuts="Control+k Meta+k"
          aria-label={c.quickJump}
          title={c.quickJump}
          onClick={openQuickJump}
        >
          <Search size={13} aria-hidden="true" /><kbd>Ctrl+K</kbd>
        </button>
      </header>
      <section className="demo-home-center">
        <h1>{c.greeting}</h1>
        <DemoHomeComposer
          demo={demo}
          partnerId={partnerId}
          openChatRef={openChatRef}
          onOpenChat={onOpenChat}
          onAllPartners={() => onNavigate('explore', 'partners')}
        />
        <div className="demo-home-prompts" aria-label={t('快速体验示例对话', 'Sample prompts')}>
          {samplePrompts.map((item) => (
            <button
              type="button"
              key={item.label}
              className="demo-prompt-chip"
              onClick={() => onOpenChat(defaultAgentId, item.text, item.reply)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="demo-home-shortcuts">
          <div className="demo-home-apps">
            <h2>{c.frequentApps}</h2>
            {dock.map(app => (
              <button type="button" key={app.id} title={app.name} aria-label={app.name}
                className={guideHighlightAppId === app.id ? 'is-guide-target' : undefined}
                data-hero-guide-target={app.id === 'nimi.zhiyu' ? 'open-zhiyu' : undefined}
                onClick={() => onOpenApp(app.id)}>
                <AppArtworkIcon item={app} size="xs" />
              </button>
            ))}
            <button type="button" className="demo-dock-more" onClick={() => onNavigate('apps')}
              aria-label={c.allApps} title={c.allApps}>
              +{Math.max(0, publishedApps.length - dock.length)}
            </button>
          </div>
        </div>
      </section>
      <footer className="demo-home-status">
        <button type="button" onClick={() => onNavigate('runtime')}>
          <i className="demo-status-dot" />{t(`示例状态 · ${ready} 项常用本地模型已就绪`, `Sample status · ${ready} local models ready`)}
        </button>
        <span aria-hidden="true">·</span>
        <button type="button" onClick={() => onNavigate('apps')}>
          {t('浏览内置应用样例', 'Browse sample apps')}
        </button>
        <span aria-hidden="true">·</span>
        <button type="button" onClick={() => onNavigate('cloud')}>
          {t('也支持接入自己的云服务', 'Or connect your own cloud services')}
        </button>
      </footer>
      {!onOpenQuickJump && (
        <DemoQuickJumpModal
          open={localQuickJump}
          demo={demo}
          onOpenApp={onOpenApp}
          onOpenChat={onOpenChat}
          onNavigate={onNavigate}
          onClose={() => setLocalQuickJump(false)}
        />
      )}
      {!onOpenMessages && (
        <DemoMessagesDrawer
          open={localMessages}
          demo={demo}
          messages={messages}
          onNavigate={onNavigate}
          onRead={() => {}}
          onHide={() => {}}
          onClose={() => setLocalMessages(false)}
        />
      )}
    </div>
  );
}

export function DemoMessages({
  demo,
  messages,
  onNavigate,
  onRead,
  onHide,
  full = false,
}: DemoMessageProps & { full?: boolean }) {
  const c = demo.home;
  const [filter, setFilter] = useState('all');
  const [source, setSource] = useState('all');
  const [showFilters, setShowFilters] = useState(full);
  const pending = messages.filter((item) => item.pending).length;
  const visible = messages.filter(
    (item) =>
      (filter === 'all' || (filter === 'unread' ? item.unread : item.pending)) &&
      (source === 'all' || item.source === source),
  );
  return (
    <div className={full ? 'demo-message-center' : 'demo-message-column'}>
      <header className="demo-section-title">
        <h2>{full ? demo.nav.messages : c.messages}</h2>
        {pending > 0 && (
          <span className="demo-pending">
            {c.pending} {pending}
          </span>
        )}
        <div className="ml-auto flex items-center gap-1">
          {!full && (
            <Button size="sm" tone="ghost" onClick={() => onNavigate('messages')}>
              {c.more}
            </Button>
          )}
          <button
            type="button"
            className="demo-icon-button"
            aria-label={c.sources}
            aria-expanded={showFilters}
            onClick={() => setShowFilters(!showFilters)}
          >
            <Filter size={16} />
          </button>
        </div>
      </header>
      <div className="demo-disclosure" data-open={showFilters} inert={!showFilters || undefined}>
        <div className="demo-disclosure-inner">
          <div className="demo-message-filters pb-2">
            <div className="demo-tabs">
              {(['all', 'unread', 'pending'] as const).map((id) => (
                <button type="button" key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>
                  {c[id]}
                </button>
              ))}
            </div>
            <select aria-label={c.sources} value={source} onChange={(event) => setSource(event.target.value)}>
              <option value="all">{c.sources}</option>
              {[...new Set(messages.map((item) => item.source))].map((label) => (
                <option key={label}>{label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>
      <div className="demo-message-list">
        {visible.map((item) => {
          const app = demo.apps.items.find((app) => app.id === item.appId);
          return (
            <article key={item.id} className="demo-message-card">
              <div className="demo-message-art">
                {app ? <AppArtworkIcon item={app} size="xs" /> : <Cpu size={22} />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="demo-muted">
                  {item.unread && <i className="demo-unread-dot" />}
                  {item.source}
                </p>
                <div className="flex items-baseline justify-between gap-2">
                  <h3>{item.title}</h3>
                  <time>{item.time}</time>
                </div>
                <p className="demo-muted mt-1">{item.detail}</p>
                {item.pending && <span className="demo-pending">{c.pending}</span>}
                <div className="demo-message-actions">
                  {item.unread && (
                    <button type="button" onClick={() => onRead(item.id)}>
                      {c.read}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onRead(item.id);
                      onNavigate(item.destination, item.appId ?? undefined);
                    }}
                  >
                    {c.open}
                  </button>
                  {full && (
                    <button type="button" onClick={() => onHide(item.id)}>
                      {c.hide}
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
        {visible.length === 0 && <p className="demo-empty">{c.empty}</p>}
      </div>
      {full && (
        <Button tone="ghost" size="sm" onClick={() => onNavigate('settings', 'notifications')}>
          {c.messageSettings}
        </Button>
      )}
    </div>
  );
}
