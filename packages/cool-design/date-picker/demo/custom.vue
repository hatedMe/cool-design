<script setup lang="ts">
import { ref } from 'vue';
import { DatePicker, Space, type DatePickerProps } from '../../index';

const date = ref<DatePickerProps['modelValue']>('2026-11-16');
const timestamp = ref<DatePickerProps['modelValue']>(null);
const disabledDate = (value: Date) => value.getDay() === 0 || value.getDay() === 6;
const defaultValue = new Date(2026, 10, 1);
</script>

<template>
  <Space direction="vertical" align="stretch" :size="16" style="max-width: 420px">
    <h4>显示格式、绑定格式与禁用周末</h4>
    <DatePicker v-model="date" format="YYYY/MM/DD" value-format="YYYY-MM-DD" :disabled-date="disabledDate" />
    <output aria-live="polite">绑定值：{{ date }}</output>
    <h4>时间戳与默认展示月份</h4>
    <DatePicker v-model="timestamp" value-format="x" :default-value="defaultValue" />
    <output aria-live="polite">时间戳：{{ timestamp ?? '未选择' }}</output>
    <h4>自定义日期和导航图标</h4>
    <DatePicker v-model="date" value-format="YYYY-MM-DD" prefix-icon="icon-clock" clear-icon="icon-delete">
      <template #default="cell">
        <span>{{ cell.text }}{{ cell.date.getDate() === 15 ? ' ★' : '' }}</span>
      </template>
      <template #prev-month>←</template>
      <template #next-month>→</template>
      <template #prev-year>«</template>
      <template #next-year>»</template>
    </DatePicker>
    <h4>禁用与只读</h4>
    <DatePicker :model-value="date" value-format="YYYY-MM-DD" disabled />
    <DatePicker :model-value="date" value-format="YYYY-MM-DD" readonly />
  </Space>
</template>
