<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { Button, Loading, Space, vLoading, type LoadingInstance } from '../../index';
const loading = ref(false);
const svg =
  '<circle cx="25" cy="25" r="18" fill="none" stroke="currentColor" stroke-width="4" stroke-dasharray="70 40" />';
let service: LoadingInstance | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;
function fullscreen() {
  if (timer) clearTimeout(timer);
  service = Loading.service({
    fullscreen: true,
    lock: true,
    text: '全屏加载，1.5 秒后关闭',
    background: 'rgba(20, 30, 50, .75)'
  });
  timer = setTimeout(() => {
    service?.close();
    service = undefined;
  }, 1500);
}
onBeforeUnmount(() => {
  if (timer) clearTimeout(timer);
  service?.close();
});
</script>
<template>
  <Space>
    <Button @click="loading = !loading">切换区域加载</Button>
    <Button @click="fullscreen">服务式全屏加载</Button>
  </Space>
  <div
    v-loading="loading"
    element-loading-text="自定义图标与背景"
    :element-loading-svg="svg"
    element-loading-svg-view-box="0 0 50 50"
    element-loading-background="rgba(235, 245, 255, .9)"
    style="height: 160px; padding: 24px; margin-top: 16px; border: 1px solid #dcdfe6">
    区域内容保持挂载，指令控制遮罩。
  </div>
</template>
