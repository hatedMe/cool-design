<script setup lang="ts">
import { ref } from 'vue';
import { Radio, RadioGroup, RadioButton } from '../../index';
const value = ref('shanghai');
const sizes = ['large', 'default', 'small'] as const;
const options = [
  { id: 'shanghai', name: '上海' },
  { id: 'beijing', name: '北京' },
  { id: 'closed', name: '暂停服务', blocked: true }
];
</script>

<template>
  <div class="advanced-demo" style="display: grid; gap: 16px; max-width: 720px">
    <section>
      <h4>带边框的单选项</h4>
      <RadioGroup v-model="value">
        <Radio value="shanghai" border>上海</Radio>
        <Radio value="beijing" border>北京</Radio>
      </RadioGroup>
    </section>
    <section>
      <h4>选项数据与字段映射</h4>
      <RadioGroup v-model="value" :options="options" :props="{ value: 'id', label: 'name', disabled: 'blocked' }" />
    </section>
    <section>
      <h4>按钮组与尺寸</h4>
      <RadioGroup v-for="size in sizes" :key="size" v-model="value" :size="size" fill="#626aef" text-color="#fff">
        <RadioButton value="shanghai">上海</RadioButton>
        <RadioButton value="beijing">北京</RadioButton>
      </RadioGroup>
    </section>
    <p role="status">当前选择：{{ value }}</p>
  </div>
</template>
