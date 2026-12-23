<script setup lang="ts">
import { ref, computed } from 'vue';
import { useData } from 'vitepress';
const { lang } = useData();
const button = ref<HTMLButtonElement>();
const label = ref('');
const zh = computed(() => lang.value.startsWith('zh'));
async function copy() {
  const quote = button.value?.previousElementSibling;
  if (!quote?.matches('blockquote')) return;
  try {
    await navigator.clipboard.writeText(quote.textContent?.trim() || '');
    label.value = zh.value ? '已复制' : 'Copied';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(quote);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    label.value = zh.value ? '已选中，请手动复制' : 'Selected. Copy manually';
  }
}
</script>
<template>
  <button ref="button" class="copy-passage" type="button" @click="copy" aria-live="polite">
    {{ label || (zh ? '复制上文' : 'Copy passage') }}
  </button>
</template>
