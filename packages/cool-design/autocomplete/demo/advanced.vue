<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { Autocomplete } from '../../index';
import type { AutocompleteSuggestion } from '../../index';
const value = ref('');
const selected = ref('');
const source = [
  { value: 'Vue', detail: '渐进式框架' },
  { value: 'Vite', detail: '开发构建工具' },
  { value: 'TypeScript', detail: '类型系统' }
];
const timers: ReturnType<typeof setTimeout>[] = [];
const search = (query: string, callback: (items: AutocompleteSuggestion[]) => void) => {
  timers.push(
    setTimeout(() => callback(source.filter((item) => item.value.toLowerCase().includes(query.toLowerCase()))), 400)
  );
};
onBeforeUnmount(() => timers.forEach(clearTimeout));
</script>

<template>
  <div style="display: grid; gap: 16px; max-width: 720px">
    <section>
      <h4>远程建议（输入 v 或 t，等待 400ms）</h4>
      <Autocomplete
        v-model="value"
        :fetch-suggestions="search"
        clearable
        highlight-first-item
        @select="selected = String($event.value)">
        <template #header>技术文档检索</template>
        <template #loading>正在查找建议…</template>
        <template #default="{ item }">
          <strong>{{ item.value }}</strong>
          — {{ item.detail }}
        </template>
        <template #footer>方向键选择，Enter 确认</template>
      </Autocomplete>
      <p role="status">当前输入：{{ value }}；选中：{{ selected || '无' }}</p>
    </section>
  </div>
</template>
