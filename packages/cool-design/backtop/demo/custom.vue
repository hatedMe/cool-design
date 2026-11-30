<script setup lang="ts">
import { ref } from 'vue';
import { Backtop } from '../../index';

const count = ref(0);
</script>

<template>
  <div class="backtop-custom-demo" style="height: 240px; overflow: auto; border: 1px solid var(--i-border)">
    <div style="height: 1000px; padding: 16px">向下滚动，点击右下角的 TOP 返回顶部。</div>
    <Backtop target=".backtop-custom-demo" :visibility-height="80" :right="80" :bottom="80" @click="count++">
      <span style="padding: 8px; font-size: 12px">TOP</span>
    </Backtop>
  </div>
  <p aria-live="polite">已回顶 {{ count }} 次</p>
</template>
