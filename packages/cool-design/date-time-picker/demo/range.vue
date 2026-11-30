<script setup lang="ts">
import { ref } from 'vue';
import { DatePicker, DateTimePicker, Space, type DatePickerProps } from '../../index';

const range = ref<DatePickerProps['modelValue']>(null);
const singleRange = ref<DatePickerProps['modelValue']>(null);
const formatted = ref<DatePickerProps['modelValue']>(null);
const defaultTimes = [new Date(2000, 0, 1, 9), new Date(2000, 0, 1, 18)];
const shortcuts = [{ text: '今天', value: () => new Date() }];
</script>

<template>
  <Space direction="vertical" align="stretch" :size="16" style="max-width: 600px">
    <h4>日期时间范围与默认起止时间</h4>
    <DateTimePicker
      v-model="range"
      type="datetimerange"
      :default-time="defaultTimes"
      value-format="YYYY-MM-DD HH:mm:ss"
      start-placeholder="开始时间"
      end-placeholder="结束时间" />
    <output aria-live="polite">时间范围：{{ range ?? '未选择' }}</output>
    <h4>单面板日期时间范围</h4>
    <DateTimePicker v-model="singleRange" type="datetimerange" single-panel :default-time="defaultTimes" />
    <h4>显示格式与绑定格式</h4>
    <DateTimePicker
      v-model="formatted"
      format="YYYY/MM/DD HH:mm"
      value-format="YYYY-MM-DD HH:mm"
      :shortcuts="shortcuts"
      prefix-icon="icon-clock">
      <template #prev-month>←</template>
      <template #next-month>→</template>
    </DateTimePicker>
    <output aria-live="polite">绑定值：{{ formatted ?? '未选择' }}</output>
    <h4>日期面板内的日期与时间格式</h4>
    <DatePicker
      v-model="formatted"
      type="datetime"
      value-format="YYYY-MM-DD HH:mm"
      date-format="YYYY/MM/DD"
      time-format="HH:mm" />
  </Space>
</template>
