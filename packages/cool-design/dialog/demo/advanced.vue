<script setup lang="ts">
import { ref } from 'vue';
import { Button, Checkbox, Dialog, Space } from '../../index';
const open = ref(false);
const inner = ref(false);
const fullscreen = ref(false);
const events = ref<string[]>([]);
const record = (event: string) => {
  events.value = [...events.value.slice(-5), event];
};
</script>
<template>
  <Space>
    <Button @click="open = true">打开高级弹窗</Button>
    <Checkbox v-model="fullscreen">全屏</Checkbox>
  </Space>
  <p role="status">生命周期：{{ events.join(' → ') || '尚未打开' }}</p>
  <Dialog
    v-model="open"
    :fullscreen="fullscreen"
    draggable
    align-center
    width="540px"
    @open="record('open')"
    @opened="record('opened')"
    @close="record('close')"
    @closed="record('closed')">
    <template #header="{ close, titleId, titleClass }">
      <span :id="titleId" :class="titleClass">可拖拽的自定义标题</span>
      <Button size="small" @click="close">关闭窗口</Button>
    </template>
    <p>拖动标题移动弹窗；非全屏时垂直居中。</p>
    <Button @click="inner = true">打开嵌套弹窗</Button>
    <Dialog v-model="inner" title="嵌套弹窗" append-to-body width="360px" align-center>
      <p>内层挂载到 body，独立管理遮罩与焦点。</p>
      <template #footer><Button @click="inner = false">关闭内层</Button></template>
    </Dialog>
  </Dialog>
</template>
