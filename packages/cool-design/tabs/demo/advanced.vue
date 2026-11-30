<script setup lang="ts">
import { ref } from 'vue';
import { Tabs, TabPane } from '../../index';
const active = ref<string | number>('1');
const panes = ref([
  { name: '1', label: '项目 1' },
  { name: '2', label: '项目 2' }
]);
let next = 2;
function add() {
  const name = String(++next);
  panes.value.push({ name, label: `项目 ${name}` });
  active.value = name;
}
function remove(name: string | number) {
  panes.value = panes.value.filter((pane) => pane.name !== name);
  if (active.value === name) active.value = panes.value[0]?.name ?? '';
}
</script>
<template>
  <div>
    <h4>动态卡片页签</h4>
    <Tabs v-model="active" type="card" editable @tab-add="add" @tab-remove="remove">
      <template #add-icon><span>新增项目</span></template>
      <TabPane v-for="pane in panes" :key="pane.name" :name="pane.name">
        <template #label>
          <strong>{{ pane.label }}</strong>
        </template>
        {{ pane.label }} 的内容
      </TabPane>
    </Tabs>
    <h4>边框卡片</h4>
    <Tabs type="border-card">
      <TabPane label="概览" name="overview">概览内容</TabPane>
      <TabPane label="设置" name="settings">设置内容</TabPane>
    </Tabs>
    <h4>左侧位置</h4>
    <Tabs tab-position="left">
      <TabPane label="账户" name="account">账户信息</TabPane>
      <TabPane label="安全" name="security">安全设置</TabPane>
    </Tabs>
  </div>
</template>
