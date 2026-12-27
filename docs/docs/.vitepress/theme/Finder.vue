<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref, nextTick, shallowRef, watch } from 'vue';
import { useData, useRoute } from 'vitepress';
import { rank, type Row } from './search';
const { lang } = useData();
const zh = computed(() => lang.value.startsWith('zh'));
const t = (z: string, e: string) => (zh.value ? z : e);
const route = useRoute();
const box = ref<HTMLDialogElement>(),
  field = ref<HTMLInputElement>();
const term = ref(''),
  scope = ref(0),
  active = ref(0);
const rows = shallowRef<Row[]>([]),
  state = ref('');
const labels = computed(() => [
  t('全部', 'All'),
  t('使用指南', 'Using Home'),
  t('开发应用', 'Build apps'),
  t('技术参考', 'Reference'),
]);
const results = computed(() => rank(rows.value, term.value, scope.value));
const root = computed(() => (zh.value ? '/zh/' : '/'));
let prior = '';
async function load() {
  const langAtStart = lang.value;
  state.value = 'loading';
  try {
    const page = zh.value ? await import('../zh.data') : await import('../en.data');
    if (langAtStart !== lang.value) return;
    rows.value = page.data;
    state.value = 'ready';
  } catch {
    state.value = 'error';
  }
}
function open() {
  if (!box.value || box.value.open) return;
  prior = document.documentElement.style.overflow;
  document.documentElement.style.overflow = 'hidden';
  term.value = '';
  scope.value = 0;
  box.value.showModal();
  field.value?.focus();
  if (!rows.value.length) load();
}
function close() {
  if (box.value?.open) box.value.close();
}
function reset() {
  document.documentElement.style.overflow = prior;
}
function shortcuts(e: KeyboardEvent) {
  if (e.isComposing || box.value?.open) return;
  if (
    (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey)) ||
    (e.key === '/' &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      !(e.target as Element)?.closest('input,textarea,[contenteditable]'))
  ) {
    e.preventDefault();
    open();
  }
}
function navigate(e: KeyboardEvent) {
  if (!e.isComposing && e.key === 'Escape') {
    e.preventDefault();
    close();
    return;
  }
  if (e.isComposing || !results.value.length) return;
  const links = box.value!.querySelectorAll<HTMLAnchorElement>('.matches a');
  const n = links.length;
  if (!n) return;
  if (e.key === 'Enter') {
    e.preventDefault();
    links[active.value]?.click();
    return;
  }
  if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return;
  e.preventDefault();
  active.value = (active.value + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
  links[active.value]?.scrollIntoView({ block: 'nearest' });
}
watch([term, scope], () => {
  active.value = 0;
  nextTick(() => box.value?.querySelector('.matches')?.scrollTo(0, 0));
});
watch(() => route.path, close);
watch(lang, () => {
  rows.value = [];
});
onMounted(() => window.addEventListener('keydown', shortcuts));
onBeforeUnmount(() => {
  if (box.value?.open) reset();
  window.removeEventListener('keydown', shortcuts);
});
</script>
<template>
  <div id="local-search">
    <button
      type="button"
      class="find-trigger"
      @click="open"
      :aria-label="t('搜索文档', 'Search docs')"
      aria-haspopup="dialog"
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        aria-hidden="true"
      >
        <circle cx="10" cy="10" r="7" />
        <path d="M15 15l6 6" />
      </svg>
      <span>{{ t('搜索', 'Search') }}</span
      ><kbd>/</kbd>
    </button>
    <dialog
      ref="box"
      class="VPLocalSearchBox"
      @close="reset"
      @click.self="close"
      :aria-label="t('搜索文档', 'Search docs')"
    >
      <div class="binder">
        <div class="find-bar">
          <input
            ref="field"
            id="localsearch-input"
            autofocus
            type="search"
            autocomplete="off"
            v-model="term"
            @keydown="navigate"
            :aria-label="t('文档关键词', 'Search docs')"
            :placeholder="t('搜索步骤、问题或命令', 'Search tasks, errors or commands')"
            :aria-activedescendant="results.length ? 'hit-' + active : undefined"
            role="combobox"
            aria-controls="doc-hits"
            :aria-expanded="!!results.length"
          />
          <button v-if="term" class="clear-query" @click="term = ''; field?.focus()">
            {{ t('清空', 'Clear') }}
          </button>
          <button @click="close" :aria-label="t('关闭', 'Close')">×</button>
        </div>
        <nav :aria-label="t('搜索范围', 'Search scope')">
          <button
            v-for="(label, i) of labels"
            :key="i"
            :aria-pressed="scope === i"
            @click="
              scope = i;
              field?.focus();
            "
          >
            {{ label }}
          </button>
        </nav>
        <p role="status">
          <template v-if="state === 'loading'">{{ t('正在加载索引…', 'Loading index…') }}</template>
          <template v-else-if="state === 'error'"
            >{{ t('暂时无法加载搜索。', 'Search is unavailable. ') }}
            <button @click="load">{{ t('重试', 'Retry') }}</button></template
          >
          <template v-else-if="!term.trim()"
            >{{ t('试试', 'Try') }}
            <button
              v-for="item of [
                t('离线', 'offline'),
                t('模型', 'models'),
                t('第二款应用', 'second app'),
                'App Shell',
              ]"
              @click="
                term = item;
                field?.focus();
              "
              :key="item"
            >
              {{ item }}
            </button></template
          >
          <template v-else-if="!results.length">{{
            t('没找到。可以换个关键词或扩大范围。', 'No matches. Try a different term or a wider scope.')
          }}</template>
          <template v-else
            >{{ labels[scope] }} · {{ t('↑ ↓ 选择，回车打开', '↑ ↓ Select, Enter to open') }}</template
          >
        </p>
        <div class="matches" id="doc-hits" role="listbox" :aria-label="t('匹配章节', 'Chapters')">
          <a
            v-for="(row, i) of results"
            :key="row.path"
            :href="root + row.path"
            :id="'hit-' + i"
            @click="close"
            @focus="active = i"
            role="option"
            :aria-selected="active === i"
          >
            <small
              >{{ labels[row.section] }}{{ row.page !== row.title ? '　/　' + row.page : '' }}</small
            >
            <strong>{{ row.title }}</strong>
            <span>{{ row.excerpt }}</span>
          </a>
        </div>
      </div>
    </dialog>
  </div>
</template>
<style scoped>
#local-search {
  margin-right: auto;
  display: flex;
  align-items: center;
  pointer-events: auto;
}
.find-trigger {
  display: flex;
  align-items: center;
  gap: 9px;
  font-size: 14px;
  border-radius: 10px;
  padding: 7px 12px;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
}
.find-trigger kbd {
  border: 1px solid var(--vp-c-divider);
  padding: 0 6px;
  line-height: 20px;
  border-radius: 4px;
}
dialog {
  background: var(--vp-c-bg);
  border: none;
  border-radius: 18px;
  box-shadow: 0 22px 80px #15130a30;
  width: min(680px, 94vw);
  margin: 8vh auto 0;
  color: var(--vp-c-text-1);
  white-space: normal;
  padding: 0;
  overscroll-behavior: contain;
}
dialog::backdrop {
  background: #0b131862;
}
.binder {
  padding: 18px;
  display: flex;
  flex-direction: column;
  max-height: 80dvh;
  text-align: left;
  overflow: auto;
}
.find-bar,
nav {
  display: flex;
  align-items: center;
  gap: 6px;
}
.find-bar {
  border-bottom: 1px solid var(--vp-c-divider);
  padding-bottom: 12px;
}
input {
  flex: 1;
  min-width: 0;
  height: 36px;
  font-size: 18px;
  padding: 0 5px;
  outline: none;
}
input::-webkit-search-cancel-button {
  display: none;
}
.find-bar button {
  font-size: 25px;
  width: 38px;
  height: 38px;
}
.find-bar .clear-query {
  width: auto;
  height: 32px;
  padding: 0 12px;
  border-radius: 20px;
  color: var(--vp-c-text-2);
  background: var(--vp-c-bg-soft);
  font-size: 14px;
}
.find-bar .clear-query:hover {
  color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}
nav {
  flex-wrap: wrap;
  margin-top: 14px;
}
nav button {
  font-size: 14px;
  line-height: 1.2;
  border-radius: 24px;
  padding: 9px 13px;
  color: var(--vp-c-text-2);
  background: var(--vp-c-bg-alt);
}
button[aria-pressed='true'] {
  color: var(--vp-c-bg);
  background: var(--vp-c-text-1);
}
p {
  color: var(--vp-c-text-2);
  margin: 12px 4px;
  font-size: 13px;
}
p button {
  margin: 4px 7px;
  color: var(--vp-c-brand-1);
  text-decoration: underline;
}
.matches {
  overflow-y: auto;
  overscroll-behavior: contain;
  min-height: 0;
}
.matches a {
  display: block;
  border-radius: 12px;
  padding: 13px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}
.matches a:hover,
.matches [aria-selected='true'] {
  background: var(--vp-c-brand-soft);
}
small {
  font-size: 12px;
  color: var(--vp-c-brand-1);
}
strong {
  display: block;
  font-size: 17px;
  margin: 4px 0;
}
.matches span {
  color: var(--vp-c-text-2);
  font-size: 14px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
@media (max-width: 1160px) {
  .find-trigger span,
  kbd {
    display: none;
  }
  .find-trigger {
    background: transparent;
    padding: 8px;
  }
}
@media (max-width: 740px) {
  #local-search {
    margin-right: 0;
    margin-left: auto;
  }
  dialog {
    margin-top: 2dvh;
  }
  .binder {
    max-height: 94dvh;
    padding: 12px;
  }
  nav {
    gap: 4px;
  }
  nav button {
    font-size: 13px;
    padding: 9px 8px;
  }
  .matches a {
    padding: 10px;
  }
}
</style>
