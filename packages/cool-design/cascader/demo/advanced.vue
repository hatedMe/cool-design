<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { Button, Cascader, Switch } from '../../index';
import type { CascaderModelValue, CascaderPropsMapping } from '../../index';
const value = ref<CascaderModelValue>(null);
const multiple = ref<CascaderModelValue>([]);
const lazyValue = ref<CascaderModelValue>(null);
const virtualValue = ref<CascaderModelValue>(null);
const parentStrategy = ref(false);
const options = [
  {
    value: 'east',
    label: '华东',
    children: [
      { value: 'shanghai', label: '上海' },
      { value: 'hangzhou', label: '杭州', disabled: true }
    ]
  },
  { value: 'north', label: '华北', children: [{ value: 'beijing', label: '北京' }] }
];
const many = Array.from({ length: 500 }, (_, i) => ({ value: i, label: `节点 ${i}` }));
const timers: ReturnType<typeof setTimeout>[] = [];
const load: NonNullable<CascaderPropsMapping['lazyLoad']> = (node, resolve) => {
  timers.push(
    setTimeout(
      () =>
        resolve(
          node.level === 0
            ? [{ value: 'root', label: '异步地区', leaf: false }]
            : [{ value: `${node.value}-city`, label: '异步城市', leaf: true }]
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
      <h4>任意层选择与禁用节点（杭州不可选）</h4>
      <Cascader v-model="value" :options="options" :props="{ checkStrictly: true }" clearable>
        <template #default="{ data }">
          <strong>{{ data.label }}</strong>
        </template>
        <template #header>可直接选择华东或华北</template>
        <template #footer><Button @click="value = null">清空选择</Button></template>
      </Cascader>
      <p>{{ JSON.stringify(value) }}</p>
    </section>
    <section>
      <h4>多选与父/子节点展示策略</h4>
      <label>
        只展示父节点
        <Switch v-model="parentStrategy" />
      </label>
      <Cascader
        v-model="multiple"
        :options="options"
        multiple
        :show-checked-strategy="parentStrategy ? 'parent' : 'child'">
        <template #tag="{ data, deleteTag }">
          <Button v-for="tag in data" :key="tag.key" @click.stop="deleteTag(tag)">{{ tag.text }} ×</Button>
        </template>
      </Cascader>
      <p>{{ JSON.stringify(multiple) }}</p>
    </section>
    <section>
      <h4>懒加载（展开后等待 350ms）</h4>
      <Cascader v-model="lazyValue" :props="{ lazy: true, lazyLoad: load }" />
      <p>{{ JSON.stringify(lazyValue) }}</p>
    </section>
    <section>
      <h4>500 个节点虚拟滚动</h4>
      <Cascader v-model="virtualValue" :options="many" virtual-scroll :height="180" :item-size="34" filterable />
      <p role="status">{{ JSON.stringify(virtualValue) }}</p>
    </section>
  </div>
</template>
