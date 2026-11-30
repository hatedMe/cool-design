<script setup lang="ts">
import { getCurrentInstance, onBeforeUnmount, ref } from 'vue';
import {
  Button,
  ConfigProvider,
  Dialog,
  ElMessage,
  Link,
  Select,
  Space,
  Table,
  type MessageHandle,
  type TableColumn
} from '../../index';

const open = ref(false);
const value = ref<string | undefined>('beijing');
const columns: TableColumn[] = [{ key: 'name', title: '城市', width: 120 }];
const options = [
  { value: '', label: '全部城市' },
  { value: 'beijing', label: '北京' }
];
const context = getCurrentInstance()!.appContext;
const messages = new Set<MessageHandle>();
function showMessage() {
  messages.add(ElMessage('重复点击可合并消息', context));
}
onBeforeUnmount(() => messages.forEach((message) => message.close()));
</script>

<template>
  <ConfigProvider
    :link="{ type: 'success', underline: 'always' }"
    :dialog="{ alignCenter: true, draggable: true }"
    :message="{ grouping: true, duration: 1800, showClose: true }"
    :table="{ showOverflowTooltip: true, tooltipEffect: 'light' }"
    :empty-values="[null, undefined]"
    :value-on-clear="() => undefined">
    <Space direction="vertical" align="start" :size="16">
      <h4>链接、对话框、消息与表格的全局配置</h4>
      <Link href="#/components/config-provider">继承链接主题和下划线</Link>
      <Button @click="open = true">打开可拖拽居中对话框</Button>
      <Button @click="showMessage">合并消息</Button>
      <Table
        :data="[{ name: '超出列宽的城市与行政区域名称，悬停查看完整内容' }]"
        :columns="columns"
        style="width: 240px" />
      <h4>空字符串作为有效值，清空返回 undefined</h4>
      <Select v-model="value" :options="options" clearable />
      <output aria-live="polite">值：{{ value === undefined ? 'undefined' : `“${value}”` }}</output>
    </Space>
    <Dialog v-model="open" title="继承全局配置"><p>可以拖拽标题，内容垂直居中。</p></Dialog>
  </ConfigProvider>
</template>
