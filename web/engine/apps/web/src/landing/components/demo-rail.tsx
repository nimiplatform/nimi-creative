import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, cn, motion, nimiOverlayPanelMotion, useNimiReducedMotion } from '@nimiplatform/kit/ui';
import {
  Bell,
  Check,
  Cloud,
  Compass,
  Cpu,
  Download,
  Ellipsis,
  Home,
  Network,
  Plug,
  Settings,
  ShoppingBag,
  UserRound,
  UsersRound,
  Wrench,
} from 'lucide-react';
import type { HeroDemo, HeroDemoSurface } from '../content/landing-content.js';

type RailItem = readonly [id: HeroDemoSurface, icon: typeof ShoppingBag, shortZh: string, shortEn: string];

const topGroup: readonly RailItem[] = [
  ['explore', Compass, '探索', 'Explore'],
  ['apps', ShoppingBag, '应用', 'Apps'],
];

const infraGroup: readonly RailItem[] = [
  ['runtime', Cpu, 'AI 能力', 'AI'],
  ['cloud', Cloud, '云服务', 'Cloud'],
  ['connect', Network, '连接接入', 'Connect'],
  ['integrations', Plug, '集成', 'Plugins'],
];

const commGroup: readonly RailItem[] = [
  ['chat', UsersRound, '聊天', 'Chat'],
];

const mobilePrimaryItems: readonly RailItem[] = [
  ['home', Home, '首页', 'Home'],
  ['apps', ShoppingBag, '应用', 'Apps'],
  ['runtime', Cpu, 'AI 能力', 'AI'],
  ['cloud', Cloud, '云服务', 'Cloud'],
  ['explore', Compass, '探索', 'Explore'],
  ['chat', UsersRound, '聊天', 'Chat'],
];

const mobileSecondaryItems: readonly RailItem[] = [
  ['connect', Network, '连接接入', 'Connect'],
  ['integrations', Plug, '集成', 'Integrations'],
  ['downloads', Download, '下载', 'Downloads'],
  ['messages', Bell, '消息', 'Messages'],
  ['settings', Settings, '设置', 'Settings'],
];

export function DemoRail({
  demo,
  surface,
  onSelect,
  unreadMessages = 0,
  hasUnreadChat = true,
  messagesOpen = false,
  onToggleMessages,
}: {
  demo: HeroDemo;
  surface: HeroDemoSurface;
  onSelect: (next: HeroDemoSurface, target?: string) => void;
  unreadMessages?: number;
  hasUnreadChat?: boolean;
  messagesOpen?: boolean;
  onToggleMessages?: () => void;
}) {
  const [menu, setMenu] = useState(false);
  const menuWrapRef = useRef<HTMLDivElement>(null);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const reducedMotion = useNimiReducedMotion();
  const zh = demo.appPreview.locale === 'zh';
  const menuMotion = nimiOverlayPanelMotion({
    kind: 'popover',
    side: 'top',
    align: 'start',
    reducedMotion,
  });

  useEffect(() => {
    if (!menu) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return;
      if (menuWrapRef.current?.contains(event.target)) return;
      setMenu(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      setMenu(false);
      menuTriggerRef.current?.focus({ preventScroll: true });
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown, { capture: true });
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown, { capture: true });
    };
  }, [menu]);

  const renderGroup = (items: readonly RailItem[]) =>
    items.map(([id, Icon, shortZh, shortEn]) => (
      <button
        type="button"
        key={id}
        className="demo-rail-button"
        data-section={id}
        aria-label={demo.nav[id]}
        title={demo.nav[id]}
        aria-pressed={surface === id}
        onClick={() => onSelect(id)}
      >
        <span className="demo-rail-icon-wrap">
          <Icon size={18} strokeWidth={1.7} aria-hidden="true" />
          {id === 'chat' && hasUnreadChat && surface !== 'chat' && (
            <span className="demo-rail-unread-dot" aria-hidden="true" />
          )}
        </span>
        <span className="demo-rail-label">{id === 'apps' ? demo.nav.apps : zh ? shortZh : shortEn}</span>
      </button>
    ));

  return (
    <nav
      aria-label={demo.windowTitle}
      className="demo-primary-rail"
      onKeyDown={(event) => {
        if (event.key === 'Escape') setMenu(false);
      }}
    >
      <button
        type="button"
        className="demo-home-logo"
        data-section="home"
        aria-label={demo.nav.home}
        title={demo.nav.home}
        aria-pressed={surface === 'home'}
        onClick={() => onSelect('home')}
      >
        <img src="/logo.svg" alt="" />
        <span className="demo-rail-label">{demo.nav.home}</span>
      </button>
      <div className="demo-primary-items">
        {renderGroup(topGroup)}
        <span className="demo-rail-divider" role="separator" aria-hidden="true" />
        {renderGroup(infraGroup)}
        <span className="demo-rail-divider" role="separator" aria-hidden="true" />
        {renderGroup(commGroup)}
      </div>
      <div className="demo-rail-bottom">
        <button
          type="button"
          className="demo-rail-button"
          data-section="downloads"
          aria-label={demo.nav.downloads}
          title={demo.nav.downloads}
          aria-pressed={surface === 'downloads'}
          onClick={() => onSelect('downloads')}
        >
          <Download size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="demo-rail-button"
          data-section="messages"
          aria-label={demo.nav.messages}
          title={demo.nav.messages}
          aria-expanded={onToggleMessages ? messagesOpen : undefined}
          aria-haspopup={onToggleMessages ? 'dialog' : undefined}
          aria-pressed={surface === 'messages' || messagesOpen}
          onClick={() => (onToggleMessages ? onToggleMessages() : onSelect('messages'))}
        >
          <span className="demo-rail-icon-wrap">
            <Bell size={18} aria-hidden="true" />
            {unreadMessages > 0 && <span className="demo-rail-unread-dot" aria-hidden="true" />}
          </span>
        </button>
        <div className="relative" ref={menuWrapRef}>
          <button
            ref={menuTriggerRef}
            type="button"
            className="demo-account-avatar"
            aria-label={zh ? '账户菜单' : 'Account menu'}
            aria-haspopup="menu"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            <img src={demo.chat.self.avatarUrl} alt="" className="h-full w-full rounded-full" />
          </button>
          <AnimatePresence>
            {menu && (
              <motion.div
                role="menu"
                data-demo-nested-dialog="true"
                className="demo-account-menu"
                {...menuMotion}
                style={{ ...menuMotion.style, transformOrigin: 'bottom left' }}
              >
                <strong>{zh ? '本机用户' : 'Local account'}</strong>
                <small>{demo.home.badge}</small>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onSelect('settings', 'profile');
                    setMenu(false);
                  }}
                >
                  <UserRound size={16} />
                  {demo.home.settingsGroups[1]!.items[0]!.label}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onSelect('settings');
                    setMenu(false);
                  }}
                >
                  <Settings size={16} />
                  {demo.nav.settings}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onSelect('settings', 'troubleshooting');
                    setMenu(false);
                  }}
                >
                  <Wrench size={16} />
                  {demo.home.settingsGroups[3]!.items[0]!.label}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </nav>
  );
}

export function DemoSurfaceSwitcher({
  demo,
  surface,
  onSelect,
}: {
  demo: HeroDemo;
  surface: HeroDemoSurface;
  onSelect: (next: HeroDemoSurface, target?: string) => void;
}) {
  const [moreOpen, setMoreOpen] = useState(false);
  const moreWrapRef = useRef<HTMLDivElement>(null);
  const moreTriggerRef = useRef<HTMLButtonElement>(null);
  const zh = demo.appPreview.locale === 'zh';
  const secondaryActive =
    mobileSecondaryItems.some(([id]) => id === surface) || surface === 'diagnostics';

  useEffect(() => {
    setMoreOpen(false);
  }, [surface]);

  useEffect(() => {
    if (!moreOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return;
      if (moreWrapRef.current?.contains(event.target)) return;
      setMoreOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      setMoreOpen(false);
      moreTriggerRef.current?.focus({ preventScroll: true });
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown, { capture: true });
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown, { capture: true });
    };
  }, [moreOpen]);

  return (
    <nav className="demo-mobile-nav" aria-label={demo.windowTitle}>
      <div className="demo-mobile-nav-pills">
        {mobilePrimaryItems.map(([id, Icon, shortZh, shortEn]) => {
          const label = id === 'apps' ? demo.nav.apps : zh ? shortZh : shortEn;
          return (
            <button
              key={id}
              type="button"
              className="demo-mobile-pill"
              data-mobile-nav-surface={id}
              aria-label={demo.nav[id]}
              aria-pressed={surface === id}
              onClick={() => {
                setMoreOpen(false);
                onSelect(id);
              }}
            >
              <Icon size={14} aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
      <div className="demo-mobile-more-wrap" ref={moreWrapRef}>
        <button
          ref={moreTriggerRef}
          type="button"
          className={cn(
            'demo-mobile-pill demo-mobile-more-trigger',
            secondaryActive && 'is-secondary-active',
          )}
          data-mobile-nav-more="true"
          aria-label={zh ? '更多页面' : 'More views'}
          aria-haspopup="menu"
          aria-expanded={moreOpen}
          onClick={() => setMoreOpen((open) => !open)}
        >
          <Ellipsis size={14} aria-hidden="true" />
          <span>{demo.home.more}</span>
        </button>
        {moreOpen && (
          <div
            role="menu"
            aria-label={demo.home.more}
            data-demo-nested-dialog="true"
            data-mobile-nav-more-menu="true"
            className="demo-mobile-more-menu"
          >
            {mobileSecondaryItems.map(([id, Icon, shortZh, shortEn]) => {
              const label = zh ? shortZh : shortEn;
              const active = surface === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="menuitem"
                  className="demo-mobile-more-item"
                  data-mobile-nav-surface={id}
                  aria-label={demo.nav[id]}
                  aria-current={active ? 'page' : undefined}
                  data-active={active || undefined}
                  onClick={() => {
                    setMoreOpen(false);
                    onSelect(id);
                  }}
                >
                  <Icon size={15} aria-hidden="true" />
                  <span>{label}</span>
                  {active && <Check size={14} className="ml-auto" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </nav>
  );
}
