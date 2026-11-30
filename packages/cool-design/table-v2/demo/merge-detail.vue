<script setup lang="ts">
import { cloneVNode, computed, h, ref, type VNode } from 'vue';
import { Button, TableV2, type TableV2Column, type TableV2RowSlotParams } from '../../index';
const columns: TableV2Column[] = [
  { key: 'group', dataKey: 'group', title: '部门', width: 120 },
  { key: 'name', dataKey: 'name', title: '姓名', width: 180 },
  { key: 'role', dataKey: 'role', title: '岗位', width: 180 }
];
const merged = [
  { id: 1, group: '研发（跨两行）', name: '陈晨', role: '前端' },
  { id: 2, group: '研发', name: '林沐', role: '后端' },
  { id: 3, group: '跨列公告：本周五进行研发分享', name: '', role: '' }
];
function MergedRow(props: { cells: VNode[]; rowIndex: number }) {
  if (props.rowIndex === 2)
    return [cloneVNode(props.cells[0], { style: { width: '480px', flex: '0 0 480px' }, 'aria-colspan': 3 })];
  if (props.rowIndex === 0)
    return [
      cloneVNode(props.cells[0], {
        style: { height: '100px', zIndex: 2, background: 'var(--i-bg, #fff)', alignSelf: 'flex-start' },
        'aria-rowspan': 2
      }),
      ...props.cells.slice(1)
    ];
  return [cloneVNode(props.cells[0], { style: { visibility: 'hidden' } }), ...props.cells.slice(1)];
}
MergedRow.props = ['cells', 'rowIndex'];
const expanded = ref(false);
const data = computed(() =>
  expanded.value
    ? [
        { id: 10, group: '产品', name: '周远', role: '设计师' },
        { id: 'detail', detail: '周远：负责产品体验设计，入职日期 2026-01-01。' }
      ]
    : [{ id: 10, group: '产品', name: '周远', role: '设计师' }]
);
const rowHeight = ({ rowData }: { rowData: object }) => ('detail' in rowData ? 90 : 50);
function DetailRow({ rowData, cells }: TableV2RowSlotParams) {
  return 'detail' in rowData
    ? [h('div', { style: { padding: '16px', width: '100%' } }, String(rowData.detail))]
    : cells;
}
</script>
<template>
  <div>
    <h4>跨行与跨列</h4>
    <TableV2 :columns="columns" :data="merged" :height="230" fixed>
      <template #row="{ cells, rowIndex }"><MergedRow :cells="cells" :row-index="rowIndex" /></template>
    </TableV2>
    <h4>详情行</h4>
    <Button @click="expanded = !expanded">{{ expanded ? '收起详情' : '展开详情' }}</Button>
    <TableV2 :columns="columns" :data="data" :row-height="rowHeight" :height="230">
      <template #row="scope"><DetailRow v-bind="scope" /></template>
    </TableV2>
  </div>
</template>
