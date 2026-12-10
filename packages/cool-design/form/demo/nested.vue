<template>
  <Form ref="form" :model="model" :rules="rules" style="max-width: 480px">
    <FormItem label="联系人" prop="user.name">
      <Input v-model="model.user.name" placeholder="请输入联系人" />
    </FormItem>
    <Button type="primary" @click="validate">校验嵌套字段</Button>
    <p role="status">{{ result }}</p>
  </Form>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import { Button, Form, FormItem, Input } from '../../index';
const model = reactive({ user: { name: '' } });
const rules = { 'user.name': [{ required: true, message: '请输入联系人' }] };
const form = ref<import('../types').FormInstance>();
const result = ref('尚未校验');
const validate = async () => {
  const valid = await form.value?.validate(() => undefined);
  result.value = valid ? '校验通过' : '请修正联系人';
};
</script>
