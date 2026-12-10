<script setup lang="ts">
import { ref } from 'vue';
import { Button, Table, type TableColumn, type TableInstance } from '../../index';
const table = ref<TableInstance>();
const current = ref('未选择');
const data = [
  { id: 1, name: '陈晨', department: '研发', amount: 120 },
  { id: 2, name: '林沐', department: '产品', amount: 180 },
  { id: 3, name: '周远', department: '研发', amount: 240 }
];
const columns: TableColumn[] = [
  { key: 'name', title: '姓名' },
  {
    key: 'department',
    title: '部门',
    filters: [
      { text: '研发', value: '研发' },
      { text: '产品', value: '产品' }
    ],
    filterMethod: (value, row) => row.department === value
  },
  { key: 'amount', title: '金额' }
];
function onCurrent(row: object | null) {
  current.value = row ? (row as (typeof data)[number]).name : '未选择';
}
</script>
<template>
  <div>
    <p role="status">当前行：{{ current }}</p>
    <Button @click="table?.setCurrentRow()">清空当前行</Button>
    <Table
      ref="table"
      :data="data"
      :columns="columns"
      stripe
      border
      show-summary
      sum-text="合计"
      highlight-current-row
      @current-change="onCurrent" />
  </div>
</template>
