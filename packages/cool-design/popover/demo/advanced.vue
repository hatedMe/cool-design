<script setup lang="ts">
import { ref } from 'vue';
import { Button, Popover, Space } from '../../index';
const visible = ref(false);
const anchor = ref<HTMLElement>();
const status = ref('尚未打开');
</script>
<template>
  <Space wrap>
    <Popover
      v-model:visible="visible"
      trigger="click"
      title="自定义内容"
      :width="280"
      @show="status = '内容已显示'"
      @hide="status = '内容已隐藏'">
      <template #reference><Button @click="visible = !visible">受控弹出框</Button></template>
      <template #default="{ hide }">
        <p>订单号：MEGANE-001</p>
        <p>状态：待发货</p>
        <Button @click="hide">完成并关闭</Button>
      </template>
    </Popover>
    <Popover trigger="hover" title="悬停显示" content="支持图文、自定义布局" placement="top">
      <template #reference><Button>悬停查看</Button></template>
    </Popover>
    <button ref="anchor" type="button">外部虚拟触发元素</button>
    <Popover virtual-triggering :virtual-ref="anchor" trigger="click" title="虚拟触发" content="绑定独立 DOM 元素" />
  </Space>
  <p role="status">{{ status }}</p>
</template>
