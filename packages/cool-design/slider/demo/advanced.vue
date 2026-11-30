<script setup lang="ts">
import { ref } from 'vue';
import { Slider } from '../../index';
const stepped = ref(40);
const marked = ref(30);
const marks = { 10: '低', 30: '中', 80: '高' };
const sizes = ['large', 'default', 'small'] as const;
</script>

<template>
  <div class="advanced-demo" style="display: grid; gap: 16px; max-width: 720px">
    <section>
      <h4>每次 10，显示停靠点</h4>
      <Slider v-model="stepped" :step="10" show-stops show-input placement="bottom" />
      <p>数值：{{ stepped }}</p>
    </section>
    <section>
      <h4>仅选择刻度，范围限制在 10 到 80</h4>
      <Slider
        v-model="marked"
        step="mark"
        :min="10"
        :max="80"
        :marks="marks"
        show-input
        :format-tooltip="(value) => `${value}%`" />
      <p role="status">刻度值：{{ marked }}</p>
    </section>
    <section>
      <h4>尺寸与左侧提示</h4>
      <Slider v-for="size in sizes" :key="size" v-model="stepped" :size="size" placement="left" />
      <Slider :model-value="40" disabled />
    </section>
  </div>
</template>
