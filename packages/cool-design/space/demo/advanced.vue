<script setup lang="ts">
import { h } from 'vue';
import { Button, Space } from '../../index';
const spacer = h('span', { style: { color: '#409eff' }, 'aria-hidden': 'true' }, '◆');
</script>
<template>
  <div>
    <h4>自动换行</h4>
    <Space wrap :size="[12, 20]" style="max-width: 300px">
      <Button v-for="n in 6" :key="n">操作 {{ n }}</Button>
    </Space>
    <h4>文本分隔符</h4>
    <Space spacer="|">
      <span>首页</span>
      <span>产品</span>
      <span>帮助</span>
    </Space>
    <h4>VNode 分隔符</h4>
    <Space :spacer="spacer">
      <span>草稿</span>
      <span>审核</span>
      <span>发布</span>
    </Space>
    <h4>填满容器</h4>
    <Space fill :fill-ratio="40" style="width: 100%">
      <Button v-for="n in 4" :key="n" style="width: 100%">等宽 {{ n }}</Button>
    </Space>
  </div>
</template>
