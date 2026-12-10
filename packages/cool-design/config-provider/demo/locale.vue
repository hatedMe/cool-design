<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  ConfigProvider,
  DatePickerPanel,
  Pagination,
  Select,
  Space,
  Switch,
  en,
  zhCn,
  type DatePickerPanelModelValue
} from '../../index';

const english = ref(false);
const locale = computed(() => (english.value ? en : zhCn));
const date = ref<DatePickerPanelModelValue>(null);
const selected = ref<string>();
</script>

<template>
  <Space direction="vertical" align="start" :size="16">
    <Switch v-model="english">使用英语</Switch>
    <ConfigProvider :locale="locale">
      <Space direction="vertical" align="start" :size="16">
        <Select v-model="selected" :options="[]" />
        <Pagination :total="100" layout="total, prev, pager, next, jumper" />
        <DatePickerPanel v-model="date" />
      </Space>
    </ConfigProvider>
  </Space>
</template>
