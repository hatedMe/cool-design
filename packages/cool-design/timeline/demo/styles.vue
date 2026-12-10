<script setup lang="ts">
import { ref } from 'vue';
import { Card, Space, Switch, Timeline, TimelineItem } from '../../index';

const reverse = ref(false);
const mode = ref<'start' | 'end' | 'alternate' | 'alternate-reverse'>('alternate');
</script>

<template>
  <Space direction="vertical" align="stretch" :size="16">
    <Switch v-model="reverse">倒序展示</Switch>
    <label>
      排列方式
      <select v-model="mode">
        <option>start</option>
        <option>end</option>
        <option>alternate</option>
        <option>alternate-reverse</option>
      </select>
    </label>
    <Timeline :mode="mode" :reverse="reverse">
      <TimelineItem timestamp="2026-11-01" placement="top" type="success" size="large">
        <Card shadow="never">项目立项</Card>
      </TimelineItem>
      <TimelineItem timestamp="2026-11-15" color="#626aef" center>
        <template #dot><span aria-label="星形节点">★</span></template>
        <p>组件演示审核</p>
        <p>自定义节点与垂直居中内容。</p>
      </TimelineItem>
      <TimelineItem timestamp="2026-11-30" hollow icon="icon-success">完成交付</TimelineItem>
    </Timeline>
  </Space>
</template>
