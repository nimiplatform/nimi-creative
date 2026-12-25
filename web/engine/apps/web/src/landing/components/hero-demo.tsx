import { ArrowLeft, ArrowRight, PanelLeft, Send, X } from 'lucide-react';
import { DemoHomeSurface, DemoMessages, DemoMessagesDrawer, DemoQuickJumpModal } from './demo-home.js';
import { AnimatePresence, cn, motion, useNimiReducedMotion } from '@nimiplatform/kit/ui';
import {
  DemoAppsSurface,
  DemoCloudSetup,
  DemoCloudSurface,
  DemoConnectSurface,
  DemoDiagnosticsSurface,
  DemoDownloadsSurface,
  DemoExploreSurface,
  DemoIntegrationsSurface,
  DemoRuntimeSurface,
  DemoSessionChat,
  DemoSettingsSurface,
  DemoZhiyuPreview,
} from './lazy-demo-surfaces.js';
import { DemoRail, DemoSurfaceSwitcher } from './demo-rail.js';
import { DemoAppPreview } from './demo-app-preview.js';
import { Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, useTransition, type ReactNode, type Ref } from 'react';
import type { HeroDemoSurface, LandingContent } from '../content/landing-content.js';
import { EXAMPLE_LOG } from '../content/demo-tour.js';
import { AppPreviewLocaleProvider } from '../i18n/app-preview-locale.js';

import { useHeroDemoSession } from './hero-demo-context.js';
import { DemoWindowHeader, type DemoWindowClose } from './demo-window-header.js';

export type HeroGuideStep = 'open-zhiyu' | 'send' | 'home-chat' | 'done';
export function resolveHeroGuideStep(params: {
  activeTab: 'zhiyu' | 'home-chat' | 'home-overview';
  syncedTurnCount: number;
  completedHandoff: boolean;
}): HeroGuideStep {
  if (params.completedHandoff || (params.activeTab === 'home-chat' && params.syncedTurnCount > 0)) {
    return 'done';
  }
  if (params.syncedTurnCount > 0) return 'home-chat';
  if (params.activeTab === 'zhiyu') return 'send';
  return 'open-zhiyu';
}

export type HeroContinuityGuideConfig = {
  formatStepLabel: (step: number) => string;
  skipLabel: string;
  step1Title: string;
  step1Action: string;
  step2Title: string;
  step2Action: string;
  step3Title: string;
  step3Action: string;
  doneText: string;
};

export type HeroContinuitySwitcherConfig = {
  partnerId: string;
  zhiyuWindowTitle: string;
  ariaLabel: string;
  quickSendLabel: string;
  viewSyncedLabel: string;
  sampleText: string;
  sampleReply: string;
  tabZhiyu: string;
  tabHomeChat: string;
  tabHomeOverview: string;
  formatSyncedBadge: (count: number) => string;
  guide?: HeroContinuityGuideConfig;
};

export type HeroDemoProps = {
  expanded?: boolean;
  windowTitle?: string;
  windowActions?: ReactNode;
  windowClose?: DemoWindowClose;
  inlinePreview?: boolean;
  disablePreviewModal?: boolean;
  previewHeaderActions?: ReactNode;
  continuitySwitcher?: HeroContinuitySwitcherConfig;
  stageActive?: boolean;
  surfaceOverride?: HeroDemoSurface;
  onSurfaceNavigate?: () => void;
  riskCopy?: LandingContent['riskControl'];
  previewCaption?: ReactNode;
  onPreviewBody?: (node: HTMLDivElement | null) => void;
  openChatRef?: Ref<HTMLButtonElement>;
};

export function HeroDemoView({ expanded, windowTitle, windowActions, windowClose, inlinePreview, disablePreviewModal, previewHeaderActions, continuitySwitcher, stageActive, surfaceOverride, onSurfaceNavigate, riskCopy, previewCaption, onPreviewBody, openChatRef }: HeroDemoProps) {
  const {
    demo,
    preview,
    guideStep,
    homeRevision,
    openPreview,
    closePreview,
    history,
    position,
    current,
    surface,
    selectedChatTargetId,
    sidebar,
    setSidebar,
    preferences,
    setPreferences,
    setComposerDrafts,
    localMessages,
    messages,
    navigate,
    goHistory,
    readMessage,
    hideMessage,
    changeLocale,
    addExplorePartner,
    submitTo,
  } = useHeroDemoSession();
  const reducedMotion = useNimiReducedMotion() || preferences.reducedMotion;
  const [continuityMode, setContinuityMode] = useState<'zhiyu' | 'home'>('home');
  const [guideDismissed, setGuideDismissed] = useState(false);
  const [completedHandoff, setCompletedHandoff] = useState(false);
  const [quickJumpOpen, setQuickJumpOpen] = useState(false);
  const [messagesDrawerOpen, setMessagesDrawerOpen] = useState(false);
  const [chatVisited, setChatVisited] = useState(false);
  const focusChatComposer = useRef(false);
  const chatSurfaceRef = useCallback((node: HTMLDivElement | null) => {
    if (!node || !focusChatComposer.current) return;
    focusChatComposer.current = false;
    node.querySelector('textarea')?.focus({ preventScroll: true });
  }, []);
  const [navigating, startNavigation] = useTransition();
  const handleNavigate = useCallback((nextSurface: HeroDemoSurface, target?: string) => {
    if (nextSurface === 'chat') setChatVisited(true);
    startNavigation(() => {
      navigate(nextSurface, target);
      onSurfaceNavigate?.();
    });
  }, [navigate, onSurfaceNavigate, startNavigation]);

  const activeSurface = surfaceOverride ?? surface;
  const showInlineZhiyu = Boolean(continuitySwitcher && continuityMode === 'zhiyu');
  const inlineAppActive = Boolean(inlinePreview && preview);

  useLayoutEffect(() => {
    // A visitor can leave chat while its first download is still pending.
    if (activeSurface !== 'chat' || showInlineZhiyu) focusChatComposer.current = false;
  }, [activeSurface, showInlineZhiyu]);

  // Global Ctrl+K / Cmd+K Quick Jump listener inside the Nimi Home window.
  useEffect(() => {
    if (showInlineZhiyu) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        event.stopPropagation();
        setMessagesDrawerOpen(false);
        setQuickJumpOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showInlineZhiyu]);

  const activeContinuityTab: 'zhiyu' | 'home-chat' | 'home-overview' = showInlineZhiyu
    ? 'zhiyu'
    : activeSurface === 'chat' && selectedChatTargetId === continuitySwitcher?.partnerId
      ? 'home-chat'
      : 'home-overview';
  const syncedTurnCount = continuitySwitcher
    ? (localMessages[continuitySwitcher.partnerId]?.length ?? 0)
    : 0;
  const heroGuide = continuitySwitcher?.guide;
  const heroGuideStep = resolveHeroGuideStep({
    activeTab: activeContinuityTab,
    syncedTurnCount,
    completedHandoff,
  });
  const showHeroGuide = Boolean(
    heroGuide
    && stageActive
    && !windowClose
    && !guideDismissed
    && !preview
    && (activeSurface === 'home' || showInlineZhiyu || activeContinuityTab === 'home-chat'),
  );

  useEffect(() => {
    if (activeContinuityTab === 'home-chat' && syncedTurnCount > 0 && !completedHandoff) {
      setCompletedHandoff(true);
    }
  }, [activeContinuityTab, syncedTurnCount, completedHandoff]);

  useEffect(() => {
    if (!showHeroGuide || heroGuideStep !== 'done') return;
    const timer = window.setTimeout(() => setGuideDismissed(true), 5500);
    return () => window.clearTimeout(timer);
  }, [showHeroGuide, heroGuideStep]);

  const effectiveWindowTitle = showInlineZhiyu && continuitySwitcher
    ? continuitySwitcher.zhiyuWindowTitle
    : (windowTitle ?? demo.windowTitle);
  const effectiveWindowIcon = showInlineZhiyu
    ? '/demo/zhiyu-icon.png'
    : continuitySwitcher
      ? '/logo.svg'
      : undefined;

  const windowHeaderChildren = (
    <>
      <span className="demo-preview-badge" title={demo.home.note}>
        {demo.home.badge}
      </span>
      {windowActions}
    </>
  );

  const openZhiyu = () => {
    setContinuityMode('zhiyu');
  };

  const openHomeChat = () => {
    if (!continuitySwitcher) return;
    navigate('chat', continuitySwitcher.partnerId);
    setContinuityMode('home');
  };

  const openHomeOverview = () => {
    navigate('home');
    setContinuityMode('home');
  };

  const sendSampleLine = () => {
    if (!continuitySwitcher) return;
    submitTo(
      continuitySwitcher.partnerId,
      { text: continuitySwitcher.sampleText },
      continuitySwitcher.sampleReply,
    );
  };

  const openAppFromSurface = useCallback((appId: string) => {
    if (continuitySwitcher && appId === 'nimi.zhiyu') openZhiyu();
    else openPreview(appId, appId === 'nimi.zhiyu' ? 'companion' : undefined);
  }, [continuitySwitcher, openPreview]);

  const openChatFromHome = useCallback((id: string, text?: string, reply?: string) => {
    if (text && id.startsWith('human:')) {
      setComposerDrafts(previous => ({ ...previous, [id]: text }));
    } else if (text) {
      const fallbackReply = demo.appPreview.locale === 'zh'
        ? '这是浏览器里的 Nimi Home 界面演示，不连接你的电脑或真实模型。下载安装 Nimi Home 后，你的提问会直接交给自己选定的本地或云端模型回答；现在可以先点左侧「应用」、「AI 能力」或「云服务」逛逛桌面端界面。'
        : 'This is an interactive UI tour in your browser—no real models are connected. In the desktop Nimi Home app, your message goes straight to your chosen local or cloud model. Explore Apps, AI Capabilities, or Cloud Services on the left to see how it fits together.';
      submitTo(id, { text }, reply ?? fallbackReply);
    }
    focusChatComposer.current = true;
    handleNavigate('chat', id);
  }, [demo.appPreview.locale, handleNavigate, setComposerDrafts, submitTo]);

  const continuityBar = continuitySwitcher ? (
    <div className="story-continuity-bar" data-testid="hero-continuity-bar">
      <div className="story-continuity-tabs" role="group" aria-label={continuitySwitcher.ariaLabel}>
        <button
          type="button"
          className={cn(
            'story-continuity-tab',
            activeContinuityTab === 'home-overview' && 'is-active',
          )}
          aria-pressed={activeContinuityTab === 'home-overview'}
          onClick={openHomeOverview}
        >
          <img src="/logo.svg" alt="" width={16} height={16} />
          <span>{continuitySwitcher.tabHomeOverview}</span>
        </button>
        <button
          type="button"
          className={cn(
            'story-continuity-tab',
            activeContinuityTab === 'zhiyu' && 'is-active',
            showHeroGuide && heroGuideStep === 'open-zhiyu' && 'is-guide-target',
          )}
          aria-pressed={activeContinuityTab === 'zhiyu'}
          onClick={openZhiyu}
        >
          <img src="/demo/zhiyu-icon.png" alt="" width={16} height={16} />
          <span>{continuitySwitcher.tabZhiyu}</span>
        </button>
        <button
          type="button"
          className={cn(
            'story-continuity-tab',
            activeContinuityTab === 'home-chat' && 'is-active',
            showHeroGuide && heroGuideStep === 'home-chat' && 'is-guide-target',
          )}
          aria-pressed={activeContinuityTab === 'home-chat'}
          onClick={openHomeChat}
        >
          <img src="/logo.svg" alt="" width={16} height={16} />
          <span>{continuitySwitcher.tabHomeChat}</span>
          {syncedTurnCount > 0 ? (
            <em className="story-continuity-badge">
              {continuitySwitcher.formatSyncedBadge(syncedTurnCount)}
            </em>
          ) : null}
        </button>
      </div>
      {showInlineZhiyu && !showHeroGuide ? (
        <div className="story-continuity-actions">
          {syncedTurnCount > 0 ? (
            <button
              type="button"
              className="story-continuity-quick-send is-synced"
              onClick={openHomeChat}
            >
              <span>{continuitySwitcher.viewSyncedLabel}</span>
              <ArrowRight size={13} aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              className={cn(
                'story-continuity-quick-send',
                showHeroGuide && heroGuideStep === 'send' && 'is-guide-target',
              )}
              onClick={sendSampleLine}
            >
              <Send size={13} aria-hidden="true" />
              <span>{continuitySwitcher.quickSendLabel}</span>
            </button>
          )}
        </div>
      ) : null}
    </div>
  ) : null;

  const currentGuideStepNumber = heroGuideStep === 'open-zhiyu' ? 1 : heroGuideStep === 'send' ? 2 : 3;

  const tourStrip = showHeroGuide && heroGuide ? (
    <div className="tour-strip" data-testid="hero-stage-guide" data-guide-step={heroGuideStep}>
      {heroGuideStep === 'done' ? <span role="status">{heroGuide.doneText}</span> : <>
        <b>{currentGuideStepNumber}/3</b>
        <span>{heroGuideStep === 'open-zhiyu' ? heroGuide.step1Title : heroGuideStep === 'send' ? heroGuide.step2Title : heroGuide.step3Title}</span>
        <button type="button" onClick={heroGuideStep === 'open-zhiyu' ? openZhiyu : heroGuideStep === 'send' ? sendSampleLine : openHomeChat}>
          {heroGuideStep === 'open-zhiyu' ? heroGuide.step1Action : heroGuideStep === 'send' ? heroGuide.step2Action : heroGuide.step3Action}
          <ArrowRight size={14} aria-hidden="true" />
        </button>
      </>}
      <button type="button" aria-label={heroGuide.skipLabel} onClick={() => setGuideDismissed(true)}><X size={17} aria-hidden="true"/></button>
    </div>
  ) : null;

  const unreadMessagesCount = messages.filter(item => item.unread).length;
  const surfaceTransition = { duration: reducedMotion ? 0 : 0.12, ease: [0.2, 0, 0, 1] as const };
  const appOverlayTransition = { duration: reducedMotion ? 0 : 0.18, ease: [0.2, 0, 0, 1] as const };

  const windowFrame = (
    <div
      className={cn('hero-demo-frame demo-home-frame relative', expanded && 'flex h-full min-h-0 flex-col')}
      data-demo-overview={activeSurface === 'home' && !showInlineZhiyu ? true : undefined}
      data-demo-stage={!showInlineZhiyu ? activeSurface : undefined}
      data-demo-owns-scroll="true"
      data-demo-interactive="true"
      data-demo-theme={preferences.theme}
      data-demo-reduced-motion={preferences.reducedMotion}
    >
      {showInlineZhiyu && continuitySwitcher ? (
        <div
          className={
            expanded
              ? 'demo-embedded-app-body flex min-h-0 flex-1 flex-col'
              : 'demo-embedded-app-body flex flex-col h-[520px] md:h-[620px] lg:h-[min(720px,80vh)] xl:h-[min(780px,82vh)] 2xl:h-[min(840px,84vh)]'
          }
          lang={demo.appPreview.locale === 'zh' ? 'zh-CN' : 'en'}
        >
          <Suspense
            fallback={
              <>
                <DemoWindowHeader
                  title={effectiveWindowTitle}
                  iconSrc={effectiveWindowIcon}
                  close={windowClose}
                >
                  {windowHeaderChildren}
                </DemoWindowHeader>
                <div className="tour-load-state flex-1" aria-busy="true">{continuitySwitcher.tabZhiyu}</div>
              </>
            }
          >
            <AppPreviewLocaleProvider locale={demo.appPreview.locale} messages={demo.appPreview.messages}>
              <DemoZhiyuPreview
                key={continuitySwitcher.partnerId}
                content={demo.appPreview.zhiyu}
                initialPartnerId={continuitySwitcher.partnerId}
                windowHeader={{
                  title: effectiveWindowTitle,
                  iconSrc: effectiveWindowIcon,
                  close: windowClose,
                  children: windowHeaderChildren,
                }}
              />
            </AppPreviewLocaleProvider>
          </Suspense>
        </div>
      ) : (
        <div className="demo-shell-underlay flex min-h-0 flex-1 flex-col" inert={inlineAppActive || undefined}>
          <DemoWindowHeader
            title={effectiveWindowTitle}
            iconSrc={effectiveWindowIcon}
            close={windowClose}
            navigation={<>
              <button
                type="button"
                className="demo-icon-button"
                aria-label={demo.home.back}
                disabled={position === 0}
                onClick={() => goHistory(-1)}
              >
                <ArrowLeft size={17} />
              </button>
              <button
                type="button"
                className="demo-icon-button"
                aria-label={demo.appPreview.locale === 'zh' ? '前进' : 'Forward'}
                disabled={position === history.length - 1}
                onClick={() => goHistory(1)}
              >
                <ArrowRight size={17} />
              </button>
              <button
                type="button"
                className="demo-icon-button demo-sidebar-toggle"
                aria-label={demo.appPreview.locale === 'zh' ? '切换侧栏' : 'Toggle sidebar'}
                aria-pressed={sidebar}
                onClick={() => setSidebar(!sidebar)}
              >
                <PanelLeft size={17} />
              </button>
            </>}
          >
            {windowHeaderChildren}
          </DemoWindowHeader>
          <div className="demo-mobile-nav-wrap md:hidden">
            <DemoSurfaceSwitcher demo={demo} surface={activeSurface} onSelect={handleNavigate} />
          </div>
          <div
            className={
              expanded
                ? 'demo-window-body flex min-h-0 flex-1'
                : 'demo-window-body flex h-[520px] md:h-[620px] lg:h-[min(720px,80vh)] xl:h-[min(780px,82vh)] 2xl:h-[min(840px,84vh)]'
            }
          >
            {sidebar && (
              <div className="hidden md:flex">
                <DemoRail
                  demo={demo}
                  surface={activeSurface}
                  unreadMessages={unreadMessagesCount}
                  hasUnreadChat={!chatVisited}
                  messagesOpen={messagesDrawerOpen}
                  onToggleMessages={() => {
                    setQuickJumpOpen(false);
                    setMessagesDrawerOpen((open) => !open);
                  }}
                  onSelect={handleNavigate}
                />
              </div>
            )}
            <div className="demo-window-content min-w-0 flex-1" aria-busy={navigating || undefined} inert={navigating || undefined}>
              <Suspense
                fallback={<div className="tour-load-state" aria-busy="true">{demo.nav[activeSurface]}</div>}
              >
                <AnimatePresence initial={false}>
                  <motion.div
                    key={`${homeRevision}:${activeSurface}:${activeSurface === 'explore' || activeSurface === 'chat' ? '' : current.target ?? ''}`}
                    ref={activeSurface === 'chat' ? chatSurfaceRef : undefined}
                    data-demo-surface
                    className="h-full min-h-0"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1, transition: surfaceTransition }}
                    exit={{
                      opacity: 0,
                      position: 'absolute',
                      inset: 0,
                      zIndex: 0,
                      pointerEvents: 'none',
                      transition: surfaceTransition,
                    }}
                  >
                    {activeSurface === 'home' && (
                      <DemoHomeSurface
                        demo={demo}
                        messages={messages}
                        openChatRef={openChatRef}
                        partnerId={continuitySwitcher?.partnerId}
                        guideHighlightAppId={showHeroGuide && heroGuideStep === 'open-zhiyu' ? 'nimi.zhiyu' : undefined}
                        messagesOpen={messagesDrawerOpen}
                        onOpenQuickJump={() => {
                          setMessagesDrawerOpen(false);
                          setQuickJumpOpen(true);
                        }}
                        onOpenMessages={() => {
                          setQuickJumpOpen(false);
                          setMessagesDrawerOpen((open) => !open);
                        }}
                        onOpenApp={openAppFromSurface}
                        onOpenChat={openChatFromHome}
                        onNavigate={handleNavigate}
                        onRead={readMessage}
                        onHide={hideMessage}
                      />
                    )}
                    {activeSurface === 'chat' && (
                      <DemoSessionChat
                        key={selectedChatTargetId === EXAMPLE_LOG ? current.view ?? 'log' : 'chat'}
                        targetId={selectedChatTargetId}
                        logExample={selectedChatTargetId === EXAMPLE_LOG ? riskCopy : undefined}
                      />
                    )}
                    {activeSurface === 'explore' && (
                      <DemoExploreSurface
                        demo={demo}
                        target={current.target}
                        onBackToDiscovery={history[position - 1]?.target === 'characters' ? () => goHistory(-1) : undefined}
                        onNavigate={handleNavigate}
                        onAddPartner={addExplorePartner}
                        onChat={(character) => {
                          addExplorePartner(character);
                          handleNavigate('chat', character.id);
                        }}
                      />
                    )}
                    {activeSurface === 'apps' && (
                      <DemoAppsSurface
                        key={current.view}
                        apps={demo.apps}
                        preview={demo.appPreview}
                        onLaunch={openPreview}
                        initialTab={current.view === 'draft' ? undefined : current.view}
                        initialAppId={current.surface === 'apps' ? current.target : undefined}
                      />
                    )}
                    {activeSurface === 'runtime' && (current.target?.startsWith('cloud-setup/') ?
                      <DemoCloudSetup target={current.target} demo={demo} /> :
                      <DemoRuntimeSurface demo={demo} initialCapability={current.target} onNavigate={handleNavigate} />)}
                    {activeSurface === 'cloud' && <DemoCloudSurface demo={demo} target={current.target} />}
                    {activeSurface === 'connect' && <DemoConnectSurface demo={demo} />}
                    {activeSurface === 'integrations' && <DemoIntegrationsSurface demo={demo} target={current.target} />}
                    {activeSurface === 'messages' && (
                      <DemoMessages
                        full
                        demo={demo}
                        messages={messages}
                        onNavigate={handleNavigate}
                        onRead={readMessage}
                        onHide={hideMessage}
                      />
                    )}
                    {activeSurface === 'downloads' && <DemoDownloadsSurface demo={demo} onNavigate={handleNavigate} />}
                    {activeSurface === 'diagnostics' && <DemoDiagnosticsSurface demo={demo} target={current.target} />}
                    {activeSurface === 'settings' && (
                      <DemoSettingsSurface
                        demo={demo}
                        target={current.target}
                        preferences={preferences}
                        onPreferences={setPreferences}
                        onLocale={changeLocale}
                      />
                    )}
                  </motion.div>
                </AnimatePresence>
              </Suspense>
            </div>
          </div>
        </div>
      )}

      {inlinePreview && (
        <AnimatePresence>
          {preview && (
            <motion.div
              key={`inline-app:${preview.appId}`}
              className="demo-inline-app-overlay"
              initial={{ opacity: 0, scale: reducedMotion ? 1 : 0.98 }}
              animate={{ opacity: 1, scale: 1, transition: appOverlayTransition }}
              exit={{
                opacity: 0,
                scale: reducedMotion ? 1 : 0.98,
                pointerEvents: 'none',
                transition: appOverlayTransition,
              }}
            >
              <DemoAppPreview
                opened={preview}
                inline
                guiding={guideStep !== undefined}
                apps={demo.apps}
                preview={demo.appPreview}
                onClose={closePreview}
                onBody={onPreviewBody}
              />
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {!inlinePreview && !disablePreviewModal && (
        <DemoAppPreview
          key={preview?.screen === 'discovery' ? preview.appId : undefined}
          opened={preview}
          guiding={Boolean(preview?.guided) && guideStep !== undefined}
          apps={demo.apps}
          preview={demo.appPreview}
          onClose={closePreview}
          onBody={onPreviewBody}
          caption={previewCaption}
          headerActions={previewHeaderActions}
        />
      )}

      {!showInlineZhiyu && (
        <>
          <DemoQuickJumpModal
            open={quickJumpOpen}
            demo={demo}
            onNavigate={handleNavigate}
            onOpenApp={openAppFromSurface}
            onOpenChat={openChatFromHome}
            onClose={() => setQuickJumpOpen(false)}
          />
          <DemoMessagesDrawer
            open={messagesDrawerOpen}
            demo={demo}
            messages={messages}
            onNavigate={handleNavigate}
            onRead={readMessage}
            onHide={hideMessage}
            onClose={() => setMessagesDrawerOpen(false)}
          />
        </>
      )}
    </div>
  );

  if (continuityBar) {
    return (
      <div className={cn('story-stage-shell', expanded && 'flex h-full min-h-0 flex-col', Boolean(windowClose) && 'is-modal')}>
        {continuityBar}
        <div
          className="story-stage-window flex-1 min-h-0"
          data-hero-guide-step={showHeroGuide ? heroGuideStep : undefined}
        >
          {windowFrame}
        </div>
        {tourStrip}
      </div>
    );
  }

  return windowFrame;
}
