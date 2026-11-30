<script setup lang="ts">
import { ref } from 'vue';
import { Button, Tree, type TreeInstance } from '../../index';
const tree = ref<TreeInstance>();
const checked = ref('');
let id = 10;
const data = [
  {
    code: 1,
    title: '研发',
    nodes: [
      { code: 2, title: '前端' },
      { code: 3, title: '后端' }
    ]
  },
  { code: 4, title: '产品', nodes: [{ code: 5, title: '设计' }] }
];
</script>
<template>
  <div>
    <Button @click="tree?.append({ code: ++id, title: `新增组 ${id}` }, 1)">向研发追加节点</Button>
    <Button @click="tree?.remove(2)">删除前端节点</Button>
    <Button @click="checked = JSON.stringify(tree?.getCheckedKeys())">读取已选节点</Button>
    <p role="status">已选：{{ checked }}</p>
    <Tree
      ref="tree"
      :data="data"
      node-key="code"
      :props="{ label: 'title', children: 'nodes' }"
      accordion
      show-checkbox
      check-strictly
      highlight-current>
      <template #icon="{ expanded }">
        <span>{{ expanded ? '−' : '+' }}</span>
      </template>
      <template #default="{ data: item, node }">
        <strong>{{ item.title }}</strong>
        <small>（第 {{ node.level }} 级）</small>
      </template>
    </Tree>
  </div>
</template>
