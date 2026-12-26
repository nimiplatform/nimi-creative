<script setup lang="ts">
import Finder from './Finder.vue';
import { useData, useRoute } from 'vitepress';
import { ref, computed, onMounted, onBeforeUnmount, watch, nextTick } from 'vue';
import Theme from 'vitepress/theme';
import versions from '../../../versions.json';
const { Layout } = Theme;
const { lang, page } = useData();
const route = useRoute();
const zh = computed(() => lang.value.startsWith('zh'));
const t = (a: string, b: string) => (zh.value ? a : b);
const alt = computed(() => (zh.value ? route.path.slice(3) || '/' : '/zh' + route.path));
let anchors: Record<string, Record<string, string>> = {};
const translated = ref('');
let fetched = false;
const suffix = ref(''),
  manual = ref(''),
  status = ref('');
const root = computed(() => (zh.value ? '/zh/' : '/'));
const web = computed(() => (zh.value ? 'https://nimi.ai/zh/' : 'https://nimi.ai/en/'));
let timer: ReturnType<typeof setTimeout>;
function sync() {
  if (location.hash && !fetched && !import.meta.env.DEV) {
    fetched = true;
    fetch('/sections.json', { credentials: 'omit' })
      .then((r) => r.json())
      .then((a) => {
        anchors = a;
        sync();
      })
      .catch(() => {});
  }
  const u = new URL(location.href);
  const choice = u.searchParams.get('app');
  suffix.value =
    (choice && /^[a-z0-9-]+$/.test(choice) && u.pathname.includes('/guide/') ? '?app=' + choice : '') +
    u.hash;
  translated.value = suffix.value;
  try {
    const dest = anchors[u.pathname]?.[decodeURIComponent(u.hash.slice(1))];
    if (typeof dest === 'string')
      translated.value = suffix.value.slice(0, -u.hash.length) + '#' + encodeURIComponent(dest);
  } catch {}
}
function localeLink(e: MouseEvent) {
  const a = (e.target as Element)?.closest?.('a');
  if (!a || a.origin !== location.origin || a.pathname !== alt.value) return;
  sync();
  a.href = alt.value + translated.value;
}
async function share() {
  sync();
  const addr = location.origin + location.pathname + suffix.value;
  manual.value = '';
  try {
    await navigator.clipboard.writeText(addr);
    status.value = t('已复制', 'Copied');
  } catch {
    manual.value = addr;
    await nextTick();
    document.querySelector<HTMLInputElement>('.copy-field')?.select();
  }
  clearTimeout(timer);
  timer = setTimeout(() => {
    status.value = '';
  }, 2000);
}
function tables() {
  document.querySelectorAll<HTMLTableElement>('.vp-doc table:not(.capability-table)').forEach((table) => {
    const labels = Array.from(
      table.tHead?.rows[0]?.cells || [],
      (cell) => cell.textContent?.trim() || '',
    );
    if (!labels.length) return;
    if (route.path.includes('/guide/') && labels.length >= 3) {
      table.classList.add('stack-small');
      for (const row of Array.from(table.tBodies[0]?.rows || []))
        Array.from(row.cells).forEach((cell, i) => (cell.dataset.heading = labels[i] || ''));
    } else if (labels.length >= 3) {
      table.tabIndex = 0;
      table.setAttribute('aria-label', labels.join(' · '));
    }
  });
}
// Philosophy has enough third-level headings to fill more than one sidebar.
let outlineObserver: MutationObserver | undefined;
// A cold font load can move a late chapter several lines after the router’s jump.
// Re-align once, unless reading or navigation has already continued.
function settleReference() {
  const hash = location.hash;
  if (!/^#[a-z0-9-]+$/.test(hash)) return;
  const target = document.querySelector<HTMLElement>('.philosophy-reader .vp-doc ' + hash + ', .vp-doc:has(.capability-table) ' + hash);
  if (!target) return;
  const controller = new AbortController();
  const stop = () => controller.abort();
  for (const type of ['keydown', 'pointerdown', 'wheel', 'touchstart', 'hashchange', 'pagehide'])
    window.addEventListener(type, stop, { signal: controller.signal, passive: true });
  requestAnimationFrame(async () => {
    await document.fonts.ready;
    requestAnimationFrame(() => {
      if (!controller.signal.aborted && target.isConnected && location.hash === hash) {
        const top = target.getBoundingClientRect().top;
        if (top < parseFloat(getComputedStyle(target).scrollMarginTop) - 2 || top > innerHeight / 2)
          target.scrollIntoView({ block: 'start', behavior: 'instant' });
      }
      stop();
    });
  });
}
function followPrinciple() {
  outlineObserver?.disconnect();
  const outline = document.querySelector('.philosophy-reader .VPDocAsideOutline');
  const pane = outline?.closest<HTMLElement>('.aside-container');
  if (!outline || !pane) return;
  const reveal = () => {
    const link = outline.querySelector('a.active');
    if (!link || !pane.clientHeight) return;
    const rect = link.getBoundingClientRect(),
      frame = pane.getBoundingClientRect();
    if (rect.top < frame.top + 76 || rect.bottom > frame.bottom)
      pane.scrollTop += rect.top - frame.top - pane.clientHeight / 3;
  };
  outlineObserver = new MutationObserver(reveal);
  outlineObserver.observe(outline, {
    subtree: true,
    attributes: true,
    attributeFilter: ['class'],
    childList: true,
  });
  reveal();
}
onMounted(() => {
  followPrinciple();
  tables();
  settleReference();
  sync();
  window.addEventListener('hashchange', sync);
  document.addEventListener('click', localeLink, true);
});
onBeforeUnmount(() => {
  outlineObserver?.disconnect();
  clearTimeout(timer);
  window.removeEventListener('hashchange', sync);
  document.removeEventListener('click', localeLink, true);
});
watch(
  () => route.path,
  () => {
    status.value = manual.value = '';
    nextTick(() => {
      sync();
      followPrinciple();
      tables();
      settleReference();
    });
  },
);
</script>
<template>
  <Layout>
    <template #nav-bar-content-before><Finder /></template>
    <template #doc-before>
      <div class="reading-tools">
        <a :href="root">{{ t('使用手册', 'Handbook') }}</a
        ><span aria-hidden="true">/</span
        ><span>{{
          page.relativePath.endsWith('guide/versions.md')
            ? 'App Tools ' + versions['app-tools']
            : page.relativePath.includes('guide/')
              ? 'Home ' + versions.home
              : 'Nimi Docs'
        }}</span>
        <a class="inline-language" :href="alt + translated" :lang="zh ? 'en' : 'zh-CN'">{{
          zh ? 'English' : '中文'
        }}</a>
        <button @click="share" aria-live="polite">
          {{ status || t('复制链接', 'Copy link') }}
        </button>
      </div>
      <input
        v-if="manual"
        class="copy-field"
        :aria-label="t('手动复制链接', 'Copy this link')"
        readonly
        :value="manual"
      />
    </template>
    <template #doc-footer-before
      ><aside class="back-path">
        <a :href="web + 'apps/'">{{ t('应用商店', 'Apps') }} ↗</a
        ><a :href="web + 'home/'">Nimi Home ↗</a
        ><a :href="web + 'download/'">{{ t('下载 Nimi Home', 'Download Nimi Home') }} ↗</a
        ><a :href="web + 'help/'">{{ t('获取帮助', 'Get help') }} ↗</a>
      </aside></template
    >
    <template #not-found
      ><main class="lost-doc">
        <p>404 · Nimi Docs</p>
        <h1>{{ t('没有找到这一页', 'Page not found') }}</h1>
        <a :href="root">{{ t('返回使用手册', 'Back to the handbook') }} →</a>
      </main></template
    >
  </Layout>
</template>
