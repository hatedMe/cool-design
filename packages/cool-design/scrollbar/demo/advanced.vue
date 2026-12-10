<script setup lang="ts">
import { ref } from 'vue';
import { Button, Scrollbar, Space } from '../../index';
const scrollbar = ref<InstanceType<typeof Scrollbar>>();
const position = ref(0);
</script>
<template>
  <Space>
    <Button @click="scrollbar?.setScrollTop(0)">回到顶部</Button>
    <Button @click="scrollbar?.setScrollTop(250)">滚动到 250px</Button>
    <span role="status">当前位置：{{ position }}px</span>
  </Space>
  <Scrollbar
    ref="scrollbar"
    max-height="220px"
    always
    style="margin-top: 12px"
    @scroll="({ scrollTop }) => (position = Math.round(scrollTop))">
    <div v-for="item in 20" :key="item" style="padding: 12px; margin: 4px; background: #ecf5ff">
      可滚动内容 {{ item }}
    </div>
  </Scrollbar>
  <Scrollbar style="margin-top: 16px">
    <div style="display: flex; width: 1200px">
      <div v-for="item in 12" :key="item" style="padding: 24px; width: 100px">横向 {{ item }}</div>
    </div>
  </Scrollbar>
</template>
