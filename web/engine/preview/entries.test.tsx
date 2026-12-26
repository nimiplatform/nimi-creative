import { act, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { NimiMotionProvider } from '@nimiplatform/kit/ui';
import { MemoryRouter } from 'react-router-dom';
import { createCoreHeroDemo } from '../apps/web/src/landing/content/core-hero-demo';
import { conceptPreviewAppIds, discoveryShelves } from '../apps/web/src/landing/content/demo-discovery';
import {
  CONCEPT_APP_IDS,
  PUBLISHED_APP_IDS,
  previewApps,
  SENSITIVE_ADULT_APP_IDS,
} from '../apps/web/src/landing/content/preview-apps';
import { inscapeMessagesZh } from '../apps/web/src/landing/content/app-preview-copy/inscape.zh';
import { DemoAppPreview } from '../apps/web/src/landing/components/demo-app-preview';
import { DemoAppsSurface } from '../apps/web/src/landing/components/demo-apps';
import { DemoSessionChat } from '../apps/web/src/landing/components/demo-chat';
import { DemoConnectSurface } from '../apps/web/src/landing/components/demo-connect';
import { DemoIntegrationsSurface } from '../apps/web/src/landing/components/demo-connections';
import { DemoHomeSurface } from '../apps/web/src/landing/components/demo-home';
import { DemoRail, DemoSurfaceSwitcher } from '../apps/web/src/landing/components/demo-rail';
import { DemoRuntimeSurface } from '../apps/web/src/landing/components/demo-runtime';
import { HeroDemoView } from '../apps/web/src/landing/components/hero-demo';
import { HeroDemoSessionProvider } from '../apps/web/src/landing/components/hero-demo-session';
import { PLATFORM_CAPABILITIES } from '../apps/web/src/pages/platform-capability-samples';
import { PlatformCapabilityPreview } from '../apps/web/src/pages/platform-capability-preview';
import { PlatformCapabilityRouteCounts } from '../apps/web/src/pages/platform-capability-routes';
import Sound from './media/sound';
import Lab from './lab';


beforeAll(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('IntersectionObserver', class { observe() {} unobserve() {} disconnect() {} });
});
afterAll(() => vi.unstubAllGlobals());

async function inspect(view: ReactNode, check: (root: HTMLElement) => void) {
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  try {
    act(() => root.render(<MemoryRouter><NimiMotionProvider>{view}</NimiMotionProvider></MemoryRouter>));
    await act(async () => { await vi.dynamicImportSettled(); });
    check(host);
  } finally {
    act(() => root.unmount());
    host.remove();
  }
}

for (const locale of ['zh', 'en'] as const) {
  const demo = createCoreHeroDemo(locale);
  for (const { id } of previewApps) {
    it(locale + ' · ' + id, async () => {
      await inspect(<HeroDemoSessionProvider demo={demo}>
        <DemoAppPreview opened={{ appId: id, screen: 'home' }} inline guiding={false}
          apps={demo.apps} preview={demo.appPreview} onClose={() => {}} />
      </HeroDemoSessionProvider>, host => {
        const surface = host.querySelector('[data-demo-app-id]');
        expect(surface?.getAttribute('data-demo-app-id')).toBe(id);
        expect(surface?.querySelector('[aria-busy="true"].tour-load-state')).toBeNull();
        expect(surface?.textContent?.trim().length).toBeGreaterThan(0);
        expect(host.textContent).not.toContain(demo.apps.previewUnavailableTitle);
      });
    });
  }
  for (const id of Object.values(PLATFORM_CAPABILITIES).flat()) {
    it(locale + ' · ' + id, async () => {
      await inspect(<PlatformCapabilityPreview capability={id} locale={locale}
        routeCounts={<PlatformCapabilityRouteCounts capability={id} locale={locale} />} />,
      host => expect(host.querySelector('[data-sample]')?.getAttribute('data-sample')).toBe(id));
    });
  }
  for (const id of ['text.rerank', 'document.layout', 'document.ocr', 'vision.hand_landmarks', 'audio.sound_effect.generate', 'video.transform', 'video.portrait.animate']) {
    it(locale + ' · lab ' + id, async () => {
      await inspect(<Lab sample={id} locale={locale} />, host => {
        expect(host.querySelector('[data-sample]')?.getAttribute('data-sample')).toBe(id);
        expect(host.querySelectorAll('button').length).toBeGreaterThan(1);
      });
    });
  }
}

it('DemoRuntimeSurface filters declaring apps by capability, ranks Tier S/A first, and includes external executors', async () => {
  const demo = createCoreHeroDemo('zh');
  await inspect(
    <HeroDemoSessionProvider demo={demo}>
      <DemoRuntimeSurface demo={demo} initialCapability="music.generate" onNavigate={() => {}} />
    </HeroDemoSessionProvider>,
    host => {
      const buttons = Array.from(host.querySelectorAll('.demo-actions button'), el => el.textContent?.trim());
      expect(buttons[0]).toBe('Nimi Overtone');
      expect(buttons).not.toContain('织羽');
      expect(buttons).not.toContain('NimiUtopia 洞天');
      expect(host.textContent).toContain('AI 能力');
      expect(host.textContent).toContain('外部执行器（Ollama / ComfyUI）');
    },
  );
  await inspect(
    <HeroDemoSessionProvider demo={demo}>
      <DemoRuntimeSurface demo={demo} initialCapability="text.generate" onNavigate={() => {}} />
    </HeroDemoSessionProvider>,
    host => {
      const buttons = Array.from(host.querySelectorAll('.demo-actions button'), el => el.textContent?.trim());
      expect(buttons.slice(0, 6)).toEqual([
        'Open Notebook',
        'NoteGen',
        'Meetily 会议笔记',
        'Next AI Draw.io',
        'Presenton',
        'NextChat',
      ]);
    },
  );
  await inspect(
    <HeroDemoSessionProvider demo={demo}>
      <DemoRuntimeSurface demo={demo} initialCapability="image.upscale" onNavigate={() => {}} />
    </HeroDemoSessionProvider>,
    host => {
      expect(host.querySelector('.demo-actions')).toBeNull();
      expect(host.textContent).toContain('当前示例应用列表中暂未收录声明此能力的应用');
    },
  );
  await inspect(
    <HeroDemoSessionProvider demo={demo}>
      <DemoRuntimeSurface demo={demo} initialCapability="text.decide" onNavigate={() => {}} />
    </HeroDemoSessionProvider>,
    host => {
      const badges = host.querySelectorAll('.demo-actions .demo-badge-18');
      expect(badges).toHaveLength(1);
      expect(badges[0]?.closest('button')?.textContent).toContain('SillyTavern');
    },
  );
});

it('quarantines 21 unpublished apps out of default shelves, keeps 34 published apps + concept strip, and cleans Inscape 18+ copy', async () => {
  expect(PUBLISHED_APP_IDS.size).toBe(34);
  expect(CONCEPT_APP_IDS.size).toBe(2);
  expect(discoveryShelves.map(s => s.id)).toEqual(['work', 'creative', 'lifestyle', 'stories']);
  for (const appId of discoveryShelves.flatMap(s => s.apps)) {
    expect(PUBLISHED_APP_IDS.has(appId), `shelf app must be published: ${appId}`).toBe(true);
  }
  expect(conceptPreviewAppIds).toEqual(['nimi.zhiyu', 'nimi.utopia']);
  expect(inscapeMessagesZh['inscape.workspace.sampleSpace18']).toBe('示例空间');
  expect(inscapeMessagesZh['inscape.preview.notice']).not.toMatch(/18\+/);

  for (const locale of ['zh', 'en'] as const) {
    const demo = createCoreHeroDemo(locale);
    expect(demo.apps.items.slice(0, 6).map(a => a.id)).toEqual([
      'io.github.nimiplatform.open-notebook',
      'io.github.nimiplatform.note-gen',
      'io.github.nimiplatform.meetily',
      'io.github.nimiplatform.next-ai-draw-io',
      'io.github.nimiplatform.presenton',
      'io.github.nimiplatform.nextchat',
    ]);
    const sensitive = demo.apps.items.filter(a => a.sensitiveAdult).map(a => a.id).sort();
    expect(sensitive).toEqual([...SENSITIVE_ADULT_APP_IDS].sort());
    const inscape = demo.apps.items.find(a => a.id === 'nimi.inscape')!;
    expect(inscape.sensitiveAdult).toBe(false);
    expect(inscape.task).not.toMatch(/18/);
    if (locale === 'zh') {
      expect(demo.apps.previewBadge).not.toContain('试玩');
      expect(demo.apps.countSuffix).toBe(' 款应用');
      expect(demo.apps.tabs).toContain('访问权限');
      expect(demo.home.runtimeOK).toBe('本机服务正常');
      expect(demo.home.messagesSeed[0]?.source).toBe('Open Notebook');
    } else {
      expect(demo.home.friends).toBe('Friends');
      expect(demo.chat.inputPlaceholder).toBe('Ask Nimi anything…');
      expect(demo.home.runtimeOK).toBe('Local service ready');
    }
  }

  const demoZh = createCoreHeroDemo('zh');
  await inspect(
    <HeroDemoSessionProvider demo={demoZh}>
      <DemoAppsSurface apps={demoZh.apps} preview={demoZh.appPreview} onLaunch={() => {}} />
    </HeroDemoSessionProvider>,
    host => {
      const catalogCards = Array.from(host.querySelectorAll('.sf-discovery-results .sf-discovery-app'));
      expect(catalogCards).toHaveLength(34);
      const badgedIds = catalogCards
        .filter(card => card.querySelector('.demo-badge-18'))
        .map(card => card.getAttribute('data-app-id'))
        .sort();
      expect(badgedIds).toEqual([...SENSITIVE_ADULT_APP_IDS].sort());
      // Unpublished stubs are quarantined from default catalog grid.
      expect(host.querySelector('.sf-discovery-results [data-app-id="langcore-live2d-studio"]')).toBeNull();
      expect(host.querySelector('.sf-discovery-results [data-app-id="nimi.lab"]')).toBeNull();
      // Concept previews remain directly accessible via data-view-key strip.
      expect(host.querySelector('.demo-concept-strip [data-view-key="catalog:nimi.zhiyu"]')).toBeTruthy();
      expect(host.querySelector('.demo-concept-strip [data-view-key="catalog:nimi.utopia"]')).toBeTruthy();
      // Steam-like sidebar is rendered.
      expect(host.querySelector('.demo-apps-sidebar')).toBeTruthy();
    },
  );
});

it('matches desktop rail order, 6-pill mobile nav + More popover, neutral 0-context copy, ContactsSidebar chat, Connect/Integrations surfaces, and inline Escape', async () => {
  const demoZh = createCoreHeroDemo('zh');
  const demoEn = createCoreHeroDemo('en');
  expect(demoZh.home.greeting).toBe('下午好，欢迎来到 Nimi Home');
  expect(demoEn.home.greeting).toBe('Welcome to Nimi Home');
  expect(demoZh.home.prompt).toBe('想问点什么，或打开一款本机应用？');
  expect(demoEn.home.prompt).toBe('Ask anything, or open a local app…');
  expect(demoZh.chat.greeting).not.toContain('Halliday');
  expect(demoEn.chat.greeting).not.toContain('Halliday');
  expect(demoZh.chat.userName).toBe('本机用户');
  expect(demoEn.chat.userName).toBe('Local account');
  expect(demoZh.chat.self.name).toBe('本机用户');
  expect(demoEn.chat.self.name).toBe('Local account');

  const selectedCalls: Array<[string, string | undefined]> = [];
  await inspect(
    <>
      <DemoRail demo={demoZh} surface="home" unreadMessages={2} onSelect={(s, t) => selectedCalls.push([s, t])} />
      <DemoSurfaceSwitcher demo={demoZh} surface="home" onSelect={(s, t) => selectedCalls.push([s, t])} />
    </>,
    host => {
      const sections = Array.from(host.querySelectorAll('.demo-primary-rail [data-section]')).map(el =>
        el.getAttribute('data-section'),
      );
      expect(sections).toEqual([
        'home', 'explore', 'apps', 'runtime', 'cloud', 'connect', 'integrations', 'chat', 'downloads', 'messages',
      ]);
      const appsBtn = host.querySelector<HTMLButtonElement>('button[data-section="apps"]')!;
      expect(appsBtn.getAttribute('aria-label')).toBe('应用');
      expect(appsBtn.textContent?.trim()).toBe('应用');

      // Account menu uses neutral local-account copy without Halliday.
      const avatarBtn = host.querySelector<HTMLButtonElement>('.demo-account-avatar')!;
      act(() => avatarBtn.click());
      expect(host.querySelector('.demo-account-menu strong')?.textContent).toBe('本机用户');
      expect(host.querySelector('.demo-account-menu')?.textContent).not.toContain('Halliday');

      // Mobile nav renders 6 primary pills + compact More popover for 5 secondary surfaces.
      const primarySurfaces = Array.from(
        host.querySelectorAll('.demo-mobile-nav-pills [data-mobile-nav-surface]'),
      ).map(el => el.getAttribute('data-mobile-nav-surface'));
      expect(primarySurfaces).toEqual(['home', 'apps', 'runtime', 'cloud', 'explore', 'chat']);
      const mobileAppsPill = host.querySelector<HTMLButtonElement>('[data-mobile-nav-surface="apps"]')!;
      expect(mobileAppsPill).toBeTruthy();
      expect(mobileAppsPill.textContent?.trim()).toBe('应用');
      expect(host.querySelector('select.demo-mobile-nav')).toBeNull();
      expect(host.querySelector('[data-mobile-nav-more-menu]')).toBeNull();

      const moreTrigger = host.querySelector<HTMLButtonElement>('[data-mobile-nav-more="true"]')!;
      expect(moreTrigger.textContent?.trim()).toBe('更多');
      act(() => moreTrigger.click());
      const secondarySurfaces = Array.from(
        host.querySelectorAll('[data-mobile-nav-more-menu] [data-mobile-nav-surface]'),
      ).map(el => el.getAttribute('data-mobile-nav-surface'));
      expect(secondarySurfaces).toEqual(['connect', 'integrations', 'downloads', 'messages', 'settings']);
      const settingsMenuItem = host.querySelector<HTMLButtonElement>(
        '[data-mobile-nav-more-menu] [data-mobile-nav-surface="settings"]',
      )!;
      act(() => settingsMenuItem.click());
      expect(selectedCalls[0]).toEqual(['settings', undefined]);
      expect(host.querySelector('[data-mobile-nav-more-menu]')).toBeNull();

      const exploreBtn = host.querySelector<HTMLButtonElement>('button[data-section="explore"]')!;
      act(() => exploreBtn.click());
      expect(selectedCalls[1]).toEqual(['explore', undefined]);
    },
  );

  // Secondary active surface highlights the compact More trigger and Escape closes the popover.
  await inspect(
    <DemoSurfaceSwitcher demo={demoEn} surface="settings" onSelect={() => {}} />,
    host => {
      const moreTrigger = host.querySelector<HTMLButtonElement>('[data-mobile-nav-more="true"]')!;
      expect(moreTrigger.textContent?.trim()).toBe('More');
      expect(moreTrigger.classList.contains('is-secondary-active')).toBe(true);
      act(() => moreTrigger.click());
      expect(host.querySelector('[data-mobile-nav-more-menu]')).toBeTruthy();
      act(() => {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      });
      expect(host.querySelector('[data-mobile-nav-more-menu]')).toBeNull();
    },
  );

  let chipReply = '';
  await inspect(
    <HeroDemoSessionProvider demo={demoZh}>
      <DemoHomeSurface
        demo={demoZh}
        messages={demoZh.home.messagesSeed}
        onNavigate={() => {}}
        onRead={() => {}}
        onHide={() => {}}
        onOpenApp={() => {}}
        onOpenChat={(_id, _text, reply) => { chipReply = reply ?? ''; }}
      />
    </HeroDemoSessionProvider>,
    host => {
      expect(host.querySelector('h1')?.textContent).toBe('下午好，欢迎来到 Nimi Home');
      expect(host.querySelector<HTMLTextAreaElement>('.demo-home-composer textarea')?.placeholder).toBe(
        '想问点什么，或打开一款本机应用？',
      );
      expect(host.textContent).not.toContain('Halliday');
      const chips = host.querySelectorAll<HTMLButtonElement>('.demo-prompt-chip');
      expect(Array.from(chips, el => el.textContent).join(' ')).not.toContain('禾罐');
      act(() => chips[1]!.click());
      expect(chipReply).toContain('「云服务」');
      expect(chipReply).toContain('「AI 能力」');
    },
  );

  await inspect(
    <HeroDemoSessionProvider demo={demoZh} initialSurface="chat" initialTarget={demoZh.chat.agents[0]!.id}>
      <DemoSessionChat targetId={demoZh.chat.agents[0]!.id} />
    </HeroDemoSessionProvider>,
    host => {
      expect(host.querySelector('.demo-contacts-sidebar')).toBeTruthy();
      expect(host.querySelector('.demo-chat-relationship-rail')).toBeNull();
      const textarea = host.querySelector<HTMLTextAreaElement>('textarea')!;
      act(() => {
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(textarea, '怎么配置云端模型？');
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
      });
      const sendBtn = host.querySelector<HTMLButtonElement>(`button[aria-label="${demoZh.chat.sendLabel}"]`)!;
      act(() => sendBtn.click());
      expect(host.textContent).toContain('怎么配置云端模型？');
      expect(host.textContent).toContain('这是浏览器里的 Nimi Home 界面演示');
    },
  );

  await inspect(
    <HeroDemoSessionProvider demo={demoZh}>
      <DemoConnectSurface demo={demoZh} />
    </HeroDemoSessionProvider>,
    host => {
      expect(host.textContent).toContain('连接与接入');
      expect(host.textContent).toContain('Primary PC');
      expect(host.textContent).toContain('远程直连');
      expect(host.textContent).not.toContain('Halliday');
    },
  );

  await inspect(
    <HeroDemoSessionProvider demo={demoZh}>
      <DemoIntegrationsSurface demo={demoZh} />
    </HeroDemoSessionProvider>,
    host => {
      expect(host.textContent).toContain('集成');
      expect(host.textContent).toContain('全部使用许可');
      expect(host.textContent).toContain('全部使用记录');
    },
  );

  // Verify inline Escape closes DemoAppPreview and Zhiyu opens straight into an active companion thread.
  let closed = false;
  await inspect(
    <HeroDemoSessionProvider demo={demoZh}>
      <DemoAppPreview
        opened={{ appId: 'nimi.zhiyu', screen: 'companion' }}
        inline
        guiding={false}
        apps={demoZh.apps}
        preview={demoZh.appPreview}
        onClose={() => { closed = true; }}
      />
    </HeroDemoSessionProvider>,
    host => {
      expect(host.querySelector('.demo-preview-details')).toBeTruthy();
      expect(host.querySelector('[data-zhiyu-local-agent-candidate-active="true"]')).toBeTruthy();
      act(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      });
      expect(closed).toBe(true);
    },
  );

  // Verify unified stage shell applies on non-home surfaces and keeps rail mounted under inline preview.
  await inspect(
    <HeroDemoSessionProvider
      demo={demoZh}
      initialSurface="apps"
      initialPreview={{ appId: 'io.github.nimiplatform.note-gen', screen: 'home' }}
    >
      <HeroDemoView expanded inlinePreview />
    </HeroDemoSessionProvider>,
    host => {
      expect(host.querySelector('.demo-home-frame')?.getAttribute('data-demo-stage')).toBe('apps');
      expect(host.querySelector('.demo-primary-rail')).toBeTruthy();
      expect(host.querySelector('.demo-inline-app-overlay [data-demo-app-id="io.github.nimiplatform.note-gen"]')).toBeTruthy();
    },
  );
});

it('isolates vocals, toggles stems and switches back to the original mix', async () => {
  await inspect(<Sound locale="en" sample="audio.separate" />, host => {
    const actions = host.querySelectorAll<HTMLButtonElement>('.nm-tabs button');
    const stems = () => Array.from(host.querySelectorAll('.nm-mixer [aria-pressed=true] b'), n => n.textContent);
    expect(stems()).toHaveLength(4);
    act(() => actions[2]!.click());
    expect(stems()).toEqual(['Voice']);
    act(() => host.querySelectorAll<HTMLButtonElement>('.nm-mixer button')[2]!.click());
    expect(stems()).toEqual(['Voice','Bass']);
    act(() => actions[0]!.click());
    expect(stems()).toEqual([]);
    expect(actions[0]!.getAttribute('aria-pressed')).toBe('true');
    const tracks = host.querySelectorAll<HTMLButtonElement>('.nm-mixer button');
    act(() => tracks[0]!.click());
    expect(stems()).toEqual(['Voice']);
    expect(actions[0]!.getAttribute('aria-pressed')).toBe('false');
    act(() => actions[0]!.click());
    act(() => tracks[3]!.click());
    expect(stems()).toEqual(['Drums']);
  });
});
