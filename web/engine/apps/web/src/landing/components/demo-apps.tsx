import { lazy, Suspense, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ChevronRight, Ellipsis, Layers, PackageCheck, Play, Sparkles } from 'lucide-react';
import { Button, IconButton, NimiOverlayContainer, NimiTabs, Popover, PopoverContent, PopoverTrigger, ScrollArea, SearchField } from '@nimiplatform/kit/ui';
import { AppDiscovery, useDiscoveryImages, useDiscoveryView, type DiscoveryApp } from '@nimiplatform/storefront-ui';
import type { DemoAppTab, PreviewScreen } from '../content/demo-navigation.js';
import type { HeroDemo, HeroDemoAppItem } from '../content/landing-content.js';
import { conceptPreviewAppIds, discoveryFeatures, discoveryShelves, discoveryTasks } from '../content/demo-discovery.js';
import { previewGenres } from '../content/preview-apps.js';
import { AppArtworkIcon } from './demo-app-artwork.js';
import { DemoAppOverview, discoveryMedia } from './demo-app-media.js';
import { DemoAppAccess } from './demo-app-access.js';
import { DemoErrorBoundary } from './demo-error-boundary.js';

const AppAbout = lazy(() => import('./demo-app-about.js'));

const SAMPLE_INSTALLED_IDS = new Set([
  'io.github.nimiplatform.open-notebook',
  'io.github.nimiplatform.note-gen',
  'io.github.nimiplatform.meetily',
  'io.github.nimiplatform.next-ai-draw-io',
  'io.github.nimiplatform.presenton',
  'io.github.nimiplatform.nextchat',
  'nimi.overtone',
  'nimi.parentos',
  'nimi.shijing',
]);

// Home moves between an embedded window and a dialog. Keep its menus inside
// that same focus and dismissal boundary when the window moves.
function DemoAppMenu({ children }: { children: ReactNode }) {
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  return (
    <div className="contents" ref={setContainer}>
      <NimiOverlayContainer value={container}>
        <Popover>{children}</Popover>
      </NimiOverlayContainer>
    </div>
  );
}

function AppDetails({ app, apps, locale, tab, onTabChange, onBack, onLaunch }: {
  app: HeroDemoAppItem;
  apps: HeroDemo['apps'];
  locale: 'zh' | 'en';
  tab: DemoAppTab;
  onTabChange: (tab: DemoAppTab) => void;
  onBack: () => void;
  onLaunch: (id: string, screen?: PreviewScreen) => void;
}) {
  const zh = locale === 'zh';
  const group = useId();
  const gallerySelection = useState(0);
  const [aboutOpen, setAboutOpen] = useState(false);
  const tabs = [{ value: 'overview', label: apps.tabs[0] }];
  if (app.access.length) tabs.push({ value: 'access', label: apps.tabs[1] });
  if (app.capabilities.length) tabs.push({ value: 'ai-models', label: apps.tabs[2] });
  const panel = (value: DemoAppTab) => ({
    id: `${group}-panel-${value}`,
    role: tabs.length > 1 ? 'tabpanel' : undefined,
    'aria-labelledby': tabs.length > 1 ? `${group}-tab-${value}` : undefined,
    hidden: value !== tab,
  });
  return (
    <ScrollArea className="demo-app-details min-h-0 flex-1" contentClassName="demo-app-detail-content">
      <Button tone="ghost" size="sm" className="-ml-2 mb-3" onClick={onBack}>
        <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />{apps.backLabel}
      </Button>
      <header className="demo-app-detail-summary" data-tour-anchor="app">
        <AppArtworkIcon item={app} size="lg" />
        <h3>
          {app.name}
          {app.sensitiveAdult && (
            <span className="demo-badge-18 ml-2 align-middle" aria-label={zh ? '仅限 18 岁以上' : 'Adults 18+'}>
              18+
            </span>
          )}
        </h3>
        <p>{app.task}</p>
        <div className="demo-app-detail-actions">
          <Button tone="primary" data-tour-anchor="launch" aria-label={apps.launchLabel} onClick={() => onLaunch(app.id)}>
            <Play size={14} aria-hidden="true" />
            <span className="demo-launch-label">{apps.launchLabel}</span>
            <span className="demo-launch-short">{zh ? '预览' : 'Preview'}</span>
          </Button>
          <DemoAppMenu>
            <PopoverTrigger asChild>
              <IconButton icon={<Ellipsis size={17} />} tone="secondary" aria-label={apps.moreInfoLabel} />
            </PopoverTrigger>
            <PopoverContent align="end" data-demo-nested-dialog className="grid max-w-[80vw] gap-2 text-sm">
              <span className="break-all">{app.id}</span>
              <a className="underline" href="/demo/third-party-NOTICES.txt" target="_blank" rel="noreferrer">
                {zh ? '图片来源与许可' : 'Artwork and licenses'}
              </a>
            </PopoverContent>
          </DemoAppMenu>
        </div>
      </header>
      {tabs.length > 1 && (
        <NimiTabs className="mt-3 w-full" ariaLabel={app.name} value={tab}
          items={tabs.map(item => ({
            ...item, id: `${group}-tab-${item.value}`, ariaControls: `${group}-panel-${item.value}`,
          }))}
          onValueChange={value => onTabChange(value as DemoAppTab)} />
      )}
      <div {...panel('overview')} className="sf demo-app-intro">
        {tab === 'overview' && <DemoAppOverview item={app} locale={locale} launchLabel={apps.launchLabel}
          versionLabel={apps.versionLabel} onLaunch={onLaunch} selection={gallerySelection} />}
        <details onToggle={event => setAboutOpen(event.currentTarget.open)}>
          <summary><ChevronRight size={16} aria-hidden="true" />{apps.aboutTitle} {app.name}</summary>
          {aboutOpen && (
            <DemoErrorBoundary fallback={<p>{zh ? '暂时无法加载介绍。' : 'Unable to load the introduction.'}</p>}>
              <Suspense fallback={<p role="status">{zh ? '正在加载介绍…' : 'Loading introduction…'}</p>}>
                <AppAbout app={app} locale={locale} />
              </Suspense>
            </DemoErrorBoundary>
          )}
        </details>
      </div>
      {app.access.length > 0 && <div {...panel('access')} className="mt-4">
        {tab === 'access' && <DemoAppAccess app={app} locale={locale} />}
      </div>}
      {app.capabilities.length > 0 && <div {...panel('ai-models')} className="mt-4">
        {tab === 'ai-models' && (
          <>
            <h2>{zh ? '此应用使用的 AI 能力' : 'AI capabilities used by this app'}</h2>
            <p className="demo-muted my-3">{zh ? '运行应用时，可在 Nimi Home 选择模型。预览使用示例数据。' : 'Choose models in Nimi Home when you run the app. This preview uses sample data.'}</p>
            {app.capabilities.map(({ key, label, localOnly }) => (
              <div key={key} className="demo-setting-row">
                <strong>{label}{localOnly && (zh ? ' · 仅本机' : ' · Local only')}</strong>
                <code>{key}</code>
              </div>
            ))}
          </>
        )}
      </div>}
    </ScrollArea>
  );
}

type AppsProps = {
  apps: HeroDemo['apps'];
  preview: HeroDemo['appPreview'];
  onLaunch: (appId: string, screen?: PreviewScreen) => void;
};

export type AppSelection = { appId?: string; tab: DemoAppTab };

export function DemoAppsSurface({ initialAppId, initialTab = 'overview', ...props }: AppsProps & {
  initialAppId?: string;
  initialTab?: DemoAppTab;
}) {
  const [selection, setSelection] = useState<AppSelection>({ appId: initialAppId, tab: initialTab });
  return <DemoAppsWorkspace {...props} selection={selection} onSelect={setSelection} />;
}

export function DemoAppsWorkspace({ apps, preview, selection, onSelect, onLaunch }: AppsProps & {
  selection: AppSelection;
  onSelect: (selection: AppSelection) => void;
}) {
  const selected = apps.items.find(item => item.id === selection.appId);
  return (
    <div className="demo-apps-workspace flex h-full min-h-0 flex-col">
      {selected ? (
        <AppDetails key={selected.id} app={selected} apps={apps} locale={preview.locale}
          tab={selection.tab} onTabChange={tab => onSelect({ appId: selected.id, tab })}
          onLaunch={onLaunch} onBack={() => onSelect({ tab: 'overview' })} />
      ) : (
        <DemoDiscovery apps={apps} preview={preview} onLaunch={onLaunch} />
      )}
    </div>
  );
}

function DemoDiscovery({ apps, preview, onLaunch }: AppsProps) {
  const [query, setQuery] = useState('');
  const [genre, setGenre] = useState('');
  const [format, setFormat] = useState('');
  const [libraryScope, setLibraryScope] = useState<'all' | 'installed'>('all');
  const view = useDiscoveryView();
  const scroller = useRef<HTMLElement>(null);
  const deferIcon = useDiscoveryImages();
  const zh = preview.locale === 'zh';
  const index = zh ? 0 : 1;

  // Decision 3: default App Center shelves & browse grid surface ONLY the 34 published Storefront apps.
  const publishedItems = apps.items.filter(item => item.catalogStatus === 'published');
  const installedItems = publishedItems.filter(item => SAMPLE_INSTALLED_IDS.has(item.id));
  const conceptItems = conceptPreviewAppIds
    .map(id => apps.items.find(item => item.id === id))
    .filter((item): item is HeroDemoAppItem => Boolean(item));
  const scopeItems = libraryScope === 'installed' ? installedItems : publishedItems;

  const needle = query.toLowerCase().trim();
  const filtered = Boolean(needle || genre || format || libraryScope === 'installed');
  const clear = () => { setQuery(''); setFormat(''); setGenre(''); setLibraryScope('all'); };
  useLayoutEffect(() => {
    if (scroller.current) scroller.current.scrollTop = 0;
    view.offsets.current.clear();
  }, [view.mode, view.offsets, query, genre, format, libraryScope]);

  const byId = new Map(publishedItems.map(item => {
    const statusParts: ReactNode[] = [];
    if (item.sensitiveAdult) {
      statusParts.push(
        <span key="18+" className="demo-badge-18" aria-label={zh ? '仅限 18 岁以上' : 'Adults 18+'}>
          18+
        </span>,
      );
    }
    if (!item.formats.length) {
      statusParts.push(
        <span key="independent">{zh ? '独立项目演示' : 'Independent project'}</span>,
      );
    }
    const card: DiscoveryApp = {
      id: item.id,
      name: item.name,
      summary: discoveryTasks[item.id][index],
      ...discoveryMedia(item, preview.locale),
      defaultLocale: 'en',
      icon: <AppArtworkIcon item={item} size="xs" defer={deferIcon} />,
      status: statusParts.length ? <>{statusParts}</> : undefined,
      actionLabel: apps.launchLabel,
      onOpen: () => onLaunch(item.id, 'discovery'),
    };
    return [item.id, card] as const;
  }));

  const features = discoveryFeatures
    .filter(item => byId.has(item.id))
    .map(({ id, accent, description, action }) => ({
      app: { ...byId.get(id)!, accent, status: zh ? '界面演示' : 'UI sample' },
      description: description[index],
      actionLabel: action[index],
    }));

  const shelves = discoveryShelves
    .map(shelf => ({
      id: shelf.id,
      title: shelf.title[index],
      items: shelf.apps.map(id => byId.get(id)).filter((item): item is DiscoveryApp => Boolean(item)),
    }))
    .filter(shelf => shelf.items.length > 0);

  const shelf = shelves.find(item => item.id === view.shelfId);
  const results = !filtered && shelf ? shelf.items : scopeItems.filter(item => (
    (!shelf || shelf.items.some(app => app.id === item.id)) &&
    (!genre || item.genre === genre) && (!format || item.formats.some(f => f === format)) &&
    (!needle || item.searchText.includes(needle) || discoveryTasks[item.id][index].toLowerCase().includes(needle) ||
      features.some(({ app, description }) => app.id === item.id && description.toLowerCase().includes(needle)))
  )).map(item => byId.get(item.id)!);

  const genreCounts = new Map<string, number>();
  for (const item of publishedItems) {
    genreCounts.set(item.genre, (genreCounts.get(item.genre) ?? 0) + 1);
  }
  const availableGenres = Object.entries(previewGenres).filter(([value]) => (genreCounts.get(value) ?? 0) > 0);

  return (
    <div className="demo-workspace demo-apps-shell">
      <aside className="demo-module-sidebar demo-apps-sidebar" aria-label={zh ? '应用库导航' : 'App library'}>
        <h2>{apps.title}</h2>
        <div className="demo-apps-scope-tabs" role="group" aria-label={zh ? '应用范围' : 'Library scope'}>
          <button
            type="button"
            aria-pressed={libraryScope === 'all'}
            onClick={() => {
              setLibraryScope('all');
              setGenre('');
            }}
          >
            <Layers size={13} aria-hidden="true" />
            <span>{zh ? `示例库 (${publishedItems.length})` : `Catalog (${publishedItems.length})`}</span>
          </button>
          <button
            type="button"
            aria-pressed={libraryScope === 'installed'}
            onClick={() => {
              setLibraryScope('installed');
              setGenre('');
            }}
          >
            <PackageCheck size={13} aria-hidden="true" />
            <span>{zh ? `已安装 (${installedItems.length})` : `Installed (${installedItems.length})`}</span>
          </button>
        </div>
        <div className="demo-sidebar-scroll">
          <p className="demo-sidebar-label">{zh ? '已安装示例' : 'Installed samples'}</p>
          {installedItems.map(item => (
            <button
              key={item.id}
              type="button"
              className="demo-module-row demo-apps-installed-row"
              onClick={() => onLaunch(item.id, 'discovery')}
            >
              <AppArtworkIcon item={item} size="xs" />
              <span>
                <strong>{item.name}</strong>
              </span>
            </button>
          ))}
          <p className="demo-sidebar-label">{zh ? '按分类浏览' : 'Browse by category'}</p>
          <button
            type="button"
            className="demo-module-row"
            aria-pressed={genre === '' && libraryScope === 'all'}
            onClick={() => {
              setLibraryScope('all');
              setGenre('');
            }}
          >
            <span><strong>{zh ? '全部分类' : 'All categories'}</strong></span>
            <small className="ml-auto tabular-nums">{publishedItems.length}</small>
          </button>
          {availableGenres.map(([value, labels]) => (
            <button
              key={value}
              type="button"
              className="demo-module-row"
              aria-pressed={genre === value}
              onClick={() => {
                setLibraryScope('all');
                setGenre(value);
              }}
            >
              <span><strong>{labels[index]}</strong></span>
              <small className="ml-auto tabular-nums">{genreCounts.get(value)}</small>
            </button>
          ))}
        </div>
      </aside>
      <section className="demo-apps-overview min-w-0 flex-1" aria-label={apps.title} ref={scroller}>
        <div className="demo-discovery-page">
          <header className="demo-discovery-heading">
            <h2>{libraryScope === 'installed' ? (zh ? '已安装示例' : 'Installed samples') : (zh ? '探索应用' : 'Explore apps')}</h2>
            <span>{zh ? `${publishedItems.length} 款已上架应用样例 · 实际版本与平台请查官网应用目录` : `${publishedItems.length} published app samples · Check the public catalog for live editions`}</span>
          </header>
          <AppDiscovery
            language={preview.locale} apps={results} features={features} shelves={shelves} view={view}
            filtered={filtered} onClear={clear}
            resultTitle={
              libraryScope === 'installed'
                ? (zh ? '已安装示例' : 'Installed samples')
                : shelf?.title ?? (needle ? (zh ? '搜索结果' : 'Search results') : undefined)
            }
            genre={{
              value: genre, onChange: setGenre, options: [
                { value: '', label: zh ? '全部分类' : 'All categories' },
                ...availableGenres.map(([value, labels]) => ({ value, label: labels[index] })),
              ],
            }}
            platform={{
              value: format, onChange: setFormat, options: [
                { value: '', label: zh ? '全部示例' : 'All samples' },
                { value: 'pc', label: 'PC' },
                { value: 'web', label: 'Web' },
                { value: 'mobile', label: zh ? '移动界面示例' : 'Mobile sample' },
              ],
            }}
            search={(
              <SearchField value={query} onChange={event => setQuery(event.target.value)}
                onKeyDown={event => {
                  if (event.key === 'Enter' && !event.nativeEvent.isComposing) results[0]?.onOpen();
                }}
                onClear={() => setQuery('')} clearLabel={zh ? '清除搜索' : 'Clear search'}
                placeholder={zh ? '搜索应用' : 'Search apps'} aria-label={apps.searchPlaceholder}
                className="h-8 min-h-8 min-w-0 gap-1.5 rounded-lg px-2"
                trailing={<span role="status" aria-label={results.length + apps.countSuffix} className="demo-muted tabular-nums">{results.length}</span>} />
            )}
          />
          {conceptItems.length > 0 && (
            <section className="demo-concept-strip" aria-label={zh ? '概念样例' : 'Concept previews'}>
              <div className="demo-concept-strip-head">
                <div>
                  <h3>
                    <Sparkles size={14} aria-hidden="true" />
                    <span>{zh ? '概念样例' : 'Concept previews'}</span>
                  </h3>
                  <p className="demo-muted">
                    {zh
                      ? 'Nimi 伙伴生态的早期探索原型，暂未列入当前应用发行目录。'
                      : 'Early companion ecosystem prototypes not yet listed in the release catalog.'}
                  </p>
                </div>
              </div>
              <div className="demo-concept-strip-grid">
                {conceptItems.map(item => (
                  <button
                    key={item.id}
                    type="button"
                    className="demo-concept-card"
                    data-view-key={`catalog:${item.id}`}
                    data-app-id={item.id}
                    onClick={() => onLaunch(item.id, item.id === 'nimi.zhiyu' ? 'companion' : 'discovery')}
                  >
                    <AppArtworkIcon item={item} size="xs" />
                    <span className="min-w-0 flex-1 text-left">
                      <strong>{item.name}</strong>
                      <small>{discoveryTasks[item.id][index]}</small>
                    </span>
                    <span className="demo-concept-tag">{zh ? '概念样例' : 'Concept'}</span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </section>
    </div>
  );
}
