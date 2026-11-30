<script setup lang="ts">
import { ref } from 'vue';
import { ColorPicker } from '../../index';
const color = ref('rgba(64, 158, 255, 0.5)');
const sizes = ['large', 'default', 'small'] as const;
</script>

<template>
  <div class="advanced-demo" style="display: grid; gap: 16px; max-width: 720px">
    <section>
      <h4>透明度与 RGB 格式</h4>
      <ColorPicker v-model="color" show-alpha color-format="rgb" :predefine="['rgba(64, 158, 255, 0.5)', '#67c23a']" />
      <p role="status">当前颜色：{{ color }}</p>
      <div :style="{ background: color, height: '36px', border: '1px solid #ddd' }" />
    </section>
    <section>
      <h4>尺寸对照与禁用</h4>
      <ColorPicker v-for="size in sizes" :key="size" v-model="color" :size="size" show-alpha color-format="rgb" />
      <ColorPicker :model-value="color" disabled />
    </section>
  </div>
</template>
