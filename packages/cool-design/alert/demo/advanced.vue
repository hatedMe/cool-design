<script setup lang="ts">
import { ref } from 'vue';
import { Alert, Button, Space } from '../../index';
const types = ['success', 'info', 'warning', 'error'] as const;
const result = ref('等待关闭');
const version = ref(0);
</script>
<template>
  <Space direction="vertical" fill>
    <Alert v-for="type in types" :key="type" :type="type" :title="`${type} 浅色提示`" show-icon :closable="false" />
    <Alert
      v-for="type in types"
      :key="`dark-${type}`"
      :type="type"
      :title="`${type} 深色提示`"
      effect="dark"
      show-icon
      center
      :closable="false" />
    <Alert
      :key="version"
      title="自定义关闭文字"
      description="点击右侧关闭并查看结果。"
      close-text="知道了"
      show-icon
      @close="result = '提示已关闭'" />
    <Button
      @click="
        version++;
        result = '等待关闭';
      ">
      恢复提示
    </Button>
    <span role="status">{{ result }}</span>
  </Space>
</template>
