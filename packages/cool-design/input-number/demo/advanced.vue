<script setup lang="ts">
import { ref } from 'vue';
import { InputNumber } from '../../index';
const value = ref<number | null>(10);
const amount = ref<number | null>(1200);
const sizes = ['large', 'default', 'small'] as const;
const formatAmount = (value: number | null) => (value === null ? '' : `¥ ${value.toLocaleString('en-US')}`);
const parseAmount = (text: string) => Number(text.replace(/[^\d.-]/g, ''));
</script>

<template>
  <div class="advanced-demo" style="display: grid; gap: 16px; max-width: 720px">
    <section>
      <h4>严格步长（输入后失焦自动对齐到 5 的倍数）</h4>
      <InputNumber v-model="value" :step="5" step-strictly :min="0" :max="100" />
      <p role="status">当前值：{{ value }}</p>
    </section>
    <section>
      <h4>尺寸与禁用</h4>
      <InputNumber v-for="size in sizes" :key="size" v-model="value" :size="size" :aria-label="size" />
      <InputNumber :model-value="10" disabled aria-label="禁用数字输入" />
    </section>
    <section>
      <h4>自定义控制图标与前后缀</h4>
      <InputNumber v-model="value">
        <template #decrease-icon>减</template>
        <template #increase-icon>加</template>
        <template #prefix>数量</template>
        <template #suffix>件</template>
      </InputNumber>
    </section>
    <section>
      <h4>金额格式化（聚焦输入原始数字）</h4>
      <InputNumber v-model="amount" :formatter="formatAmount" :parser="parseAmount" />
      <p>{{ amount }} 元</p>
    </section>
  </div>
</template>
