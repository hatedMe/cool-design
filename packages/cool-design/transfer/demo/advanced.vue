<script setup lang="ts">
import { ref } from 'vue';
import { Transfer } from '../../index';
const value = ref<(string | number)[]>([]);
const data = Array.from({ length: 500 }, (_, index) => ({ key: index + 1, label: `候选 ${index + 1}` }));
</script>

<template>
  <div class="advanced-demo" style="display: grid; gap: 16px; max-width: 720px">
    <section>
      <h4>虚拟滚动：勾选后移动到右侧</h4>
      <Transfer
        v-model="value"
        :data="data"
        virtual-scroll
        :item-size="30"
        filterable
        :titles="['候选项（500 条）', '已选择']">
        <template #left-empty>所有候选项已移出，或没有搜索结果</template>
        <template #right-empty>尚未选中，请勾选左侧并点击右移</template>
      </Transfer>
      <p role="status">已移入 {{ value.length }} 项：{{ value.join('、') || '无' }}</p>
    </section>
  </div>
</template>
