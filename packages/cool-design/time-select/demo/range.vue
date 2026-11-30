<script setup lang="ts">
import { ref } from 'vue';
import { Space, TimeSelect } from '../../index';

const start = ref<string>();
const end = ref<string>();
const formatted = ref<string>();
</script>

<template>
  <Space direction="vertical" align="start" :size="16">
    <h4>开始与结束时间联动</h4>
    <Space>
      <TimeSelect v-model="start" :max-time="end" start="08:00" step="00:30" end="20:00" placeholder="开始时间" />
      <TimeSelect v-model="end" :min-time="start" start="08:00" step="00:30" end="20:00" placeholder="结束时间" />
    </Space>
    <output aria-live="polite">预约：{{ start ?? '未选' }} — {{ end ?? '未选' }}</output>
    <h4>十二小时制</h4>
    <TimeSelect v-model="formatted" format="hh:mm A" start="09:00" step="01:00" end="18:00" />
    <output aria-live="polite">当前值：{{ formatted ?? '未选择' }}</output>
  </Space>
</template>
