<script setup lang="ts">
import { h, onBeforeUnmount } from 'vue';
import { Button, ElMessage, Space, type MessageHandle, type MessageOptions, type MessagePlacement } from '../../index';
const handles = new Set<MessageHandle>();
const placements: MessagePlacement[] = ['top', 'top-left', 'top-right', 'bottom', 'bottom-left', 'bottom-right'];
function show(options: MessageOptions) {
  handles.add(ElMessage({ showClose: true, ...options }));
}
onBeforeUnmount(() => handles.forEach((handle) => handle.close()));
</script>
<template>
  <Space wrap>
    <Button @click="show({ message: '重复操作将合并计数', grouping: true, duration: 6000 })">重复点击合并消息</Button>
    <Button
      v-for="placement in placements"
      :key="placement"
      @click="show({ message: `位置：${placement}`, placement })">
      {{ placement }}
    </Button>
    <Button @click="show({ message: '朴素成功消息', type: 'success', plain: true })">朴素消息</Button>
    <Button @click="show({ message: '<strong>固定 HTML 内容</strong>', dangerouslyUseHTMLString: true })">
      HTML 消息
    </Button>
    <Button @click="show({ message: h('strong', '通过 VNode 自定义内容') })">VNode 消息</Button>
  </Space>
</template>
