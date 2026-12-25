import { reduceContentCheckDemo, type ContentCheckDemo } from '../content/content-check-demo.js';
import { resolveDemoChatTarget } from '../content/demo-chat-model.js';
import { DemoHumanAvatar, DemoHumanProfileDetails } from './demo-human-profile.js';
import { DemoChatAvatarCard } from './demo-chat-avatar-card.js';
import { exploreCharacters } from '../content/explore-demo-data.js';
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  Compass,
  ContactRound,
  Headphones,
  Lightbulb,
  Mic,
  Plus,
  Settings2,
  UserRound,
  X,
} from 'lucide-react';
import { AnimatePresence, Button, SearchField, motion, useNimiReducedMotion } from '@nimiplatform/kit/ui';
import { CanonicalComposer } from '@nimiplatform/kit/features/chat/components/canonical-composer';
import { CanonicalTranscriptView } from '@nimiplatform/kit/features/chat/components/canonical-transcript-view';
import { AgentIntroduction, getMessageInteractionCopy } from '@nimiplatform/kit/features/chat/ui';
import type {
  ChatComposerAdapter,
  ConversationCanonicalMessage,
} from '@nimiplatform/kit/features/chat/types';
import type { AgentCenterSectionId } from '@nimiplatform/kit/features/agent-center';
import type { HeroDemo, HeroDemoAgent, LandingContent } from '../content/landing-content.js';
import type { DemoChatSubmission } from '../content/home-chat-content.js';
import { useHeroDemoSession } from './hero-demo-context.js';
import { DemoChatContacts, demoHumanConversationRows } from './demo-chat-contacts.js';
import { DemoPartnerAvatar, demoText } from './demo-home-ui.js';
import type { DemoNavigate } from './demo-home.js';

type Panel = 'history' | 'settings' | 'identity' | 'agent-center' | null;

const DemoChatAgentCenter = lazy(async () => ({
  default: (await import('./demo-chat-agent-center.js')).DemoChatAgentCenter,
}));

export function demoChatFallbackReply(locale: 'zh' | 'en') {
  return locale === 'zh'
    ? '这是浏览器里的 Nimi Home 界面演示，不连接你的电脑或真实模型。下载安装 Nimi Home 后，你的提问会直接交给自己选定的本地或云端模型回答；现在可以先点左侧「应用」、「AI 能力」或「云服务」逛逛桌面端界面。'
    : 'This is an interactive UI tour in your browser—no real models are connected. In the desktop Nimi Home app, your message goes straight to your chosen local or cloud model. Explore Apps, AI Capabilities, or Cloud Services on the left to see how it fits together.';
}

export function DemoSessionChat({ targetId, logExample }: {
  targetId: string | null;
  logExample?: LandingContent['riskControl'];
}) {
  const { demo, composerDrafts, setComposerDrafts, baseMessages, localMessages,
    navigate, switchChatSide, createThread, submitTo } = useHeroDemoSession();
  const fallbackTarget = demo.chat.agents[0]?.id ?? demo.chat.defaultTargetId;
  const effectiveTarget = targetId ?? (logExample ? demo.chat.defaultTargetId : fallbackTarget);
  return <DemoChatSurface
    demo={demo}
    selectedTargetId={effectiveTarget}
    logExample={logExample}
    draft={composerDrafts[effectiveTarget] ?? ''}
    onDraftChange={text => setComposerDrafts(previous => ({ ...previous, [effectiveTarget]: text }))}
    baseMessages={baseMessages}
    localMessages={localMessages}
    onSelectTarget={id => navigate('chat', id ?? undefined)}
    onSwitchSide={switchChatSide}
    onNavigate={navigate}
    onCreateThread={createThread}
    onSubmit={submission => {
      submitTo(effectiveTarget, submission, logExample ? undefined : demoChatFallbackReply(demo.appPreview.locale));
      if (!targetId) navigate('chat', effectiveTarget);
    }}
  />;
}

function Tool({
  label,
  children,
  active,
  onClick,
}: {
  label: string;
  children: ReactNode;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="demo-chat-tool"
      title={label}
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

// @nimi-authority: rule.nimi.desktop.shell-ui.chat-sides
export function DemoChatSurface({
  demo,
  selectedTargetId,
  draft,
  logExample,
  onDraftChange,
  baseMessages,
  localMessages,
  onSelectTarget,
  onSwitchSide,
  onSubmit,
  onCreateThread,
  onNavigate,
}: {
  demo: HeroDemo;
  selectedTargetId: string | null;
  draft: string;
  logExample?: LandingContent['riskControl'];
  onDraftChange: (text: string) => void;
  baseMessages: Record<string, ConversationCanonicalMessage[]>;
  localMessages: Readonly<Record<string, readonly ConversationCanonicalMessage[]>>;
  onSelectTarget: (id: string | null) => void;
  onSwitchSide: (id: string | null) => void;
  onSubmit: (submission: DemoChatSubmission) => void;
  onCreateThread: () => void;
  onNavigate: DemoNavigate;
}) {
  const { chat } = demo;
  const t = demoText(demo);
  const reducedMotion = useNimiReducedMotion();
  const { target, mode, targetId } = resolveDemoChatTarget(chat, selectedTargetId);
  const [sidebarTab, setSidebarTab] = useState<'companion' | 'human'>(mode === 'human' ? 'human' : 'companion');
  const [sidebarQuery, setSidebarQuery] = useState('');
  const [mobileListOpen, setMobileListOpen] = useState(false);
  const [readIds, setReadIds] = useState<ReadonlySet<string>>(() => new Set([targetId]));
  const [panel, setPanel] = useState<Panel>(null);
  const [profilePerson, setProfilePerson] = useState<HeroDemoAgent | null>(null);
  const profileTarget = profilePerson ?? target;
  const [section, setSection] = useState<AgentCenterSectionId>('overview');
  const [contexts, setContexts] = useState<Record<string, Pick<DemoChatSubmission, 'image' | 'quote'>>>({});
  const quote = contexts[targetId]?.quote;
  const image = contexts[targetId]?.image;
  const setQuote = (value: DemoChatSubmission['quote']) =>
    setContexts((previous) => ({ ...previous, [targetId]: { ...previous[targetId], quote: value } }));
  const setImage = (value: string | undefined) =>
    setContexts((previous) => ({ ...previous, [targetId]: { ...previous[targetId], image: value } }));
  const [notice, setNotice] = useState('');
  const [contentCheck, setContentCheck] = useState<ContentCheckDemo>(() => ({
    draft: logExample ? `${logExample.draft}\n${logExample.marker}` : '', phase: 'draft',
  }));
  const [thinking, setThinking] = useState<Record<string, boolean>>({});
  const requestedCenter = useRef<string | null>(null);
  const [lastTarget, setLastTarget] = useState(targetId);
  if (lastTarget !== targetId) {
    setLastTarget(targetId);
    setSidebarTab(mode === 'human' ? 'human' : 'companion');
    setReadIds((previous) => {
      if (previous.has(targetId)) return previous;
      const next = new Set(previous);
      next.add(targetId);
      return next;
    });
    setPanel((previous) =>
      requestedCenter.current === targetId
        ? 'agent-center'
        : previous === 'history' && mode === 'ai'
          ? previous
          : null,
    );
    requestedCenter.current = null;
    setNotice('');
  }
  const root = useRef<HTMLDivElement>(null);
  const messages = [...(baseMessages[targetId] ?? []), ...(localMessages[targetId] ?? [])];
  const copy = useMemo(() => ({ ...getMessageInteractionCopy(chat.dateLocale), ...chat.copy }), [chat]);
  const adapter = useMemo<ChatComposerAdapter<string>>(
    () => ({
      submit: ({ text }) => {
        if (logExample) {
          const next = reduceContentCheckDemo(contentCheck, { type: 'submit', marker: logExample.marker });
          setContentCheck(next);
          if (next.phase !== 'submitted') return;
        }
        onSubmit({ text, image, quote });
        setImage(undefined);
        setQuote(undefined);
      },
    }),
    [onSubmit, image, quote, logExample, contentCheck],
  );
  const formatDateLabel = useMemo(() => {
    const dateFormatter = new Intl.DateTimeFormat(chat.dateLocale, { month: 'long', day: 'numeric' });
    return ({ date, diffDays }: { date: Date; diffDays: number }) =>
      diffDays === 0
        ? chat.dateLabels.today
        : diffDays === 1
          ? chat.dateLabels.yesterday
          : dateFormatter.format(date);
  }, [chat]);
  const timeFormatter = useMemo(
    () => new Intl.DateTimeFormat(chat.dateLocale, { hour: '2-digit', minute: '2-digit', hour12: false }),
    [chat.dateLocale],
  );
  const human = mode === 'human';
  const center = mode === 'ai' && messages.length === 0;
  const simulatedDeviceNotice = () =>
    setNotice(
      t(
        '此处展示操作入口。语音、Avatar 和实际模型调用需在 Nimi Home 中使用。',
        'This previews the controls. Use Nimi Home for voice, Avatar, and live model calls.',
      ),
    );
  const openCenter = (next: AgentCenterSectionId) => {
    setSection(next);
    setPanel('agent-center');
  };
  const avatar = (person: HeroDemoAgent, size = '') =>
    person.id.startsWith('human:') ? (
      <DemoHumanAvatar person={person} className={size} />
    ) : (
      <DemoPartnerAvatar
        index={Math.max(0, chat.agents.indexOf(person))}
        name={person.name}
        src={person.avatarUrl}
      />
    );
  const peerCard = (
    person: HeroDemoAgent,
    placement: 'rail' | 'composer' | 'message',
    children: React.ReactElement,
  ) => {
    const character = exploreCharacters.find((item) => item.id === person.id);
    const isHuman = person.id.startsWith('human:');
    return (
      <DemoChatAvatarCard
        person={person}
        locale={demo.appPreview.locale}
        placement={placement}
        onSelect={() => onSelectTarget(person.id)}
        onProfile={() =>
          isHuman
            ? (setProfilePerson(person), setPanel('identity'))
            : onNavigate('explore', `partner:${person.id}`)
        }
        onMemory={
          isHuman
            ? undefined
            : () => {
                requestedCenter.current = targetId === person.id ? null : person.id;
                onSelectTarget(person.id);
                openCenter('cognition');
              }
        }
        onWorld={character ? () => onNavigate('explore', `world:${character.worldId}`) : undefined}
      >
        {children}
      </DemoChatAvatarCard>
    );
  };
  const identity =
    target && mode !== 'ai'
      ? peerCard(
          target,
          'composer',
          <button
            type="button"
            className="demo-chat-composer-identity"
            aria-label={t(
              `查看${target.name}的${human ? '资料' : '伙伴资料'}`,
              `View ${target.name}'s profile`,
            )}
          >
            {avatar(target)}
            {human && <span>{target.name}</span>}
          </button>,
        )
      : null;
  const introduction =
    target && mode === 'agent' ? (
      <AgentIntroduction
        displayName={target.name}
        avatarUrl={target.avatarUrl}
        locale={chat.dateLocale}
        questionsEnabled
        onPrefill={(text) => onDraftChange(draft.trim() && draft !== text ? `${draft}\n${text}` : text)}
        imageMaxSize="clamp(160px, 30cqh, 320px)"
        introduction={target.introduction ?? {
          worldName: target.worldName ?? null,
          era: null,
          role: target.role ?? null,
          greeting: target.greeting ?? target.bio ?? null,
          referenceImageUrl: target.referenceImageUrl ?? target.avatarUrl ?? null,
          voiceSampleUrl: target.voiceUrl ?? null,
          voicePreviewUrl: target.voiceUrl ?? null,
          voiceSampleContentHash: null,
          voiceSampleMimeType: target.voiceUrl ? 'audio/mpeg' : null,
          voiceSampleDurationSeconds: target.voiceDuration ?? null,
          questionTopics: target.role
            ? [
                { kind: 'role', text: target.role },
                ...(target.name === '唐龙' ? [{ kind: 'topic' as const, text: '尚书' }] : []),
              ]
            : [],
        }}
      />
    ) : undefined;
  useEffect(() => {
    if (logExample && contentCheck.phase === 'editing') root.current?.querySelector<HTMLTextAreaElement>('textarea')?.focus({ preventScroll: true });
  }, [logExample, contentCheck.phase]);

  const queryNeedle = sidebarQuery.trim().toLowerCase();
  const companionRows = chat.agents
    .map((person, index) => {
      const threadMsgs = [...(baseMessages[person.id] ?? []), ...(localMessages[person.id] ?? [])];
      const latest = threadMsgs.at(-1);
      const previewText = latest?.text || person.greeting || person.bio || '';
      const unread = index === 1 && !readIds.has(person.id) ? 1 : 0;
      return { person, latest, previewText, unread };
    })
    .filter(
      ({ person, previewText }) =>
        !queryNeedle || `${person.name} ${person.worldName ?? ''} ${previewText}`.toLowerCase().includes(queryNeedle),
    );
  const humanRows = demoHumanConversationRows(chat.people, baseMessages, localMessages)
    .map(({ person, latest }, index) => ({
      person,
      latest,
      previewText: latest?.text || person.bio || person.handle || '',
      unread: index === 0 && !readIds.has(person.id) ? 1 : 0,
    }))
    .filter(
      ({ person, previewText }) =>
        !queryNeedle || `${person.name} ${person.handle ?? ''} ${previewText}`.toLowerCase().includes(queryNeedle),
    );
  const activeSidebarRows = sidebarTab === 'human' ? humanRows : companionRows;

  const composerInput = (
    <CanonicalComposer
      adapter={adapter}
      text={logExample ? contentCheck.draft : draft}
      onTextChange={logExample ? text => setContentCheck(previous => reduceContentCheckDemo(previous, { type: 'change', text })) : onDraftChange}
      disabled={Boolean(logExample && contentCheck.phase === 'blocked')}
      layout="stacked"
      copy={copy}
      placeholder={
        logExample || !human
          ? chat.inputPlaceholder
          : t('仅在本次示例中显示（好友对话）', 'Preview only · sample friend chat')
      }
      sendLabel={chat.sendLabel}
      widthClassName={center ? 'w-full max-w-[560px]' : 'w-full max-w-[720px]'}
      className={center ? 'px-0 pb-0' : undefined}
      leadingSlot={identity}
      toolbarSlot={
        mode === 'agent' ? (
          <>
            <Tool label={t('录制语音消息', 'Record a voice message')} onClick={simulatedDeviceNotice}>
              <Mic size={16} />
            </Tool>
            <Tool
              label={t('设置伙伴形象', 'Set companion appearance')}
              onClick={() => openCenter('appearance')}
            >
              <UserRound size={16} />
            </Tool>
            <span className="demo-chat-tool-divider" />
            <Tool label={t('开始实时语音', 'Start realtime voice')} onClick={simulatedDeviceNotice}>
              <Headphones size={16} />
            </Tool>
            <Tool
              label={t('思考', 'Thinking')}
              active={Boolean(thinking[targetId])}
              onClick={() => setThinking((previous) => ({ ...previous, [targetId]: !previous[targetId] }))}
            >
              <Lightbulb size={16} />
            </Tool>
          </>
        ) : undefined
      }
      trailingSlot={
        mode === 'agent' ? (
          <Tool
            label={t('伙伴中心', 'Agent Center')}
            active={panel === 'agent-center'}
            onClick={() => (panel === 'agent-center' ? setPanel(null) : openCenter('overview'))}
          >
            <Settings2 size={16} />
          </Tool>
        ) : undefined
      }
      attachments={image ? [image] : []}
      onAttachmentsChange={(images) => setImage(images[0])}
      attachmentsSlot={() => null}
      attachmentAdapter={
        mode !== 'ai' ? { openPicker: async () => ['/demo/explore/thinink-plains-cover.webp'] } : undefined
      }
      attachLabel={human ? t('添加图片或视频', 'Add image or video') : t('添加图片', 'Attach image')}
      quoteSlot={
        quote || image ? (
          <div className="demo-chat-composer-context">
            {quote && (
              <blockquote>
                <strong>{quote.name}</strong>
                <p>{quote.text}</p>
                <button
                  type="button"
                  aria-label={t('取消引用', 'Remove quote')}
                  onClick={() => setQuote(undefined)}
                >
                  <X size={14} />
                </button>
              </blockquote>
            )}
            {image && (
              <div className="demo-chat-attachment">
                <img src={image} alt={t('图片', 'Image')} />
                <button
                  type="button"
                  aria-label={t('移除图片', 'Remove image')}
                  onClick={() => setImage(undefined)}
                >
                  <X size={14} />
                </button>
              </div>
            )}
          </div>
        ) : undefined
      }
    />
  );

  const composer = logExample ? <div className="demo-content-check" data-content-check-phase={contentCheck.phase}>
    <p className="demo-content-check-note">{logExample.sampleNote}</p>
    {composerInput}
    {contentCheck.phase === 'blocked' && <div className="demo-content-check-result" role="status">
      <p>{logExample.notice}</p>
      <Button size="sm" tone="primary" onClick={() => setContentCheck(previous => reduceContentCheckDemo(previous, { type: 'edit' }))}>{logExample.editLabel}</Button>
    </div>}
    {contentCheck.phase === 'editing' && <div className="demo-content-check-edit">
      <p>{logExample.editingNote}</p>
      {contentCheck.draft.includes(logExample.marker) && <Button size="sm" tone="secondary"
        onClick={() => setContentCheck(previous => reduceContentCheckDemo(previous, { type: 'remove-example', marker: logExample.marker }))}>{logExample.removeLabel}</Button>}
    </div>}
    {contentCheck.phase === 'submitted' && <p role="status" className="demo-content-check-note">{logExample.submittedNote}</p>}
  </div> : composerInput;

  const drawerTransition = { duration: reducedMotion ? 0 : 0.18, ease: [0.2, 0, 0, 1] as const };
  const noticeTransition = { duration: reducedMotion ? 0 : 0.15, ease: [0.2, 0, 0, 1] as const };

  return (
    <div
      ref={root}
      className={`demo-chat-root ${mobileListOpen ? 'is-mobile-list-open' : ''}`}
      data-demo-chat-mode={mode}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && (panel || notice)) {
          event.preventDefault();
          event.stopPropagation();
          setPanel(null);
          setNotice('');
        }
      }}
    >
      <aside className="demo-module-sidebar demo-contacts-sidebar" aria-label={t('聊天与联系人列表', 'Contacts and conversations')}>
        <h2>{demo.nav.chat}</h2>
        <div className="demo-contacts-segmented" role="tablist" aria-label={t('对话分类', 'Conversation category')}>
          <button
            type="button"
            role="tab"
            aria-selected={sidebarTab === 'companion'}
            onClick={() => {
              setSidebarTab('companion');
              if (mode === 'human') {
                onSwitchSide(chat.agents[0]?.id ?? null);
              }
            }}
          >
            {demo.home.partners}
            <small>{chat.agents.length}</small>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={sidebarTab === 'human'}
            onClick={() => {
              setSidebarTab('human');
              if (mode !== 'human') {
                onSwitchSide(chat.people[0]?.id ?? 'human:conversations');
              }
            }}
          >
            {demo.home.friends}
            <small>{chat.people.length}</small>
          </button>
        </div>
        <div className="px-3 pb-2">
          <SearchField
            value={sidebarQuery}
            onChange={(event) => setSidebarQuery(event.target.value)}
            onClear={() => setSidebarQuery('')}
            aria-label={t('搜索会话', 'Search conversations')}
            placeholder={sidebarTab === 'human' ? t('搜索好友或聊天…', 'Search friends…') : t('搜索伙伴或聊天…', 'Search companions…')}
          />
        </div>
        <div className="demo-sidebar-scroll demo-contacts-list">
          {activeSidebarRows.map(({ person, latest, previewText, unread }) => {
            const active = targetId === person.id;
            return (
              <button
                key={person.id}
                type="button"
                className="demo-contact-thread-row"
                aria-pressed={active}
                onClick={() => {
                  onSelectTarget(person.id);
                  setMobileListOpen(false);
                }}
              >
                {avatar(person)}
                <span className="demo-contact-thread-copy">
                  <span className="demo-contact-thread-top">
                    <strong>{person.name}</strong>
                    {latest && (
                      <time dateTime={latest.createdAt}>
                        {timeFormatter.format(new Date(latest.createdAt))}
                      </time>
                    )}
                  </span>
                  <span className="demo-contact-thread-bottom">
                    <small>{previewText}</small>
                    {unread > 0 && <em className="demo-contact-unread">{unread}</em>}
                  </span>
                </span>
              </button>
            );
          })}
          {!activeSidebarRows.length && (
            <p className="demo-empty">{t('没有匹配的会话', 'No matching conversations')}</p>
          )}
        </div>
        <div className="demo-sidebar-footer">
          {sidebarTab === 'human' ? (
            <button
              type="button"
              className="demo-module-row"
              aria-pressed={human && !target}
              onClick={() => {
                onSelectTarget('human:contacts');
                setMobileListOpen(false);
              }}
            >
              <ContactRound size={15} />
              <span><strong>{t('好友申请与联系人', 'Friend requests & contacts')}</strong></span>
            </button>
          ) : (
            <button
              type="button"
              className="demo-module-row"
              onClick={() => onNavigate('explore', 'characters')}
            >
              <Compass size={15} />
              <span><strong>{t('探索更多伙伴', 'Explore companions')}</strong></span>
            </button>
          )}
        </div>
      </aside>

      <div
        role="region"
        aria-label={mode === 'ai' ? 'Nimi' : (profileTarget?.name ?? chat.greeting)}
        className={`demo-chat-main ${panel ? 'has-panel' : ''}`}
      >
        <header className="demo-chat-pane-header">
          <button
            type="button"
            className="demo-chat-mobile-list-btn"
            aria-label={t('打开会话列表', 'Open conversations list')}
            onClick={() => setMobileListOpen(true)}
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span>{t('会话', 'Chats')}</span>
          </button>
          {target ? (
            <div className="demo-chat-pane-peer">
              {avatar(target, 'message-size')}
              <div className="min-w-0">
                <strong>{target.name}</strong>
                {(target.worldName || target.handle) && (
                  <small>{target.worldName ?? target.handle}</small>
                )}
              </div>
            </div>
          ) : (
            <strong>{human ? t('联系人', 'Contacts') : 'Nimi'}</strong>
          )}
          <div className="ml-auto flex items-center gap-1">
            {target && mode === 'agent' && (
              <Tool
                label={t('伙伴中心', 'Agent Center')}
                active={panel === 'agent-center'}
                onClick={() => (panel === 'agent-center' ? setPanel(null) : openCenter('overview'))}
              >
                <Settings2 size={16} />
              </Tool>
            )}
            {target && mode === 'human' && (
              <Tool
                label={t('查看好友资料', 'View friend profile')}
                active={panel === 'identity'}
                onClick={() => {
                  setProfilePerson(target);
                  setPanel((current) => (current === 'identity' ? null : 'identity'));
                }}
              >
                <UserRound size={16} />
              </Tool>
            )}
          </div>
        </header>

        {human && !target ? (
          <DemoChatContacts
            key={targetId}
            demo={demo}
            baseMessages={baseMessages}
            localMessages={localMessages}
            initialTab={targetId === 'human:conversations' ? 'conversations' : 'friends'}
            onSelect={onSelectTarget}
          />
        ) : (
          <>
            <CanonicalTranscriptView
              key={targetId}
              messages={messages}
              activeConversationId={targetId}
              copy={copy}
              agentName={mode === 'ai' ? 'Nimi' : profileTarget?.name}
              agentAvatarUrl={target?.avatarUrl}
              emptyEyebrow=""
              emptyTitle={center ? chat.greeting : ''}
              emptyDescription=""
              emptyStateContent={center ? composer : introduction}
              formatDateLabel={formatDateLabel}
              widthClassName="w-full max-w-[720px]"
              widthPositionClassName="mx-auto"
              contentPaddingBottomClassName={center || (introduction && !messages.length) ? 'pb-6' : 'pb-[190px]'}
              renderMessageAvatar={
                human
                  ? (message, context) => (
                      <button
                        type="button"
                        aria-label={message.senderName ?? ''}
                        onClick={() => {
                          setProfilePerson(context.isCurrentUser ? chat.self : (target ?? null));
                          setPanel('identity');
                        }}
                      >
                        <DemoHumanAvatar
                          person={context.isCurrentUser ? chat.self : target!}
                          className="message-size"
                        />
                      </button>
                    )
                  : undefined
              }
              renderMessageContent={(message) => {
                const attachment = message.metadata?.demoImage as string | undefined;
                const quoted = message.metadata?.demoQuote as DemoChatSubmission['quote'];
                return attachment || quoted ? (
                  <div>
                    {quoted && (
                      <blockquote className="demo-chat-message-quote">
                        <strong>{quoted.name}</strong>
                        <p>{quoted.text}</p>
                      </blockquote>
                    )}
                    {attachment && (
                      <img
                        className="demo-chat-message-image"
                        src={attachment}
                        alt={t('图片', 'Image')}
                      />
                    )}
                    {message.text && <p className="whitespace-pre-wrap">{message.text}</p>}
                  </div>
                ) : undefined;
              }}
              messageActions={{
                scopeKey: targetId,
                onQuote: (message, selection) => {
                  setQuote({
                    id: message.id,
                    name: message.senderName ?? target?.name ?? 'Nimi',
                    text: selection?.text || message.text,
                  });
                  root.current?.querySelector<HTMLTextAreaElement>('textarea')?.focus();
                },
                onReturnToComposer: () =>
                  root.current?.querySelector<HTMLTextAreaElement>('textarea')?.focus(),
              }}
            />
            {!center && <div className="demo-chat-composer-dock">{composer}</div>}
          </>
        )}
        <AnimatePresence>
          {notice && (
            <motion.div
              key="chat-notice"
              className="demo-chat-notice"
              role="status"
              initial={{ opacity: 0, y: reducedMotion ? 0 : 6 }}
              animate={{ opacity: 1, y: 0, transition: noticeTransition }}
              exit={{ opacity: 0, y: reducedMotion ? 0 : 6, transition: noticeTransition }}
            >
              {notice}
              <button type="button" aria-label={t('关闭提示', 'Dismiss notice')} onClick={() => { setNotice(''); }}>
                <X size={14} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {panel === 'agent-center' && mode === 'agent' && target ? (
          <motion.div
            key="chat-agent-center"
            className="demo-chat-drawer-shell"
            initial={{ opacity: 0, x: reducedMotion ? 0 : 18 }}
            animate={{ opacity: 1, x: 0, transition: drawerTransition }}
            exit={{ opacity: 0, x: reducedMotion ? 0 : 18, pointerEvents: 'none', transition: drawerTransition }}
          >
            <Suspense fallback={
              <aside className="demo-chat-agent-center" aria-busy="true">
                <div className="demo-chat-sheet">
                  <header>
                    <h2>{t('伙伴中心', 'Agent Center')}</h2>
                    <Tool label={t('关闭面板', 'Close panel')} onClick={() => setPanel(null)}>
                      <X size={17} />
                    </Tool>
                  </header>
                </div>
              </aside>
            }>
              <DemoChatAgentCenter
                key={targetId}
                demo={demo}
                agent={target}
                section={section}
                onSection={setSection}
                onClose={() => setPanel(null)}
                onRuntime={() => onNavigate('runtime')}
                onNotice={() => {
                  setPanel(null);
                  simulatedDeviceNotice();
                }}
              />
            </Suspense>
          </motion.div>
        ) : panel ? (
          <motion.aside
            key={`chat-sheet-${panel}`}
            className="demo-chat-sheet"
            data-demo-chat-panel={panel}
            initial={{ opacity: 0, x: reducedMotion ? 0 : 18 }}
            animate={{ opacity: 1, x: 0, transition: drawerTransition }}
            exit={{ opacity: 0, x: reducedMotion ? 0 : 18, pointerEvents: 'none', transition: drawerTransition }}
          >
            <header>
              <div>
                <h2>
                  {panel === 'history'
                    ? 'Nimi'
                    : panel === 'settings'
                      ? t('AI 模型', 'AI model')
                      : profileTarget?.name}
                </h2>
                <small>
                  {panel === 'history'
                    ? t(
                        `${chat.assistantThreads.length} 个对话`,
                        `${chat.assistantThreads.length} conversations`,
                      )
                    : panel === 'identity'
                      ? (profileTarget?.worldName ?? profileTarget?.handle)
                      : t('用于 Nimi Chat 的配置', 'Configuration for Nimi Chat')}
                </small>
              </div>
              <Tool label={t('关闭面板', 'Close panel')} onClick={() => setPanel(null)}>
                <X size={17} />
              </Tool>
            </header>
            <div className="demo-chat-sheet-body">
              {panel === 'history' ? (
                chat.assistantThreads.map((thread) => (
                  <button
                    key={thread.id}
                    type="button"
                    className="demo-chat-history-row"
                    aria-pressed={targetId === thread.id}
                    onClick={() => {
                      onSelectTarget(thread.id);
                      setPanel('history');
                    }}
                  >
                    <strong>{thread.name}</strong>
                    <small>{t('今天', 'Today')}</small>
                  </button>
                ))
              ) : panel === 'identity' && profileTarget ? (
                <div className="demo-chat-profile">
                  {avatar(profileTarget)}
                  <h2>{profileTarget.name}</h2>
                  <p>{profileTarget.bio}</p>
                  <DemoHumanProfileDetails person={profileTarget} locale={demo.appPreview.locale} />
                  {mode === 'agent' ? (
                    <Button tone="primary" size="sm" onClick={() => openCenter('overview')}>
                      {t('伙伴中心', 'Agent Center')}
                    </Button>
                  ) : (
                    <span className="demo-success">
                      {profileTarget.id === chat.self.id
                        ? t('当前账号', 'Current account')
                        : t('好友', 'Friend')}
                    </span>
                  )}
                </div>
              ) : (
                <>
                  <div className="demo-management-card">
                    <h3>{t('文本生成', 'Text generation')}</h3>
                    <div className="demo-setting-row">
                      <span>{t('当前模型', 'Current model')}</span>
                      <strong>Gemma 4</strong>
                    </div>
                    <p className="demo-muted">
                      {t('使用本机已准备的配置。', 'Uses the prepared local configuration.')}
                    </p>
                    <Button tone="secondary" size="sm" className="mt-4" onClick={() => onNavigate('runtime')}>
                      {t('查看本机配置', 'View local configuration')}
                    </Button>
                  </div>
                  <Button tone="ghost" size="sm" className="mt-4" onClick={() => onNavigate('cloud')}>
                    {t('配置云服务', 'Configure cloud services')}
                  </Button>
                </>
              )}
            </div>
            {panel === 'history' && (
              <footer>
                <Button tone="primary" fullWidth onClick={onCreateThread}>
                  <Plus size={15} />
                  {t('新对话', 'New conversation')}
                </Button>
              </footer>
            )}
          </motion.aside>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
