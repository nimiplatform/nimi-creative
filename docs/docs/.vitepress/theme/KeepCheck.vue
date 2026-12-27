<script setup lang="ts">
import { computed, ref, onMounted } from 'vue';
import { useData } from 'vitepress';
const { lang } = useData();
const t = (a: string, b: string) => (lang.value.startsWith('zh') ? a : b);
const key = 'nimi:keep-check:1';
const cards = computed(() => [
  t('一篇稿子', 'Writing'),
  t('一份知识库', 'Research library'),
  t('一个设计或视频工程', 'Design or video'),
  t('一段伙伴对话', 'Companion chat'),
  t('一个软件项目', 'Software'),
]);
const checks = computed(() => [
  [
    t('能看到定稿', 'Read the result'),
    t('离开原应用，能读到完整内容吗？', 'Can you read it outside the app?'),
  ],
  [
    t('找得到出处', 'Trace the source'),
    t('能指出原始材料和版本吗？', 'Can you identify the source and version?'),
  ],
  [
    t('回得去编辑', 'Reopen and edit'),
    t('重开原工程，能修改、另存吗？', 'Can you reopen the project, edit and save it again?'),
  ],
  [
    t('换得了能力', 'Replace a capability'),
    t(
      '换掉一个依赖，原任务还能完成吗？',
      'Can you complete the task with one dependency replaced?',
    ),
  ],
  [
    t('能在别处继续', 'Work elsewhere'),
    t('换一个环境再保存，缺了什么？', 'What is missing after a save in the new environment?'),
  ],
]);
const focus = computed(() => [
  t(
    '带走正文，也试着还原一条批注和一个脚注。',
    'Keep the text. Try to restore a comment and a footnote.',
  ),
  t(
    '找一条旧引用，验证它在新索引中仍能回到原文。',
    'Check that a citation still reaches the source after reindexing.',
  ),
  t(
    '在副本中改动一个图层或剪辑点，核对字体和原始素材。',
    'Edit a layer or a cut in the copy. Check fonts and original media.',
  ),
  t(
    '只核对有权保存的文字。读到记录不能证明伙伴身份或记忆已经迁移。',
    'Check only text you may keep. Reading a transcript cannot verify identity or memory transfer.',
  ),
  t(
    '在新目录打开仓库，按锁文件恢复依赖，运行一个无外部影响的测试。',
    'Open the repository in a clean folder. Restore locked dependencies and run a harmless test.',
  ),
]);
const status = computed(() => [
  t('还没试', 'Untested'),
  t('已验证', 'Verified'),
  t('有缺口', 'Gap found'),
  t('不涉及', 'Not relevant'),
]);
const blank = () => Array.from({ length: 5 }, () => [0, 0, 0, 0, 0]);
const sheet = ref(blank()),
  selected = ref(0),
  ready = ref(false),
  privateTab = ref(true),
  error = ref(false),
  confirm = ref(false),
  notice = ref('');
const rows = computed(() => sheet.value[selected.value]);
const next = computed(() => {
  const missing = rows.value.indexOf(2);
  return missing >= 0 ? missing : rows.value.indexOf(0);
});
onMounted(() => {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return;
    const v = JSON.parse(raw);
    if (
      Number.isInteger(v.index) &&
      v.index >= 0 &&
      v.index < 5 &&
      Array.isArray(v.rows) &&
      v.rows.length === 5 &&
      v.rows.every(
        (r: unknown) =>
          Array.isArray(r) && r.length === 5 && r.every((x) => [0, 1, 2, 3].includes(x)),
      )
    ) {
      sheet.value = v.rows;
      selected.value = v.index;
    }
  } catch {
    privateTab.value = false;
  } finally {
    // The server-rendered controls must not accept changes before Vue restores the sheet.
    ready.value = true;
  }
});
function save() {
  error.value = false;
  confirm.value = false;
  notice.value = '';
  try {
    sessionStorage.setItem(key, JSON.stringify({ index: selected.value, rows: sheet.value }));
  } catch {
    privateTab.value = false;
  }
}
function clear() {
  sheet.value[selected.value] = [0, 0, 0, 0, 0];
  save();
  notice.value = t('已清空这一组记录。', 'These checks have been cleared.');
}
const note = computed(() =>
  [
    '# ' + t('继续工作核对单', 'Working copy check') + ' · ' + cards.value[selected.value],
    focus.value[selected.value],
    ...checks.value.map(
      ([title, question], i) =>
        '- ' + status.value[rows.value[i]] + ' · ' + title + ' — ' + question,
    ),
    t('我的记录，只适用于我实际试过的副本。', 'My observations apply only to the copy I tested.'),
    'https://docs.nimi.ai/' + t('zh/', '') + 'guide/leave#test',
  ].join('\n\n'),
);
function download() {
  try {
    const a = document.createElement('a');
    const file = URL.createObjectURL(
      new Blob([note.value + '\n'], { type: 'text/markdown;charset=utf-8' }),
    );
    a.href = file;
    a.download = 'Nimi-working-copy-' + (selected.value + 1) + '.md';
    a.click();
    setTimeout(() => URL.revokeObjectURL(file), 10000);
    notice.value = t('请检查下载目录，保存好这份记录。', 'Check your downloads for the record.');
  } catch {
    error.value = true;
  }
}
</script>
<template>
  <section class="keeper" :aria-label="t('核对单', 'Working copy check')">
    <label class="purpose"
      ><b>{{ t('我要带走', 'My work') }}</b
      ><select id="check-kind" v-model.number="selected" :disabled="!ready" @change="save">
        <option v-for="(c, j) in cards" :key="j" :value="j">{{ c }}</option>
      </select></label
    >
    <p>{{ focus[selected] }}</p>
    <label
      v-for="([title, question], i) in checks"
      :key="i"
      class="verify-row"
      :data-answer="rows[i]"
    >
      <span
        ><b>{{ title }}</b
        ><small>{{ question }}</small></span
      >
      <select v-model.number="rows[i]" :disabled="!ready" :aria-label="title" @change="save">
        <option v-for="(s, j) in status" :key="j" :value="j">{{ s }}</option>
      </select>
    </label>
    <div class="try-next" role="status">
      <b v-if="next >= 0"
        >{{
          rows[next] === 2 ? t('先处理缺口', 'Address this gap') : t('下一项', 'Next check')
        }}　{{ checks[next][0] }}</b
      >
      <b v-else>{{ t('已经逐项记录。仍请保留原件。', 'Checks recorded. Keep your originals.') }}</b>
      <small>{{
        privateTab
          ? t(
              '自己填写，当前标签页暂存。下载只含所选类别的记录，不含作品。',
              'Self-reported. Kept in this tab. The file contains only these answers, never your work.',
            )
          : t('本页不能暂存，请下载记录。', 'This tab cannot save changes. Download the record.')
      }}</small>
    </div>
    <div class="check-actions">
      <button @click="download" :disabled="!ready" type="button" class="save-check">
        {{ t('下载这一份记录', 'Download record') }}
      </button>
      <button @click="confirm = !confirm" :disabled="!ready" type="button">
        {{ t('清空这一组', 'Reset group') }}
      </button>
    </div>
    <div v-if="confirm" class="check-actions">
      <button type="button" @click="clear">{{ t('确认清空', 'Confirm reset') }}</button
      ><button type="button" @click="confirm = false">{{ t('取消', 'Cancel') }}</button>
    </div>
    <small role="status">{{ notice }}</small>
    <textarea
      v-if="error"
      :value="note"
      readonly
      :aria-label="t('复制记录', 'Copy record')"
    ></textarea>
  </section>
</template>
<style scoped>
.keeper {
  border-radius: 18px;
  background: var(--vp-c-bg-soft);
  padding: clamp(16px, 2.4vw, 30px);
  margin: 24px 0;
  border: 1px solid var(--vp-c-divider);
}
.verify-row,
.purpose,
.check-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
}
.keeper select {
  flex: none;
  border: 1px solid var(--vp-c-text-3);
  border-radius: 11px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  padding: 7px 10px;
  appearance: auto;
  font-size: 16px;
  max-width: 100%;
  min-height: 43px;
  cursor: pointer;
}
@supports (appearance: base-select) {
  .keeper select,
  .keeper select::picker(select) {
    appearance: base-select;
  }
  .keeper select {
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  .keeper select::picker-icon {
    content: '';
    flex: none;
    width: 0.48em;
    height: 0.48em;
    margin-inline: 0.2em;
    border: solid currentColor;
    border-width: 0 1.5px 1.5px 0;
    transform: translateY(-0.12em) rotate(45deg);
  }
  .keeper select:open::picker-icon {
    transform: translateY(0.12em) rotate(225deg);
  }
  .keeper select::picker(select) {
    margin-block: 8px;
    padding: 6px;
    min-width: max(anchor-size(width), 190px);
    max-height: min(350px, 45dvh);
    overscroll-behavior: contain;
    border: 1px solid var(--vp-c-text-1);
    border-radius: 18px;
    background: var(--vp-c-bg);
    color: var(--vp-c-text-1);
    box-shadow:
      0 10px 28px #241a0b24,
      0 2px 5px #241a0b0d;
  }
  @media (forced-colors: none) {
    .keeper select::picker(select)::-webkit-scrollbar {
      width: 14px;
      background: transparent;
    }
    .keeper select::picker(select)::-webkit-scrollbar-track {
      margin-block: 12px;
    }
    .keeper select::picker(select)::-webkit-scrollbar-thumb {
      border: 4px solid transparent;
      border-radius: 99px;
      background: color-mix(in srgb, currentColor 50%, transparent) padding-box;
    }
    .keeper select::picker(select)::-webkit-scrollbar-thumb:hover {
      background-color: color-mix(in srgb, currentColor 68%, transparent);
    }
    @supports not selector(select::picker(select)::-webkit-scrollbar) {
      .keeper select::picker(select) {
        scrollbar-color: color-mix(in srgb, currentColor 50%, transparent) transparent;
      }
    }
  }
  .keeper option {
    min-height: 42px;
    padding: 8px 12px;
    border-radius: 12px;
    line-height: 1.4;
    cursor: pointer;
  }
  .keeper option:hover:not(:checked) {
    background: var(--vp-c-bg-soft);
  }
  .keeper option:focus-visible {
    outline: 2px solid var(--vp-c-text-1);
    outline-offset: -2px;
  }
  .keeper option:checked {
    background: light-dark(#ffeaab, #574723);
    font-weight: 700;
  }
  .keeper option::checkmark {
    order: 1;
    margin-inline-start: auto;
  }
}
.verify-row {
  border-top: 1px solid var(--vp-c-divider);
  padding-block: 15px;
}
.verify-row span {
  flex: 1 1 150px;
}
.keeper b {
  font-weight: 730;
}
.verify-row[data-answer='2'] select {
  background: var(--vp-c-warning-soft);
  color: var(--vp-c-warning-1);
}
.verify-row[data-answer='1'] select {
  color: var(--vp-c-brand-1);
  border-color: currentColor;
}
.keeper small {
  display: block;
  font-size: 14px;
  line-height: 1.58;
  color: var(--vp-c-text-2);
  margin-top: 5px;
}
.keeper p {
  font-size: 16px;
  line-height: 1.65;
}
.try-next {
  padding: 16px 0;
  border-top: 1px solid var(--vp-c-divider);
}
.check-actions {
  justify-content: start;
  gap: 8px 22px;
}
.keeper button {
  font-weight: 645;
  min-height: 44px;
  text-decoration: underline;
  text-underline-offset: 3px;
}
.keeper .save-check {
  color: var(--vp-c-bg);
  background: var(--vp-c-text-1);
  padding: 10px 17px;
  border-radius: 24px;
  text-decoration: none;
}
.keeper textarea {
  width: 100%;
  min-height: 130px;
}
@media (max-width: 590px) {
  .verify-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 9px;
  }
  .verify-row select {
    width: 100%;
  }
  .keeper {
    padding: 16px;
  }
}
</style>
