<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { TreeSelect, Switch } from '../../index';
const values = ref<(string | number)[]>([]);
const strict = ref(false);
const lazyValue = ref<string | number | null>(null);
const data = [
  {
    id: 1,
    name: '研发中心',
    nodes: [
      { id: 2, name: '前端组' },
      { id: 3, name: '后端组', locked: true }
    ]
  },
  { id: 4, name: '设计中心' }
];
const mapping = { label: 'name', children: 'nodes', disabled: 'locked', isLeaf: 'leaf' };
const timers: ReturnType<typeof setTimeout>[] = [];
const load: NonNullable<InstanceType<typeof TreeSelect>['$props']['load']> = (node, resolve) => {
  timers.push(
    setTimeout(
      () =>
        resolve(
          node.level === 0 ? [{ id: 10, name: '异步部门', leaf: false }] : [{ id: 11, name: '异步成员', leaf: true }]
        ),
      350
    )
  );
};
onBeforeUnmount(() => timers.forEach(clearTimeout));
</script>

<template>
  <div style="display: grid; gap: 16px; max-width: 720px">
    <section>
      <h4>多选与 node-key 字段映射</h4>
      <label>
        父子独立勾选（任意层选择）
        <Switch v-model="strict" />
      </label>
      <TreeSelect
        v-model="values"
        :data="data"
        node-key="id"
        :props="mapping"
        multiple
        :check-strictly="strict"
        default-expand-all
        filterable
        clearable>
        <template #default="{ data: item }">
          <strong>{{ item.name }}</strong>
        </template>
        <template #header>后端组已禁用</template>
      </TreeSelect>
      <p role="status">节点 ID：{{ values.join('、') || '未选择' }}</p>
    </section>
    <section>
      <h4>懒加载：展开异步部门</h4>
      <TreeSelect v-model="lazyValue" node-key="id" :props="mapping" lazy :load="load" clearable />
      <p>{{ lazyValue || '未选择' }}</p>
    </section>
  </div>
</template>
