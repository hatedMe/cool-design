<script setup lang="ts">
import { ref } from 'vue';
import { Affix, Button, Space } from '../../index';

const bottom = ref(false);
const fixed = ref(false);
</script>

<template>
  <Space direction="vertical" align="stretch" :size="16">
    <Button @click="bottom = !bottom">切换为{{ bottom ? '顶部' : '底部' }}固定</Button>
    <p>滚动整个页面，观察按钮在指定边界内固定到视口顶部或底部。</p>
    <div style="border: 1px solid var(--i-border)">
      <div class="affix-target-boundary" style="height: 600px; padding: 20px">
        <p style="height: 80px">向下滚动页面</p>
        <Affix
          target=".affix-target-boundary"
          :position="bottom ? 'bottom' : 'top'"
          :offset="20"
          @change="fixed = $event">
          <Button type="primary">目标容器内固定</Button>
        </Affix>
      </div>
    </div>
    <output aria-live="polite">{{ fixed ? '已固定' : '自然位置' }}</output>
  </Space>
</template>
