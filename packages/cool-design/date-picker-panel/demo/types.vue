<script setup lang="ts">
import { ref } from 'vue';
import { DatePickerPanel, Space, Switch, type DatePickerPanelModelValue, type DatePickerType } from '../../index';

const value = ref<DatePickerPanelModelValue>(null);
const type = ref<DatePickerType>('month');
const border = ref(true);
const disabled = ref(false);
const types: DatePickerType[] = [
  'date',
  'dates',
  'week',
  'month',
  'year',
  'quarter',
  'daterange',
  'monthrange',
  'datetime'
];
function changeType() {
  value.value = null;
}
</script>

<template>
  <Space direction="vertical" align="start" :size="16">
    <label>
      选择类型
      <select v-model="type" @change="changeType">
        <option v-for="item in types" :key="item">{{ item }}</option>
      </select>
    </label>
    <Space>
      <Switch v-model="border">显示边框</Switch>
      <Switch v-model="disabled">禁用面板</Switch>
    </Space>
    <DatePickerPanel v-model="value" :type="type" :border="border" :disabled="disabled" single-panel />
    <output aria-live="polite">当前值：{{ value ?? '未选择' }}</output>
  </Space>
</template>
