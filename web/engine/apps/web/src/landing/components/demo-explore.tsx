import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Globe,
  UsersRound,
} from 'lucide-react';
import { AnimatePresence, Button, EmptyState, SearchField, motion, useNimiReducedMotion } from '@nimiplatform/kit/ui';
import type { HeroDemo } from '../content/landing-content.js';
import { getExploreWorlds, getExploreCharacters, getWorldCatalog, type ExploreCharacter, type ExploreWorld } from '../content/explore-demo-data.js';
import { exploreTopics } from '../content/explore-topics.js';
import { DemoExploreCatalog, DemoTopicRail } from './demo-explore-catalog.js';
import { DemoExploreDiscovery, emptyDiscoveryFilters } from './demo-explore-discovery.js';
import type { DemoNavigate } from './demo-home.js';
import { demoText } from './demo-home-ui.js';
import { DemoCharacterHeading } from './demo-character-heading.js';
import { DemoExplorePartners } from './demo-explore-partners.js';

export function filterExploreWorlds(worlds: readonly ExploreWorld[], query: string, topic: string, favorites: readonly string[]) {
  const text = query.trim().toLocaleLowerCase();
  return worlds.filter(
    (world) =>
      (!text || `${world.name} ${world.description ?? ''} ${world.summary}`.toLocaleLowerCase().includes(text)) &&
      (!topic || (topic === 'favorites' ? favorites.includes(world.id) : world.topics.includes(topic))),
  );
}

function WorldMeta({ world, t, hero = false }: {
  world: ExploreWorld;
  t: ReturnType<typeof demoText>;
  hero?: boolean;
}) {
  const count = world.people.length;
  return (
    <div className={hero ? 'world-atlas-hero-meta' : 'world-card-meta'}>
      {world.topics.slice(0, 2).map(id => {
        const item = exploreTopics.find(topic => topic.id === id);
        return item && <span key={id} className="world-card-topic-pill">{t(item.zh, item.en)}</span>;
      })}
      {count > 0 && (
        <span className="world-card-stat">
          <UsersRound size={hero ? 13 : 12} aria-hidden />
          {t(`${count} 位角色`, count === 1 ? '1 character' : `${count} characters`)}
        </span>
      )}
    </div>
  );
}

// @nimi-authority: rule.nimi.desktop.product-surfaces.r002
// @nimi-authority: rule.nimi.desktop.product-surfaces.r003
export function DemoExploreSurface({
  demo,
  target,
  onBackToDiscovery,
  onNavigate,
  onAddPartner,
  onChat,
}: {
  demo: HeroDemo;
  target?: string;
  onBackToDiscovery?: () => void;
  onNavigate: DemoNavigate;
  onAddPartner: (character: ExploreCharacter) => void;
  onChat: (character: ExploreCharacter) => void;
}) {
  const t = demoText(demo);
  const reducedMotion = useNimiReducedMotion();
  const exploreWorlds: readonly ExploreWorld[] = getWorldCatalog(demo.appPreview.locale);
  const allWorlds = getExploreWorlds(demo.appPreview.locale);
  const exploreCharacters = getExploreCharacters(demo.appPreview.locale);
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState(emptyDiscoveryFilters);
  const [topic, setTopic] = useState('');
  const [selected, setSelected] = useState(0);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [reading, setReading] = useState(false);
  const [peopleQuery, setPeopleQuery] = useState('');
  const featured = exploreWorlds.filter((world) => world.featured);
  const spotlight = featured[selected]!;
  const world = target?.startsWith('world:')
    ? allWorlds.find((world) => world.id === target.slice(6))
    : undefined;
  useEffect(() => {
    setReading(false);
    setPeopleQuery('');
  }, [world?.id]);
  const character = target?.startsWith('character:')
    ? exploreCharacters.find((character) => character.id === target.slice(10))
    : undefined;
  const partners = target === 'partners' || target?.startsWith('partner:');
  const discovering = target === 'characters';
  const browse = !query.trim() && !topic;
  const results = filterExploreWorlds(topic === 'favorites' ? allWorlds : exploreWorlds, query, topic, favorites)
    .filter((world) => !browse || !world.featured);
  const openWorld = (id: string) => {
    onNavigate('explore', `world:${id}`);
  };
  const openCharacter = (id: string) => onNavigate('explore', `character:${id}`);
  const owned = exploreCharacters.filter(
    (character) => demo.chat.agents.some((agent) => agent.id === character.id),
  );
  const focusTab = useRef(false);
  const tabs = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!focusTab.current) return;
    tabs.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus();
    focusTab.current = false;
  }, [discovering]);
  const nav = (
    <nav className="demo-explore-tabs" aria-label={t('探索分区', 'Explore sections')}>
      <div role="tablist" aria-label={t('探索分区', 'Explore sections')} className="contents"
        ref={tabs}
        onKeyDown={event => {
          if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
          event.preventDefault();
          const next = event.key === 'End' || (event.key !== 'Home' && !discovering);
          if (next === discovering) return;
          focusTab.current = true;
          onNavigate('explore', next ? 'characters' : undefined);
        }}>
        <button type="button" role="tab" tabIndex={discovering ? -1 : 0} aria-selected={!discovering} onClick={() => onNavigate('explore')}>
          <Globe size={16} />
          {t('世界', 'Worlds')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={discovering}
          tabIndex={discovering ? 0 : -1}
          onClick={() => onNavigate('explore', 'characters')}
        >
          <UsersRound size={16} />
          {t('发现伙伴', 'Discover companions')}
        </button>
      </div>
    </nav>
  );
  const back = (action: () => void) => (
    <Button tone="ghost" size="sm" onClick={action}>
      <ArrowLeft size={15} />
      {demo.home.back}
    </Button>
  );

  const subViewKey = character
    ? `character:${character.id}`
    : world
      ? `world:${world.id}`
      : partners
        ? 'partners'
        : discovering
          ? 'characters'
          : 'worlds';

  const fadeTransition = { duration: 0.12, ease: [0.2, 0, 0, 1] as const };

  let subView: React.ReactNode;
  if (character) {
    subView = (
      <div className="demo-explore-detail-scroll">
        {back(onBackToDiscovery ?? (() => openWorld(character.worldId)))}
        <div className="demo-explore-character-detail" data-tour-anchor="character">
          <img className="demo-explore-portrait" src={character.image} alt={character.name} />
          <section>
            <button
              type="button"
              className="demo-explore-world-link"
              onClick={() => openWorld(character.worldId)}
            >
              {t('所在世界', 'World')} · {character.worldName}
              <ArrowRight size={15} />
            </button>
            <DemoCharacterHeading key={character.id} demo={demo} person={character} />
            <p className="demo-muted">{character.meta}</p>
            <Button
              tone="primary"
              onClick={() => {
                onAddPartner(character);
                onNavigate('explore', `partner:${character.id}`);
              }}
            >
              {owned.some((item) => item.id === character.id)
                ? t('查看伙伴', 'View companion')
                : t('添加为伙伴', 'Add as companion')}
            </Button>
            <h2>{t(`关于${character.name}`, `About ${character.name}`)}</h2>
            <p className="demo-explore-original-copy">{character.bio}</p>
          </section>
        </div>
      </div>
    );
  } else if (world) {
    const paragraphs = world.story.split('\n\n');
    subView = (
      <div key={world.id} className="demo-explore-detail-scroll">
        {back(() => onNavigate('explore'))}
        <section className="demo-explore-world-overview">
          <div>
            <p className="demo-explore-overline">
              {world.topics
                .map((id) => {
                  const item = exploreTopics.find((item) => item.id === id)!;
                  return t(item.zh, item.en);
                })
                .join(' · ')}
            </p>
            <h1>{world.name}</h1>
            <p className="demo-explore-original-copy">{world.summary}</p>
          </div>
          <div className="demo-explore-detail-art" data-tour-anchor="world">
            <img src={world.image} alt={world.name} />
            <button
              type="button"
              className="demo-explore-bookmark"
              aria-label={t('收藏世界', 'Save world')}
              aria-pressed={favorites.includes(world.id)}
              onClick={() =>
                setFavorites((previous) =>
                  previous.includes(world.id)
                    ? previous.filter((id) => id !== world.id)
                    : [...previous, world.id],
                )
              }
            >
              <Bookmark size={19} fill={favorites.includes(world.id) ? 'currentColor' : 'none'} />
            </button>
          </div>
        </section>
        <section className="demo-explore-world-story">
          {world.illustration && (
            <img src={world.illustration} alt={t(`${world.name}的插画`, `${world.name} illustration`)} />
          )}
          <div>
            <p className="demo-explore-overline">{t('世界设定', 'World setting')}</p>
            <div className={`demo-explore-original-copy ${paragraphs.length > 1 && !reading ? 'demo-explore-excerpt' : ''}`}>
              {paragraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
            {paragraphs.length > 1 && (
              <button type="button" className="demo-explore-world-link" onClick={() => setReading(!reading)}>
                {reading ? t('收起', 'Show less') : t('阅读设定节选', 'Read setting excerpt')}
                <ArrowRight size={16} />
              </button>
            )}
          </div>
        </section>
        <section>
          <header className="demo-explore-people-heading">
            <h2>
              {t('这个世界的人物', 'People of this world')}{' '}
              <small>
                {t(`精选 ${world.people.length} 位人物`, `${world.people.length} selected characters`)}
              </small>
            </h2>
            <SearchField
              aria-label={t('搜索人物', 'Search people')}
              placeholder={t('搜索人物…', 'Search people…')}
              value={peopleQuery}
              onChange={(event) => setPeopleQuery(event.target.value)}
            />
          </header>
          <div className="demo-explore-people-grid">
            {world.people
              .filter((person) => `${person.name} ${person.bio}`.toLocaleLowerCase().includes(peopleQuery.trim().toLocaleLowerCase()))
              .map((person) => (
                <button key={person.id} type="button" onClick={() => openCharacter(person.id)}>
                  <img src={person.image} alt={person.name} />
                  <div>
                    <h3>
                      {person.name}
                      <ArrowRight size={17} />
                    </h3>
                    <small>{person.meta}</small>
                    <p>{person.bio}</p>
                  </div>
                </button>
              ))}
          </div>
        </section>
      </div>
    );
  } else if (partners) {
    subView = (
      <div className="demo-explore-root">
        <DemoExplorePartners
          demo={demo}
          characters={owned}
          selectedId={target?.startsWith('partner:') ? target.slice(8) : undefined}
          onSelect={(id) => onNavigate('explore', `partner:${id}`)}
          onBack={() => onNavigate('explore', 'partners')}
          onChat={onChat}
          onWorld={openWorld}
        />
      </div>
    );
  } else if (discovering) {
    subView = (
      <DemoExploreDiscovery demo={demo} navigation={nav} filters={filters}
        onFiltersChange={setFilters} onOpen={openCharacter} />
    );
  } else {
    const activeTopic = exploreTopics.find(item => item.id === topic);
    const saved = topic === 'favorites';
    const title = saved ? t('我的收藏', 'Saved worlds')
      : query.trim() ? t('搜索结果', 'Search results')
      : activeTopic ? t(activeTopic.zh, activeTopic.en)
      : t('探索更多世界', 'Explore more worlds');
    const emptyFavorites = saved && !query.trim();
    const openSpotlight = () => openWorld(spotlight.id);
    const openLabel = t(`查看${spotlight.name}`, `View ${spotlight.name}`);
    subView = (
      <DemoExploreCatalog t={t} navigation={nav} count={browse ? exploreWorlds.length : results.length}
        query={query} onSearch={setQuery} topic={topic}>
        {browse && (
          <section className="world-atlas-hero" aria-label={t('世界一瞥', 'World spotlight')}
            aria-roledescription={t('轮播', 'Carousel')}>
            <div className="world-atlas-hero-art">
              <AnimatePresence initial={false}>
                <motion.button key={spotlight.id} type="button" className="world-atlas-hero-open"
                  aria-label={openLabel} onClick={openSpotlight}
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  transition={{ duration: reducedMotion ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}>
                  <span className="world-atlas-image">
                    <img src={spotlight.image} alt={spotlight.name} />
                  </span>
                </motion.button>
              </AnimatePresence>
              <div className="world-atlas-hero-progress">
                <span>{String(selected + 1).padStart(2, '0')} / {String(featured.length).padStart(2, '0')}</span>
                <div className="world-atlas-hero-dots">
                  {featured.map((item, index) => (
                    <button key={item.id} type="button" aria-label={t(`展示${item.name}`, `Show ${item.name}`)}
                      aria-current={selected === index ? 'true' : undefined} onClick={() => setSelected(index)}>
                      <span />
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="world-atlas-hero-copy" aria-live="polite">
              <AnimatePresence initial={false} mode="wait">
                <motion.button key={spotlight.id} type="button" className="world-atlas-hero-copy-open"
                  aria-label={openLabel} onClick={openSpotlight}
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  transition={{ duration: reducedMotion ? 0 : 0.2, ease: [0.2, 0, 0, 1] }}>
                  <WorldMeta world={spotlight} t={t} hero />
                  <h2>{spotlight.name}</h2>
                  <p className="world-atlas-description">{spotlight.description ?? spotlight.summary}</p>
                </motion.button>
              </AnimatePresence>
              <div className="world-atlas-hero-actions">
                <button type="button" className="world-atlas-hero-cta" onClick={openSpotlight}>
                  {t('探索世界', 'Explore world')}
                </button>
                <div className="world-atlas-arrows">
                  <button type="button" aria-label={t('上一个世界', 'Previous world')}
                    onClick={() => setSelected((selected + featured.length - 1) % featured.length)}>
                    <ChevronLeft size={20} />
                  </button>
                  <button type="button" aria-label={t('下一个世界', 'Next world')}
                    onClick={() => setSelected((selected + 1) % featured.length)}>
                    <ChevronRight size={20} />
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}
        <DemoTopicRail t={t} topic={topic} onChange={setTopic} worlds />
        <section className={`world-atlas-section${browse ? ' world-discovery-section' : ''}`} data-tour-anchor="world-gallery">
          <div className="world-atlas-section-heading">
            <div>
              <h2>{title}</h2>
              {saved && <p>{t('仅在本次演示中保留', 'Saved for this demo session only')}</p>}
            </div>
          </div>
          {results.length ? (
            <div className={browse ? 'world-discovery-grid' : 'world-atlas-grid'}>
              {results.map(item => (
                <article key={item.id} className={browse ? 'world-discovery-card' : 'world-album-card'}>
                  <button type="button" className={browse ? 'world-discovery-link' : 'world-album-link'}
                    aria-label={t(`探索${item.name}`, `Explore ${item.name}`)} onClick={() => openWorld(item.id)}>
                    <span className="world-atlas-image">
                      <img src={item.image} alt="" loading="lazy" />
                    </span>
                    <div className={browse ? 'world-discovery-caption' : 'world-album-caption'}>
                      <div className="world-discovery-copy">
                        <WorldMeta world={item} t={t} />
                        {browse ? <h3>{item.name}</h3> : <h2>{item.name}</h2>}
                        <p className={browse ? 'world-discovery-summary' : undefined}>{item.description ?? item.summary}</p>
                      </div>
                      {browse && <span className="world-discovery-arrow" aria-hidden><ArrowRight size={18} /></span>}
                    </div>
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState title={emptyFavorites ? t('还没有收藏的世界', 'No saved worlds yet') : t('未找到世界', 'No worlds found')}
              description={emptyFavorites ? t('在世界详情页点击“收藏世界”，喜欢的世界就会留在这里。',
                'Save a world on its detail page to find it here.') : undefined} />
          )}
        </section>
      </DemoExploreCatalog>
    );
  }

  // With motion off, replace the view immediately so no outgoing controls linger.
  if (reducedMotion) return <div key={subViewKey} className="h-full min-h-0">{subView}</div>;
  return (
    <div className="relative h-full min-h-0">
      <AnimatePresence initial={false}>
        <motion.div
          key={subViewKey}
          className="h-full min-h-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: fadeTransition }}
          exit={{
            opacity: 0,
            position: 'absolute',
            inset: 0,
            zIndex: 0,
            pointerEvents: 'none',
            transition: fadeTransition,
          }}
        >
          {subView}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
