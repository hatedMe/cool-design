<script setup lang="ts">
import { ref } from 'vue';
import { Button, PageHeader, Space, Tag } from '../../index';

const action = ref('等待操作');
</script>

<template>
  <Space direction="vertical" align="stretch" :size="24">
    <PageHeader title="返回列表" icon="icon-return" @back="action = '已点击返回'">
      <template #content>
        <Space>
          <strong>用户资料</strong>
          <Tag type="success">已启用</Tag>
        </Space>
      </template>
      <template #extra><Button type="primary" @click="action = '已保存资料'">保存</Button></template>
      <p>在默认插槽中展示详情内容。</p>
    </PageHeader>
    <PageHeader icon="" content="隐藏返回图标的页头" />
    <output aria-live="polite">{{ action }}</output>
  </Space>
</template>
