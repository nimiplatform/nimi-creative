import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Bookmark, ChevronLeft, ChevronRight, Grid2X2 } from 'lucide-react';
import { HomeStageContent } from '@nimiplatform/home-shell-ui';
import { NimiOverlayContainer, NimiText, SearchField } from '@nimiplatform/kit/ui';
import { exploreTopics } from '../content/explore-topics.js';
import type { demoText } from './demo-home-ui.js';

type Translate = ReturnType<typeof demoText>;

export function DemoExploreCatalog({ t, navigation, count, query, onSearch, topic, worldId, worldPicker, children }: {
  t: Translate;
  navigation: ReactNode;
  count: number;
  query: string;
  onSearch: (value: string) => void;
  topic: string;
  worldId?: string;
  worldPicker?: ReactNode;
  children: ReactNode;
}) {
  const [overlay, setOverlay] = useState<HTMLDivElement | null>(null);
  const [composition, setComposition] = useState<string | null>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const characters = Boolean(worldPicker);
  const label = characters ? t('搜索角色', 'Search characters') : t('搜索世界…', 'Search worlds…');
  const header = (
    <header className="world-atlas-header world-atlas-header-combined" data-nimi-density="regular">
      <div className="world-atlas-title">
        {navigation}
        <NimiText role="caption" className="world-atlas-count">
          {characters
            ? t(`${count} 位人物`, count === 1 ? '1 character' : `${count} characters`)
            : t(`${count} 个世界`, count === 1 ? '1 world' : `${count} worlds`)}
        </NimiText>
      </div>
      <div className="world-atlas-tools">
        {worldPicker && (
          <NimiOverlayContainer value={overlay}>
            <div className="demo-world-overlays absolute" ref={setOverlay} />
            {worldPicker}
          </NimiOverlayContainer>
        )}
        <SearchField
          className="world-atlas-search"
          aria-label={label}
          placeholder={label}
          maxLength={characters ? 100 : undefined}
          value={composition ?? query}
          onCompositionStart={event => setComposition(event.currentTarget.value)}
          onCompositionEnd={event => {
            setComposition(null);
            onSearch(event.currentTarget.value);
          }}
          onChange={event => {
            if (composition !== null) setComposition(event.target.value);
            else onSearch(event.target.value);
          }}
          onKeyDown={event => {
            if (event.key === 'Escape' && !event.nativeEvent.isComposing && composition === null && query) {
              event.preventDefault();
              onSearch('');
            }
          }}
          onClear={() => { setComposition(null); onSearch(''); }}
          clearLabel={t('清除搜索', 'Clear search')}
        />
      </div>
    </header>
  );
  useLayoutEffect(() => {
    if (scroll.current) scroll.current.scrollTop = 0;
  }, [query, topic, worldId]);
  return (
    <HomeStageContent
      className={`nimi-home-shell h-full ${characters ? 'character-discovery-surface' : 'world-atlas demo-world-atlas'}`}
      header={header}
      scrollRef={scroll}
    >
      <div data-nimi-density="regular" className={characters ? 'space-y-5' : undefined}>
        {children}
      </div>
    </HomeStageContent>
  );
}

const SCROLL_STEP = 260;
const EDGE_THRESHOLD = 4;

export function DemoTopicRail({ t, topic, onChange, worlds = false }: {
  t: Translate;
  topic: string;
  onChange: (value: string) => void;
  worlds?: boolean;
}) {
  const rail = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  const showArrows = edges.left || edges.right;
  useLayoutEffect(() => {
    const row = rail.current!;
    const viewport = track.current!;
    const pills = list.current!;
    const measure = () => {
      // Compare against the full row so the arrows can disappear on resize.
      const overflow = pills.offsetWidth > row.clientWidth + EDGE_THRESHOLD;
      const left = overflow && viewport.scrollLeft > EDGE_THRESHOLD;
      const right = overflow && viewport.scrollWidth - viewport.clientWidth - viewport.scrollLeft > EDGE_THRESHOLD;
      setEdges(prev => prev.left === left && prev.right === right ? prev : { left, right });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    observer.observe(pills);
    viewport.addEventListener('scroll', measure, { passive: true });
    return () => {
      observer.disconnect();
      viewport.removeEventListener('scroll', measure);
    };
  }, []);
  useLayoutEffect(() => {
    if (!showArrows) return;
    const viewport = track.current!;
    const active = viewport.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
    if (!active) return;
    const left = active.offsetLeft - viewport.scrollLeft;
    if (left < 40 || left + active.offsetWidth > viewport.clientWidth - 48) {
      viewport.scrollLeft = active.offsetLeft - (viewport.clientWidth - active.offsetWidth) / 2;
    }
  }, [topic, showArrows]);
  const scroll = (direction: -1 | 1) => {
    const viewport = track.current!;
    const step = Math.min(SCROLL_STEP, viewport.clientWidth * 0.8);
    viewport.scrollBy({ left: direction * step });
  };
  const options = [
    { id: '', icon: Grid2X2, label: worlds ? t('全部世界', 'All worlds') : t('全部专题', 'All topics') },
    ...(worlds ? [{ id: 'favorites', icon: Bookmark, label: t('我的收藏', 'Saved worlds') }] : []),
    ...exploreTopics.map(item => ({ ...item, label: t(item.zh, item.en) })),
  ];
  return (
    <div ref={rail} className={`world-topics-rail flex items-center gap-1.5${worlds ? ' world-atlas-filters-rail' : ''}`}>
      <div className="relative min-w-0 flex-1">
        <nav ref={track} className="world-topics-track relative overflow-x-auto" aria-label={t('专题', 'Topics')}>
          <div ref={list} className="flex w-max items-center gap-2 py-0.5 pr-4">
            {options.map(({ id, icon: Icon, label }) => (
              <button key={id} type="button" className="world-topics-rail-pill" aria-pressed={topic === id}
                onClick={() => onChange(id)}>
                <Icon size={14} aria-hidden />{label}
              </button>
            ))}
          </div>
        </nav>
        {edges.left && <div aria-hidden className="world-topics-fade-left pointer-events-none absolute inset-y-0 left-0 w-10" />}
        {edges.right && <div aria-hidden className="world-topics-fade-right pointer-events-none absolute inset-y-0 right-0 w-12" />}
      </div>
      {showArrows && (
        <div className="flex shrink-0 items-center gap-1">
          <button type="button" className="world-topics-rail-arrow" disabled={!edges.left}
            aria-label={t('向左浏览专题', 'Scroll topics left')} onClick={() => scroll(-1)}>
            <ChevronLeft size={14} />
          </button>
          <button type="button" className="world-topics-rail-arrow" disabled={!edges.right}
            aria-label={t('向右浏览专题', 'Scroll topics right')} onClick={() => scroll(1)}>
            <ChevronRight size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
