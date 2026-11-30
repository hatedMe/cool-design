<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { Button, Skeleton } from '../../index';
const loading = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;
function load(duration: number) {
  clearTimeout(timer);
  loading.value = true;
  timer = setTimeout(() => {
    loading.value = false;
  }, duration);
}
onBeforeUnmount(() => clearTimeout(timer));
</script>
<template>
  <div>
    <h4>静态骨架</h4>
    <Skeleton :rows="2" />
    <h4>动画与节流</h4>
    <Button @click="load(100)">短请求 100ms</Button>
    <Button @click="load(1200)">长请求 1200ms</Button>
    <Skeleton :loading="loading" :throttle="500" :count="2" animated :rows="2">
      <p>内容已加载；短请求不会显示骨架。</p>
    </Skeleton>
  </div>
</template>
