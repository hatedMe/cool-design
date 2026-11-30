<script setup lang="ts">
import { ref } from 'vue';
import { CascaderPanel } from '../../index';

const value = ref(null);
const selected = ref(false);
const options = [
  {
    value: 'guide',
    label: '指南',
    children: [
      { value: 'install', label: '安装' },
      { value: 'usage', label: '使用' }
    ]
  },
  { value: 'about', label: '关于' }
];
</script>

<template>
  <CascaderPanel v-model="value" :options="options" @close="selected = true" />
  <span v-if="selected" role="status">选择完成，已触发 close 事件</span>
</template>
