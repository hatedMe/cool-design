<script setup lang="ts">
import { computed, h, ref } from 'vue';
import { Button, TableV2, type TableV2Column } from '../../index';
interface User {
  id: number;
  name: string;
}
const data = ref<User[]>([
  { id: 1, name: '陈晨' },
  { id: 2, name: '林沐' },
  { id: 3, name: '周远' }
]);
const query = ref('');
const selected = ref<number[]>([]);
const loading = ref(false);
const filter = (row: object) => (row as User).name.includes(query.value);
const visibleCount = computed(() => data.value.filter(filter).length);
const columns: TableV2Column[] = [
  {
    key: 'selection',
    width: 90,
    title: '勾选',
    cellRenderer: ({ rowData }) => {
      const user = rowData as User;
      return h('input', {
        type: 'checkbox',
        'aria-label': `选择${user.id}`,
        checked: selected.value.includes(user.id),
        onChange: (event: Event) => {
          selected.value = (event.target as HTMLInputElement).checked
            ? [...selected.value, user.id]
            : selected.value.filter((id) => id !== user.id);
        }
      });
    }
  },
  { key: 'id', dataKey: 'id', title: '编号', width: 100 },
  {
    key: 'name',
    title: '姓名（直接编辑）',
    width: 230,
    cellRenderer: ({ rowData }) => {
      const user = rowData as User;
      return h('input', {
        value: user.name,
        'aria-label': `编辑姓名${user.id}`,
        onInput: (event: Event) => {
          user.name = (event.target as HTMLInputElement).value;
        }
      });
    }
  }
];
</script>
<template>
  <div>
    <label>
      按姓名筛选
      <input v-model="query" placeholder="输入不存在的姓名查看空态" />
    </label>
    <Button @click="loading = !loading">{{ loading ? '结束加载' : '显示加载' }}</Button>
    <p role="status">已勾选 {{ selected.length }} 项</p>
    <TableV2 :columns="columns" :data="data" :filter="filter" :height="260" :footer-height="40">
      <template #empty><p>没有匹配的用户，请清空筛选条件。</p></template>
      <template #footer>
        <p>当前显示 {{ visibleCount }} / {{ data.length }} 位用户</p>
      </template>
      <template v-if="loading" #overlay><div class="demo-overlay" role="status">正在加载用户…</div></template>
    </TableV2>
  </div>
</template>
<style scoped>
.demo-overlay {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  background: rgb(255 255 255 / 85%);
}
</style>
