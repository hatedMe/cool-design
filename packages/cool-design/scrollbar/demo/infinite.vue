<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import { Button, Scrollbar, Space, Switch } from '../../index';

const count = ref(15);
const loading = ref(false);
const paused = ref(false);
const noMore = computed(() => count.value >= 45);
let timer: ReturnType<typeof setTimeout> | undefined;
function load(direction: string) {
  if (direction !== 'bottom' || paused.value || loading.value || noMore.value) return;
  loading.value = true;
  timer = setTimeout(() => {
    count.value += 10;
    loading.value = false;
  }, 500);
}
function reset() {
  clearTimeout(timer);
  count.value = 15;
  loading.value = false;
}
onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <Space direction="vertical" align="stretch" :size="16">
    <Space>
      <Switch v-model="paused">暂停加载</Switch>
      <Button @click="reset">重置</Button>
    </Space>
    <Scrollbar height="240px" :distance="20" @end-reached="load">
      <p v-for="item in count" :key="item" style="padding: 8px 16px">记录 {{ item }}</p>
      <p role="status">
        {{ loading ? '加载中…' : noMore ? '没有更多数据' : paused ? '已暂停加载' : '滚动到底部继续加载' }}
      </p>
    </Scrollbar>
  </Space>
</template>
