<script setup lang="ts">
import { Text, Icon, Space } from '../../index';
</script>

<template>
  <Space direction="vertical" align="start" :size="16">
    <Space>
      <Text v-for="type in ['primary', 'success', 'warning', 'danger', 'info'] as const" :key="type" :type="type">
        {{ type }}
      </Text>
    </Space>
    <Space>
      <Text v-for="size in ['small', 'default', 'large'] as const" :key="size" :size="size">{{ size }}</Text>
    </Space>
    <h4>自定义标签与混合内容</h4>
    <Text tag="strong">加粗文本</Text>
    <Text tag="em">强调文本</Text>
    <Text tag="del">已删除内容</Text>
    <Text>
      <Icon type="icon-success" />
      保存成功，
      <Text type="primary">查看详情</Text>
    </Text>
  </Space>
</template>
