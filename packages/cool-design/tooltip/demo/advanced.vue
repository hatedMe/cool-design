<script setup lang="ts">
import { ref } from 'vue';
import { Button, Space, Tooltip } from '../../index';
const anchor = ref<HTMLElement>();
const placements = ['top-start', 'top', 'top-end', 'left', 'right', 'bottom-start', 'bottom', 'bottom-end'] as const;
</script>
<template>
  <Space wrap>
    <Tooltip v-for="placement in placements" :key="placement" :placement="placement" :content="placement">
      <Button>{{ placement }}</Button>
    </Tooltip>
    <Tooltip effect="light" :show-after="400" :hide-after="300">
      <Button>延迟与自定义内容</Button>
      <template #content>
        <strong>自定义内容</strong>
        <br />
        停留 400ms 显示，移开 300ms 隐藏。
      </template>
    </Tooltip>
    <Tooltip trigger="click" content="两秒后自动关闭" :auto-close="2000"><Button>自动关闭</Button></Tooltip>
    <button ref="anchor" type="button">虚拟触发提示</button>
    <Tooltip virtual-triggering :virtual-ref="anchor" content="绑定外部 DOM 作为触发目标" />
  </Space>
</template>
