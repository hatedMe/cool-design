<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import {
  Button,
  Notification,
  Notify,
  Progress,
  Space,
  type NotificationHandle,
  type NotificationPosition,
  type NotificationType
} from '../../index';
const handles = new Set<NotificationHandle>();
const positions: NotificationPosition[] = ['top-right', 'top-left', 'bottom-right', 'bottom-left'];
const types: NotificationType[] = ['success', 'warning', 'info', 'error'];
const progress = ref(35);
function show(position: NotificationPosition, type: NotificationType = 'info') {
  handles.add(Notify({ title: '任务提醒', message: `通知位置：${position}`, position, type, offset: 60 }));
}
onBeforeUnmount(() => handles.forEach((handle) => handle.close()));
</script>
<template>
  <Space wrap>
    <Button v-for="position in positions" :key="position" @click="show(position)">{{ position }}</Button>
    <Button v-for="type in types" :key="type" @click="show('top-right', type)">{{ type }}</Button>
  </Space>
  <Notification title="自定义任务进度" type="success" :duration="0" :show-close="false" style="margin-top: 16px">
    <p>自定义内容插槽，隐藏关闭按钮。</p>
    <Progress :percentage="progress" />
    <Button size="small" :disabled="progress === 100" @click="progress = Math.min(100, progress + 15)">推进任务</Button>
  </Notification>
</template>
