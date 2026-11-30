<script setup lang="ts">
import { Table } from '../../index';
const columns = [
  { key: 'department', title: '部门' },
  { key: 'name', title: '姓名' }
];
const data = [
  { id: 1, department: '研发', name: '陈晨' },
  { id: 2, department: '研发', name: '林沐' },
  { id: 3, department: '产品', name: '周远' }
];
const spanMethod = ({
  rowIndex,
  columnIndex
}: {
  rowIndex: number;
  columnIndex: number;
}): [number, number] | undefined => {
  if (columnIndex === 0 && rowIndex < 2) return rowIndex === 0 ? [2, 1] : [0, 0];
};
const treeData = [
  {
    id: 10,
    department: '产品中心',
    name: '已有子节点',
    children: [{ id: 11, department: '设计组', name: '设计成员' }]
  },
  { id: 20, department: '研发中心', name: '展开以加载', hasChildren: true }
];
const load = (_row: object, _node: { level: number }, resolve: (children: object[]) => void) => {
  resolve([
    { id: 21, department: '前端组', name: '动态成员' },
    { id: 22, department: '后端组', name: '动态成员' }
  ]);
};
</script>
<template>
  <div>
    <h4>相邻行合并</h4>
    <Table :data="data" :columns="columns" :span-method="spanMethod" border />
    <h4>树形与懒加载</h4>
    <Table :data="treeData" :columns="columns" row-key="id" lazy :load="load" border />
  </div>
</template>
