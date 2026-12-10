<script setup lang="ts">
import { computed, ref } from 'vue';
import { Segmented } from '../../index';
const value = ref<string | number>('list');
const records = [
  { text: '列表', code: 'list', unavailable: false },
  { text: '卡片', code: 'card', unavailable: false },
  { text: '日历', code: 'calendar', unavailable: true }
];
const options = computed(() =>
  records.map((item) => ({ label: item.text, value: item.code, disabled: item.unavailable }))
);
</script>
<template>
  <div>
    <h4>业务字段转换、块级与禁用选项</h4>
    <Segmented v-model="value" :options="options" block />
    <p role="status">当前：{{ value }}</p>
    <h4>纵向</h4>
    <Segmented v-model="value" :options="options" direction="vertical" />
    <h4>整体禁用</h4>
    <Segmented :model-value="value" :options="options" disabled />
    <h4>自定义内容与外观</h4>
    <Segmented v-model="value" class="custom-segmented">
      <span value="list">☰ 列表视图</span>
      <span value="card">▦ 卡片视图</span>
    </Segmented>
  </div>
</template>
<style scoped>
.custom-segmented {
  border: 1px solid #67c23a;
  border-radius: 12px;
  padding: 6px;
}
</style>
