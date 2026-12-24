<script setup lang="ts">
import { computed } from 'vue';
import { useData } from 'vitepress';
import versions from '../../../versions.json';
const { lang } = useData();
const zh = computed(() => lang.value.startsWith('zh'));
const t = (a: string, b: string) => (zh.value ? a : b);
const base = computed(() => (zh.value ? '/zh/' : '/'));
const site = computed(() => (zh.value ? 'https://nimi.ai/zh/' : 'https://nimi.ai/en/'));
const shelves = computed(() => [
  {
    image: 'folder',
    title: t('使用 Nimi Home', 'Use Nimi Home'),
    links: [
      ['guide/install', t('在电脑上安装，第一次登录', 'Install and sign in')],
      ['guide/models', t('选模型，直接在 Home 试一句', 'Choose a model and ask in Home')],
      ['guide/first-app', t('安装并打开第一款应用', 'Install your first app')],
      ['guide/second-app', t('让第二款应用用上同一个模型', 'Use a model in a second app')],
      ['guide/companions', t('与伙伴继续交谈', 'Continue a conversation')],
    ],
  },
  {
    image: 'code',
    title: t('开发自己的应用', 'Build an app'),
    links: [
      ['start/develop-with-ai#audit', t('用 AI 评估已有项目', 'Assess an existing project with AI')],
      ['start/create-an-app', t('从空目录开始，收到第一条回复', 'Start from an empty directory')],
      ['start/connect-web-app', t('在网页中接入 Nimi', 'Connect a web app')],
      ['ship/', t('验证、打包并发布', 'Test, package and publish')],
    ],
  },
  {
    image: 'plug',
    title: t('解决一个问题', 'Solve a problem'),
    links: [
      ['guide/connection', t('登录后仍然连不上', 'My computer won’t connect')],
      ['guide/upgrade', t('更新、修复与卸载，保护资料', 'Update, repair or uninstall')],
      ['guide/privacy', t('核对数据和访问权限', 'Review data and permissions')],
      ['guide/versions', t('检查工具链版本搭配', 'Check toolchain compatibility')],
    ],
  },
]);
function search() {
  document.querySelector<HTMLButtonElement>('#local-search button')?.click();
}
</script>
<template>
  <div class="handbook">
    <section class="desk-top">
      <div>
        <div class="edition"><i />NIMI HOME　{{ versions.home }} BETA</div>
        <h1>{{ t('Nimi 使用手册', 'Nimi handbook') }}</h1>
        <p>
          {{
            t(
              '装好 Home，让一个模型在两款软件里派上用场。也可以从自己的应用开始。',
              'Set up Home, use one model in two apps, or start with an app of your own.',
            )
          }}
        </p>
        <button class="book-search" @click="search">
          <svg
            viewBox="0 0 24 24"
            width="24"
            height="24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.1"
            aria-hidden="true"
          >
            <circle cx="10.5" cy="10.5" r="7.5" />
            <path d="m16 16 5 5" /></svg
          >{{ t('搜索步骤、问题或命令', 'Search tasks, errors or commands')
          }}<kbd aria-hidden="true">Ctrl / ⌘ K</kbd>
        </button>
      </div>
      <div class="handbook-still">
        <div aria-hidden="true"></div>
        <img alt="" src="/brand/book.webp" width="330" height="275" fetchpriority="high" />
      </div>
    </section>
    <div class="reading-index">
      <section v-for="s of shelves" :key="s.image">
        <div>
          <img :src="'/brand/' + s.image + '.webp'" alt="" width="58" height="58" />
          <h2>{{ s.title }}</h2>
        </div>
        <a v-for="item in s.links" :key="item[0]" :href="base + item[0]"
          >{{ item[1] }} <span aria-hidden="true">→</span></a
        >
      </section>
    </div>
    <div class="handbook-exercise">
      <a :href="base + 'guide/notebook'"
        ><small>{{ t('动手读一页书', 'A READING EXERCISE') }}</small
        ><strong>{{ t('用 Open Notebook 核对一个回答', 'Check an answer in Open Notebook') }} →</strong
        ><span>{{
          t(
            '一段练习文字，一句提问。跟着引用找到答案的依据。',
            'One short passage and a question. Follow the citations back to the text.',
          )
        }}</span></a
      >
      <a :href="base + 'start/develop-with-ai'"
        ><small>AI CODING</small
        ><strong>{{ t('交给 AI 的七种开发任务', 'Seven tasks for a coding agent') }} →</strong
        ><span>{{
          t(
            '从只读评估到发布前检查，复制与你的项目相符的提示词。',
            'Find a brief for your project, from read-only review through preflight checks.',
          )
        }}</span></a
      >
    </div>
    <section class="continuing">
      <div>
        <span>{{ t('正在做的事', 'Work in progress') }}</span>
        <h2>{{ t('昨天的工作，今天怎样继续？', 'Can I pick up yesterday’s work?') }}</h2>
        <p>
          {{
            t(
              '换一个模型，换一台坏掉的电脑，或者决定离开。先用一份副本，试试还有哪些事能做。',
              'When a service ends, a computer fails or you decide to leave, start by testing a copy.',
            )
          }}
        </p>
      </div>
      <nav :aria-label="t('继续与离开', 'Continuity and exit')">
        <a :href="base + 'guide/continue'">{{ t('先找出停在哪一步', 'Find what stopped') }} →</a>
        <a :href="base + 'guide/leave'"
          >{{ t('如果有一天，你决定离开 Nimi', 'If you decide to leave Nimi') }} →</a
        >
        <a :href="base + 'build/independence'"
          >{{ t('给作者的接入与退出评估', 'Assess the cost of leaving as a developer') }} →</a
        >
      </nav>
    </section>
    <div class="shelf-bottom">
      <h2>{{ t('深入了解', 'Go deeper') }}</h2>
      <nav :aria-label="t('深入了解', 'Go deeper')">
        <a
          v-for="[url, label] in [
            ['sdk/', 'SDK'],
            ['runtime/', 'Runtime'],
            ['reference/manifest', 'App Manifest'],
            ['runtime/integrations', 'Integration'],
            ['build/kit-ui', 'Kit'],
            ['nimicoding/', 'Nimi Coding'],
            ['agent', 'Agent Bootstrap'],
            ['platform/', t('平台架构', 'Architecture')],
            ['philosophy', t('Nimi 的哲学', 'Philosophy of Nimi')],
          ]"
          :key="url"
          :href="base + url"
          >{{ label }}</a
        >
        <a :href="site + 'vision/'">{{ t('Nimi 的愿景', 'Nimi’s vision') }} ↗</a
        ><a :href="site">{{ t('前往官网', 'Nimi website') }} ↗</a>
      </nav>
    </div>
  </div>
</template>
