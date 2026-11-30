<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import { Button, Checkbox, InfiniteScroll as vInfiniteScroll, Space } from '../../index';
const count = ref(12);
const loading = ref(false);
const paused = ref(false);
const noMore = computed(() => count.value >= 36);
const disabled = computed(() => paused.value || loading.value || noMore.value);
let timer: ReturnType<typeof setTimeout> | undefined;
function load() {
  if (disabled.value) return;
  loading.value = true;
  timer = setTimeout(() => {
    count.value += 6;
    loading.value = false;
  }, 500);
}
function reset() {
  if (timer) clearTimeout(timer);
  count.value = 12;
  loading.value = false;
}
onBeforeUnmount(() => {
  if (timer) clearTimeout(timer);
});
</script>
<template>
  <Space>
    <Checkbox v-model="paused">暂停加载</Checkbox>
    <Button @click="reset">重置列表</Button>
  </Space>
  <div style="height: 220px; overflow-y: auto; margin-top: 12px; border: 1px solid #dcdfe6">
    <ul
      v-infinite-scroll="load"
      :infinite-scroll-disabled="disabled"
      :infinite-scroll-delay="100"
      :infinite-scroll-distance="16"
      :infinite-scroll-immediate="false"
      style="margin: 0; padding: 0; list-style: none">
      <li v-for="item in count" :key="item" style="padding: 12px; border-bottom: 1px solid #eee">列表项 {{ item }}</li>
    </ul>
    <p role="status">
      {{ loading ? '加载中…' : noMore ? '没有更多数据' : paused ? '已暂停加载' : '向下滚动加载更多' }}
    </p>
  </div>
</template>
