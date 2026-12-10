<script setup lang="ts">
import { onBeforeUnmount, reactive, ref } from 'vue';
import { Button, Form, FormItem, Mention } from '../../index';
import type { FormInstance } from '../../index';
const model = reactive({ message: '' });
const form = ref<FormInstance>();
const result = ref('尚未校验');
const removed = ref('');
const loading = ref(false);
const source = [
  { id: 'alice', name: 'Alice · 产品' },
  { id: 'bob', name: 'Bob · 研发' }
];
const options = ref(source);
let timer: ReturnType<typeof setTimeout> | undefined;
const search = (query: string) => {
  clearTimeout(timer);
  loading.value = true;
  timer = setTimeout(() => {
    options.value = source.filter((item) => item.id.includes(query.toLowerCase()));
    loading.value = false;
  }, 350);
};
onBeforeUnmount(() => clearTimeout(timer));
const validate = async () => {
  result.value = (await form.value?.validate(() => undefined)) ? '校验通过' : '请输入消息';
};
</script>

<template>
  <div style="display: grid; gap: 16px; max-width: 720px">
    <section>
      <h4>输入 @ 或 # 触发远程候选，退格整体删除提及</h4>
      <Form ref="form" :model="model" :rules="{ message: [{ required: true, message: '请输入消息' }] }">
        <FormItem label="消息" prop="message">
          <Mention
            v-model="model.message"
            type="textarea"
            :rows="3"
            :prefix="['@', '#']"
            :options="options"
            :props="{ value: 'id', label: 'name' }"
            :filter-option="false"
            :loading="loading"
            whole
            @search="search"
            @whole-remove="removed = $event">
            <template #label="{ item }">
              <strong>{{ item.name }}</strong>
              （{{ item.id }}）
            </template>
            <template #loading>正在搜索成员…</template>
          </Mention>
        </FormItem>
        <Button @click="validate">校验消息</Button>
      </Form>
      <p role="status">{{ result }}；最近删除：{{ removed || '无' }}</p>
      <p>消息：{{ model.message }}</p>
    </section>
  </div>
</template>
