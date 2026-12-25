import { Suspense, lazy, useEffect, useRef, useState, type ReactNode } from 'react';
import { Info } from 'lucide-react';
import { Button, Dialog, DialogBody, DialogContent, DialogTitle, EmptyState } from '@nimiplatform/kit/ui';
import type { HeroDemo, HeroDemoAppItem } from '../content/landing-content.js';
import type { DemoAppTab, PreviewDestination, PreviewScreen } from '../content/demo-navigation.js';
import { COURTYARD_PARTNER } from '../content/demo-tour.js';
import { previewApps } from '../content/preview-apps.js';
import { AppPreviewLocaleProvider } from '../i18n/app-preview-locale.js';
import { loadAppPreview, type DeferredApp, type LoadedPreview } from './app-preview-loaders.js';
import { DemoWindowHeader, type DemoWindowClose } from './demo-window-header.js';
import { DemoErrorBoundary } from './demo-error-boundary.js';
import type { DemoZhiyuWindowHeaderProps } from './demo-zhiyu-preview.js';
import { DemoAppsWorkspace, DemoZhiyuPreview } from './lazy-demo-surfaces.js';

const DemoUtopiaPreview = lazy(async () => {
  const [module] = await Promise.all([
    import('./demo-utopia-preview.js'),
    typeof document !== 'undefined' && import('../demo-utopia.css'),
  ]);
  return { default: module.DemoUtopiaPreview };
});

export const DEMO_PREVIEW_APP_IDS = previewApps.map(({ id }) => id);
const previewsById = new Map(previewApps.map(app => [app.id, app]));
const NESTED_OVERLAY_SELECTOR =
  '[data-demo-nested-dialog], [role="menu"], dialog[open], [role="listbox"]';

function hasOpenNestedOverlay(): boolean {
  if (typeof document === 'undefined') return false;
  const candidates = document.querySelectorAll(NESTED_OVERLAY_SELECTOR);
  for (const el of candidates) {
    if (el.getAttribute('data-state') === 'closed') continue;
    if (el.closest('[aria-hidden="true"]')) continue;
    if (el instanceof HTMLElement && el.style.pointerEvents === 'none') continue;
    return true;
  }
  return false;
}

function DeferredPreview({ app, preview, screen, guiding, fallback, unavailable }: {
  app: DeferredApp;
  preview: HeroDemo['appPreview'];
  screen: PreviewScreen;
  guiding: boolean;
  fallback: ReactNode;
  unavailable: ReactNode;
}) {
  const [loaded, setLoaded] = useState<LoadedPreview | 'failed'>();
  // The parent keys this view by App and locale. Zhiyu's companion list can
  // change independently and must not replace the active App's component.
  const [initialPreview] = useState(preview);
  useEffect(() => {
    let canceled = false;
    void loadAppPreview(app, initialPreview).then(
      result => { if (!canceled) setLoaded(result); },
      () => { if (!canceled) setLoaded('failed'); },
    );
    return () => { canceled = true; };
  }, [app, initialPreview]);

  if (!loaded) return fallback;
  if (loaded === 'failed') return unavailable;
  return (
    <AppPreviewLocaleProvider locale={preview.locale} messages={loaded.messages}>
      <loaded.View screen={screen} guiding={guiding} />
    </AppPreviewLocaleProvider>
  );
}

/** The same App dialog is opened by a library launch and by the ecosystem directory. */
export function DemoAppPreview({ opened, guiding, apps, preview, onClose, onBody, caption, headerActions, inline = false, chromeless = false }: {
  opened?: PreviewDestination;
  inline?: boolean;
  chromeless?: boolean;
  guiding: boolean;
  apps: HeroDemo['apps'];
  preview: HeroDemo['appPreview'];
  onClose: () => void;
  onBody?: (node: HTMLDivElement | null) => void;
  caption?: ReactNode;
  headerActions?: ReactNode;
}) {
  const currentApp = apps.items.find(item => item.id === opened?.appId);
  // Keep last opened app cached so non-inline Dialog exit animation renders real content instead of a blank box.
  const lastCacheRef = useRef<{ opened: PreviewDestination; app: HeroDemoAppItem } | null>(null);
  if (opened && currentApp) {
    lastCacheRef.current = { opened, app: currentApp };
  }
  const displayOpened = (opened && currentApp) ? opened : lastCacheRef.current?.opened;
  const displayApp = (opened && currentApp) ? currentApp : lastCacheRef.current?.app;
  const isOpen = Boolean(opened && currentApp);

  const [details, setDetails] = useState<DemoAppTab | null>(null);
  useEffect(() => {
    setDetails(null);
  }, [opened?.appId]);

  const dismiss = () => {
    if (hasOpenNestedOverlay()) {
      return;
    }
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      if (hasOpenNestedOverlay()) return;
      event.preventDefault();
      event.stopPropagation();
      if (details) {
        setDetails(null);
      } else {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, details, onClose]);

  const zh = preview.locale === 'zh';
  const closeControl: DemoWindowClose = {
    label: inline
      ? (zh ? '返回应用列表' : 'Back to apps')
      : apps.closeLabel,
    onClose: () => onClose(),
    variant: inline ? 'back' : 'close',
  };
  const detailsToggle = displayApp && (inline || displayOpened?.screen === 'discovery') ? (
    <Button
      size="sm"
      tone={details ? 'primary' : 'secondary'}
      className="demo-preview-details"
      aria-pressed={Boolean(details)}
      onClick={() => setDetails(current => (current ? null : 'overview'))}
    >
      <Info size={14} aria-hidden="true" />
      <span>{details ? (zh ? '返回预览' : 'Back to preview') : (zh ? '应用详情' : 'App details')}</span>
    </Button>
  ) : headerActions;

  const mergedZhiyuHeader: DemoZhiyuWindowHeaderProps | undefined =
    displayApp?.id === 'nimi.zhiyu' && !chromeless && !details
      ? { title: displayApp.name, iconSrc: displayApp.iconSrc, close: closeControl, children: detailsToggle }
      : undefined;

  const definition = displayApp && previewsById.get(displayApp.id);
  const lang = zh ? 'zh-CN' : 'en';
  const fallback = (
    <>
      {mergedZhiyuHeader && <DemoWindowHeader {...mergedZhiyuHeader} />}
      <div className={inline ? 'tour-load-state' : 'tour-load-state flex-1'} aria-busy="true">{displayApp?.name}</div>
    </>
  );
  const unavailable = (
    <div className="flex flex-1 items-center justify-center p-6">
      <EmptyState title={apps.previewUnavailableTitle} description={apps.previewUnavailableBody} />
    </div>
  );

  let replica: ReactNode = unavailable;
  if (definition && displayOpened) {
    if (definition.id === 'nimi.zhiyu' || definition.id === 'nimi.utopia') {
      const { screen, partnerId = COURTYARD_PARTNER } = displayOpened;
      replica = (
        <AppPreviewLocaleProvider key={preview.locale} locale={preview.locale} messages={preview.messages}>
          {definition.id === 'nimi.zhiyu' ? (
            <DemoZhiyuPreview
              content={preview.zhiyu}
              guiding={guiding}
              initialDiscovery={screen === 'discovery'}
              initialPartnerId={screen === 'companion' || screen === 'memory' || screen === 'home' ? partnerId : null}
              initialPanel={screen === 'memory' ? 'cognition' : undefined}
              windowHeader={mergedZhiyuHeader}
              hideWindowChrome={chromeless}
            />
          ) : <DemoUtopiaPreview content={preview.utopia} />}
        </AppPreviewLocaleProvider>
      );
    } else {
      replica = (
        <DeferredPreview
          key={`${definition.id}:${preview.locale}`}
          app={definition}
          preview={preview}
          screen={displayOpened.screen}
          guiding={guiding}
          fallback={fallback}
          unavailable={unavailable}
        />
      );
    }
  }
  const failed = (
    <>
      {mergedZhiyuHeader && <DemoWindowHeader {...mergedZhiyuHeader} />}
      {unavailable}
    </>
  );
  const body = (
    <DemoErrorBoundary key={displayApp?.id} fallback={failed}>
      <Suspense fallback={fallback}>{replica}</Suspense>
    </DemoErrorBoundary>
  );

  if (inline) {
    if (!currentApp || !opened) return null;
    const content = (
      <div
        ref={onBody}
        hidden={Boolean(details)}
        className={chromeless ? 'demo-embedded-app-body h-full' : 'demo-embedded-app-body'}
        data-tour-surface=""
        data-tour-anchor="app-content"
        data-demo-app-id={currentApp.id}
        lang={lang}
      >
        {body}
      </div>
    );
    if (chromeless) return content;
    return (
      <section className="hero-demo-frame demo-embedded-app" aria-label={currentApp.name} data-testid="demo-embedded-app">
        {!mergedZhiyuHeader && (
          <DemoWindowHeader title={currentApp.name} iconSrc={currentApp.iconSrc} close={closeControl}>
            {detailsToggle}
          </DemoWindowHeader>
        )}
        {content}
        {details && (
          <div className="demo-embedded-app-body demo-embedded-app-details" data-demo-app-id={currentApp.id} lang={lang}>
            <Suspense fallback={<div className="tour-load-state" aria-busy="true">{currentApp.name}</div>}>
              <DemoAppsWorkspace
                apps={apps}
                preview={preview}
                selection={{ appId: currentApp.id, tab: details }}
                onSelect={selection => (selection.appId ? setDetails(selection.tab) : setDetails(null))}
                onLaunch={() => setDetails(null)}
              />
            </Suspense>
          </div>
        )}
      </section>
    );
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) dismiss();
      }}
    >
      <DialogContent
        onClose={dismiss}
        className="demo-window-dialog demo-app-dialog"
        data-testid="demo-app-preview"
      >
        <DialogTitle className="sr-only">{displayApp?.name ?? ''}</DialogTitle>
        {(!mergedZhiyuHeader || details) && (
          <DemoWindowHeader title={displayApp?.name ?? ''} iconSrc={displayApp?.iconSrc} close={closeControl}>
            {detailsToggle}
          </DemoWindowHeader>
        )}
        <DialogBody className="min-h-0 flex-1 p-0">
          {displayApp && (
            <div ref={onBody} hidden={Boolean(details)} className="flex h-full min-h-0 flex-col" data-tour-surface="" data-demo-app-id={displayApp.id} lang={lang}>
              {body}
            </div>
          )}
          {displayApp && details && (
            <Suspense fallback={<div className="tour-load-state" aria-busy="true">{displayApp.name}</div>}>
              <DemoAppsWorkspace apps={apps} preview={preview} selection={{ appId: displayApp.id, tab: details }}
                onSelect={selection => selection.appId ? setDetails(selection.tab) : dismiss()}
                onLaunch={() => setDetails(null)} />
            </Suspense>
          )}
        </DialogBody>
        {caption && <div className="tour-dialog-caption">{caption}</div>}
      </DialogContent>
    </Dialog>
  );
}
