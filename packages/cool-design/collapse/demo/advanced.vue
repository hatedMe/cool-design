<script setup lang="ts">
import { ref } from 'vue';
import { Collapse, CollapseItem, Switch } from '../../index';
const active = ref<string | number>('first');
const locked = ref(false);
const message = ref('');
function beforeCollapse() {
  message.value = locked.value ? '已阻止面板切换，请先关闭保护。' : '允许切换';
  return !locked.value;
}
</script>
<template>
  <div>
    <Switch v-model="locked">保护当前展开状态</Switch>
    <p role="status">{{ message }}</p>
    <Collapse v-model="active" accordion expand-icon-position="left" :before-collapse="beforeCollapse">
      <CollapseItem name="first">
        <template #title="{ isActive }">自定义标题 · {{ isActive ? '已展开' : '已收起' }}</template>
        <template #icon="{ isActive }">
          <span>{{ isActive ? '−' : '+' }}</span>
        </template>
        同时只展开一个面板。
      </CollapseItem>
      <CollapseItem name="second" title="第二个面板">切换前会检查保护状态。</CollapseItem>
    </Collapse>
  </div>
</template>
