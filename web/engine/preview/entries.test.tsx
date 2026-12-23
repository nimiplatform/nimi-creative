import { act, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { NimiMotionProvider } from '@nimiplatform/kit/ui';
import { MemoryRouter } from 'react-router-dom';
import { createCoreHeroDemo } from '../apps/web/src/landing/content/core-hero-demo';
import { previewApps } from '../apps/web/src/landing/content/preview-apps';
import { DemoAppPreview } from '../apps/web/src/landing/components/demo-app-preview';
import { HeroDemoSessionProvider } from '../apps/web/src/landing/components/hero-demo-session';
import { PLATFORM_CAPABILITIES } from '../apps/web/src/pages/platform-capability-samples';
import { PlatformCapabilityPreview } from '../apps/web/src/pages/platform-capability-preview';
import { PlatformCapabilityRouteCounts } from '../apps/web/src/pages/platform-capability-routes';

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
}
