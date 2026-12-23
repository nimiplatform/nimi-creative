<script setup lang="ts">
import { onMounted, ref, computed } from 'vue';
import { useData } from 'vitepress';
import apps from './catalog.json';
const { lang } = useData();
const zh = computed(() => lang.value.startsWith('zh'));
const slug = ref('');
const app = computed(() => apps.find((a) => a.slug === slug.value));
function read() {
  slug.value = new URL(location.href).searchParams.get('app') || '';
}
onMounted(read);
</script>
<template>
  <aside v-if="app" class="app-bookmark">
    <b>{{ app.names[zh ? 0 : 1] }}</b>
    <p>{{ app.first[zh ? 0 : 1] }}</p>
    <a :href="'https://nimi.ai/' + (zh ? 'zh' : 'en') + '/apps/' + app.slug + '/#install'"
      >{{ zh ? '回到这款应用' : 'Back to the app' }} →</a
    >
  </aside>
</template>
