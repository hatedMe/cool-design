<script setup lang="ts">
import { ref } from 'vue';
import { Button, Checkbox, Popconfirm, Space } from '../../index';
const disabled = ref(false);
const result = ref('等待确认');
</script>
<template>
  <Space>
    <Checkbox v-model="disabled">禁用确认框</Checkbox>
    <Popconfirm
      title="确认归档此记录？"
      placement="top"
      :width="260"
      :disabled="disabled"
      :hide-after="0"
      @confirm="result = '记录已归档'"
      @cancel="result = '已保留记录'">
      <template #reference><Button>归档记录</Button></template>
      <template #icon><span aria-hidden="true">📁</span></template>
      <template #actions="{ confirm, cancel }">
        <Button size="small" @click="cancel">保留</Button>
        <Button size="small" type="primary" @click="confirm">归档</Button>
      </template>
    </Popconfirm>
    <span role="status">{{ result }}</span>
  </Space>
</template>
