<script setup lang="ts">
import { h, ref } from 'vue';
import { TreeV2, type TreeV2Instance } from '../../index';
const tree = ref<TreeV2Instance>();
const query = ref('');
const data = [
  {
    id: 1,
    label: '研发中心',
    children: [
      { id: 2, label: '前端组' },
      { id: 3, label: '后端组' }
    ]
  },
  { id: 4, label: '产品中心' }
];
const filter = (value: string, node: Record<string, unknown>) => String(node.label).includes(value);
const icon = () => h('span', { 'aria-hidden': 'true' }, '▸');
</script>
<template>
  <div>
    <label>
      过滤节点
      <input v-model="query" @input="tree?.filter(query)" />
    </label>
    <TreeV2
      ref="tree"
      :data="data"
      :height="220"
      :default-expanded-keys="[1]"
      :filter-method="filter"
      :icon="icon"
      :props="{ class: 'custom-tree-node' }"
      highlight-current>
      <template #default="{ node, data: item }">
        <span class="node-content">
          {{ item.label }}
          <small>第 {{ node.level }} 级</small>
        </span>
      </template>
    </TreeV2>
  </div>
</template>
<style scoped>
.node-content {
  color: #409eff;
}
.node-content small {
  margin-left: 12px;
  color: #909399;
}
:deep(.custom-tree-node) {
  border-bottom: 1px dashed #ebeef5;
}
</style>
