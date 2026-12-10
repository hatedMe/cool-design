<script setup lang="ts">
import { ref } from 'vue';
import { Button, Space, Tag } from '../../index';
const tags = ref(['研发', '产品']);
const input = ref('');
function add() {
  const text = input.value.trim();
  if (text && !tags.value.includes(text)) tags.value.push(text);
  input.value = '';
}
</script>
<template>
  <div>
    <Space wrap>
      <Tag v-for="tag in tags" :key="tag" closable @close="tags = tags.filter((item) => item !== tag)">{{ tag }}</Tag>
      <input v-model="input" aria-label="新标签" @keyup.enter="add" />
      <Button @click="add">添加标签</Button>
    </Space>
    <p role="status">共 {{ tags.length }} 个标签</p>
    <Space>
      <Tag size="large">大标签</Tag>
      <Tag>默认标签</Tag>
      <Tag size="small">小标签</Tag>
      <Tag disabled closable>禁用关闭</Tag>
    </Space>
  </div>
</template>
