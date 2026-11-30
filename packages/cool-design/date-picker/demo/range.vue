<script setup lang="ts">
import { ref } from 'vue';
import { DatePicker, Space, type DatePickerProps } from '../../index';

const range = ref<DatePickerProps['modelValue']>(null);
const monthRange = ref<DatePickerProps['modelValue']>(null);
const yearRange = ref<DatePickerProps['modelValue']>(null);
const quarterRange = ref<DatePickerProps['modelValue']>(null);
const singleRange = ref<DatePickerProps['modelValue']>(null);
const shortcuts = [
  {
    text: '最近七天',
    value: () => {
      const end = new Date();
      const start = new Date();
      start.setDate(end.getDate() - 6);
      return [start, end];
    }
  },
  {
    text: '本月',
    value: () => {
      const now = new Date();
      return [new Date(now.getFullYear(), now.getMonth(), 1), now];
    }
  }
];
</script>

<template>
  <Space direction="vertical" align="stretch" :size="16" style="max-width: 560px">
    <h4>日期范围与快捷选项</h4>
    <DatePicker
      v-model="range"
      type="daterange"
      :shortcuts="shortcuts"
      value-format="YYYY-MM-DD"
      start-placeholder="开始日期"
      end-placeholder="结束日期" />
    <output aria-live="polite">日期范围：{{ range ?? '未选择' }}</output>
    <h4>月份、年份和季度范围</h4>
    <DatePicker
      v-model="monthRange"
      type="monthrange"
      start-placeholder="开始月份"
      end-placeholder="结束月份"
      unlink-panels />
    <DatePicker v-model="yearRange" type="yearrange" start-placeholder="开始年份" end-placeholder="结束年份" />
    <DatePicker v-model="quarterRange" type="quarterrange" start-placeholder="开始季度" end-placeholder="结束季度" />
    <h4>单面板范围</h4>
    <DatePicker v-model="singleRange" type="daterange" single-panel range-separator="至" />
  </Space>
</template>
