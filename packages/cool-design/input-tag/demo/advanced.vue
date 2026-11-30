<script setup lang="ts">
import { ref } from 'vue';
import { InputTag } from '../../index';
const tags = ref(['Vue', 'TypeScript', 'Vite']);
const limited = ref<string[]>([]);
const separated = ref<string[]>([]);
const sizes = ['large', 'default', 'small'] as const;
</script>

<template>
  <div class="advanced-demo" style="display: grid; gap: 16px; max-width: 720px">
    <section>
      <h4>空格添加，最多 3 项</h4>
      <InputTag v-model="limited" trigger="Space" :max="3" clearable placeholder="输入后按空格" />
      <p>{{ limited.join('、') || '尚未添加' }}（{{ limited.length }}/3）</p>
    </section>
    <section>
      <h4>逗号分隔与自定义标签</h4>
      <InputTag v-model="separated" delimiter="," clearable placeholder="输入名称和逗号">
        <template #prefix>技术</template>
        <template #tag="{ value }">
          <strong>#{{ value }}</strong>
        </template>
        <template #suffix>标签</template>
      </InputTag>
      <p>{{ separated.join('、') }}</p>
    </section>
    <section>
      <h4>拖动标签调整顺序</h4>
      <InputTag v-model="tags" draggable clearable />
      <p role="status">顺序：{{ tags.join(' → ') }}</p>
    </section>
    <section>
      <h4>折叠与悬浮提示</h4>
      <InputTag v-model="tags" collapse-tags collapse-tags-tooltip :max-collapse-tags="1" />
    </section>
    <section>
      <h4>尺寸与禁用</h4>
      <InputTag v-for="size in sizes" :key="size" v-model="tags" :size="size" />
      <InputTag :model-value="['不可编辑']" disabled />
    </section>
  </div>
</template>
