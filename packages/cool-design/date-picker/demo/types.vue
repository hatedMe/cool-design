<script setup lang="ts">
import { reactive } from 'vue';
import { DatePicker, Space, type DatePickerProps, type DatePickerType } from '../../index';

const types: { type: DatePickerType; label: string }[] = [
  { type: 'week', label: '周' },
  { type: 'month', label: '月' },
  { type: 'year', label: '年' },
  { type: 'quarter', label: '季度' },
  { type: 'dates', label: '多个日期' },
  { type: 'months', label: '多个月份' },
  { type: 'years', label: '多个年份' }
];
const values = reactive<Record<string, DatePickerProps['modelValue']>>({});
</script>

<template>
  <Space direction="vertical" align="stretch" :size="16" style="max-width: 420px">
    <div v-for="item in types" :key="item.type">
      <h4>{{ item.label }}</h4>
      <DatePicker v-model="values[item.type]" :type="item.type" :placeholder="`选择${item.label}`" />
      <p>当前值：{{ values[item.type] ?? '未选择' }}</p>
    </div>
  </Space>
</template>
