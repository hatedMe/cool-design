<script setup lang="ts">
import { ref } from 'vue';
import { Button, Dropdown, Space, type DropdownInstance } from '../../index';

const dropdown = ref<DropdownInstance>();
const external = ref<HTMLButtonElement>();
const command = ref('尚未选择');
const items = [
  { label: '查看', command: 'view' },
  { label: '编辑', command: 'edit' },
  { label: '禁用项', command: 'disabled', disabled: true }
];
const onCommand = (value: string | number | object) => {
  command.value = String(value);
};
</script>

<template>
  <Space direction="vertical" align="start" :size="20">
    <h4>位置、触发方式和保留菜单</h4>
    <Space wrap>
      <Dropdown
        v-for="placement in ['top-start', 'top', 'top-end', 'bottom-start', 'bottom', 'bottom-end'] as const"
        :key="placement"
        :placement="placement"
        :items="items"
        trigger="click"
        @command="onCommand">
        <Button>{{ placement }}</Button>
      </Dropdown>
      <Dropdown :items="items" trigger="contextmenu" :hide-on-click="false" @command="onCommand">
        <Button>右键打开，选中不关闭</Button>
      </Dropdown>
    </Space>
    <h4>分裂按钮、尺寸和方法</h4>
    <Space wrap>
      <Dropdown
        v-for="size in ['small', 'default', 'large'] as const"
        :key="size"
        :size="size"
        :items="items"
        split-button
        type="primary"
        trigger="click"
        @click="command = '执行主要操作'"
        @command="onCommand">
        {{ size }}
      </Dropdown>
      <Dropdown ref="dropdown" :items="items" trigger="click" @command="onCommand"><Button>受控菜单</Button></Dropdown>
      <Button @click="dropdown?.handleOpen()">打开菜单</Button>
      <Button @click="dropdown?.handleClose()">关闭菜单</Button>
    </Space>
    <h4>外部触发元素</h4>
    <button ref="external" type="button">点击外部按钮</button>
    <Dropdown :virtual-ref="external" virtual-triggering :items="items" trigger="click" @command="onCommand" />
    <output aria-live="polite">{{ command }}</output>
  </Space>
</template>
