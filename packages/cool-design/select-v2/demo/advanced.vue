<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { Button, SelectV2, Switch } from '../../index';
const remoteValue = ref('');
const options = ref<{ value: string; label: string }[]>([]);
const loading = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;
const search = (query: string) => {
  clearTimeout(timer);
  loading.value = true;
  timer = setTimeout(() => {
    options.value = ['上海', '北京', '杭州']
      .filter((label) => label.includes(query))
      .map((label) => ({ value: label, label }));
    loading.value = false;
  }, 400);
};
onBeforeUnmount(() => clearTimeout(timer));
const tags = ref(['Vue', 'Vite', 'TypeScript']);
const disabled = ref(false);
const base = ['Vue', 'Vite', 'TypeScript'].map((label) => ({ value: label, label }));
const objectValue = ref<unknown>({ id: 1 });
const objects = [
  { value: { id: 1 }, label: '研发' },
  { value: { id: 2 }, label: '设计' }
];
const empty = ref<unknown>('');
</script>

<template>
  <div style="display: grid; gap: 16px; max-width: 720px">
    <section>
      <h4>远程搜索：输入城市名，模拟 400ms 加载</h4>
      <SelectV2
        v-model="remoteValue"
        :options="options"
        filterable
        remote
        :remote-method="search"
        :loading="loading"
        clearable>
        <template #header>城市搜索</template>
        <template #loading>正在检索城市…</template>
        <template #default="{ item }">
          <strong>{{ item.label }}</strong>
        </template>
        <template #footer><Button @click="search('')">加载全部城市</Button></template>
      </SelectV2>
      <p>{{ remoteValue || '尚未选择' }}</p>
    </section>
    <section>
      <h4>创建标签、折叠与禁用</h4>
      <label>
        禁用
        <Switch v-model="disabled" />
      </label>
      <SelectV2
        v-model="tags"
        :options="base"
        multiple
        filterable
        allow-create
        collapse-tags
        collapse-tags-tooltip
        :disabled="disabled"
        clearable>
        <template #label="{ label }">#{{ label }}</template>
      </SelectV2>
      <p>{{ tags.join('、') }}</p>
    </section>
    <section>
      <h4>自定义整组标签</h4>
      <SelectV2 v-model="tags" :options="base" multiple>
        <template #tag="{ data, deleteTag }">
          <Button v-for="item in data" :key="String(item.value)" @click.stop="deleteTag($event, item)">
            {{ item.label }} ×
          </Button>
        </template>
      </SelectV2>
    </section>
    <section>
      <h4>对象值</h4>
      <SelectV2 v-model="objectValue" :options="objects" value-key="id" clearable />
      <pre>{{ JSON.stringify(objectValue) }}</pre>
    </section>
    <section>
      <h4>空字符串有效，清空返回 null</h4>
      <SelectV2
        v-model="empty"
        :options="[
          { value: '', label: '不限' },
          { value: 'Vue', label: 'Vue' }
        ]"
        :empty-values="[null, undefined]"
        :value-on-clear="() => null"
        clearable />
      <p role="status">{{ JSON.stringify(empty) }}</p>
    </section>
  </div>
</template>
