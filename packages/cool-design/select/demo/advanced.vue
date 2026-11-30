<script setup lang="ts">
import { ref } from 'vue';
import { Button, Select } from '../../index';
const grouped = ref('shanghai');
const groups = [
  {
    label: '华东',
    options: [
      { value: 'shanghai', label: '上海' },
      { value: 'hangzhou', label: '杭州' }
    ]
  },
  { label: '华北', options: [{ value: 'beijing', label: '北京' }] }
];
const tags = ref(['Vue']);
const objects = [
  { value: { id: 1, name: '开发' }, label: '开发' },
  { value: { id: 2, name: '设计' }, label: '设计' }
];
const objectValue = ref<Record<string, unknown> | undefined>({ id: 1, name: '开发' });
const custom = ref('shanghai');
const empty = ref<string | undefined>('');
</script>

<template>
  <div style="display: grid; gap: 16px; max-width: 720px">
    <section>
      <h4>选项分组与下拉头尾</h4>
      <Select v-model="grouped" :options="groups">
        <template #header>请选择服务城市</template>
        <template #footer><Button @click="grouped = 'beijing'">快速选择北京</Button></template>
      </Select>
      <p>{{ grouped }}</p>
    </section>
    <section>
      <h4>输入新标签后按 Enter 创建</h4>
      <Select v-model="tags" :options="[{ value: 'Vue', label: 'Vue' }]" multiple filterable allow-create>
        <template #tag="{ data }">
          <strong>#{{ data.label }}</strong>
        </template>
      </Select>
      <p>{{ tags.join('、') }}</p>
    </section>
    <section>
      <h4>对象值使用 id 比较</h4>
      <Select v-model="objectValue" :options="objects" value-key="id" clearable />
      <pre>{{ JSON.stringify(objectValue) }}</pre>
    </section>
    <section>
      <h4>自定义下拉选项（dropdown 插槽）</h4>
      <Select
        v-model="custom"
        :options="[
          { value: 'shanghai', label: '上海' },
          { value: 'beijing', label: '北京' }
        ]">
        <template #control="{ toggle }">
          <Button @click.stop="toggle()">服务城市：{{ custom === 'shanghai' ? '上海' : '北京' }}</Button>
        </template>
        <template #dropdown>
          <Button @click="custom = 'shanghai'">上海 · 华东中心</Button>
          <Button @click="custom = 'beijing'">北京 · 华北中心</Button>
        </template>
      </Select>
      <p>选择结果：{{ custom }}</p>
    </section>
    <section>
      <h4>空字符串是有效值，清空后为 undefined</h4>
      <Select
        v-model="empty"
        :options="[
          { value: '', label: '不限城市' },
          { value: 'shanghai', label: '上海' }
        ]"
        :empty-values="[null, undefined]"
        :value-on-clear="() => undefined"
        clearable />
      <p role="status">{{ empty === undefined ? '已清空（undefined）' : `选中：${empty || '不限城市'}` }}</p>
    </section>
  </div>
</template>
