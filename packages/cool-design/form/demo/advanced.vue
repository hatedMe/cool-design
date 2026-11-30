<script setup lang="ts">
import { reactive, ref } from 'vue';
import { Button, Form, FormItem, Input, InputNumber, RadioGroup, RadioButton } from '../../index';
import type { FormInstance } from '../../index';
const form = ref<FormInstance>();
const size = ref<'small' | 'default' | 'large'>('default');
const result = ref('尚未校验');
let nextId = 1;
const model = reactive({
  age: null as number | null,
  people: [{ id: 0, name: '' }],
  address: { city: '', street: '' }
});
const validate = async () => {
  result.value = (await form.value?.validate(() => undefined)) ? '校验通过' : '请修正表单';
};
</script>

<template>
  <div style="display: grid; gap: 16px; max-width: 720px">
    <section>
      <h4>切换整个表单尺寸</h4>
      <RadioGroup v-model="size">
        <RadioButton value="small">小</RadioButton>
        <RadioButton value="default">默认</RadioButton>
        <RadioButton value="large">大</RadioButton>
      </RadioGroup>
    </section>
    <Form ref="form" :model="model" :size="size" label-width="100px">
      <FormItem
        label="年龄"
        prop="age"
        :rules="[{ required: true, type: 'number', min: 18, max: 100, message: '年龄须为 18 至 100 的数字' }]">
        <InputNumber v-model="model.age" :min="0" :max="120" />
      </FormItem>
      <section>
        <h4>动态联系人（新增字段也参与校验）</h4>
        <FormItem
          v-for="(person, index) in model.people"
          :key="person.id"
          :label="`联系人 ${index + 1}`"
          :prop="`people.${index}.name`"
          :rules="[{ required: true, message: '请输入联系人姓名' }]">
          <Input v-model="person.name" />
          <Button @click="model.people.splice(index, 1)">删除联系人 {{ index + 1 }}</Button>
        </FormItem>
        <Button @click="model.people.push({ id: nextId++, name: '' })">新增联系人</Button>
      </section>
      <FormItem label="详细地址">
        <fieldset style="border: 0; padding: 0; margin: 0">
          <legend>收件地址（选填）</legend>
          <label>
            城市
            <Input v-model="model.address.city" aria-label="收件城市" />
          </label>
          <label>
            街道
            <Input v-model="model.address.street" aria-label="收件街道" />
          </label>
        </fieldset>
      </FormItem>
      <Button type="primary" @click="validate">校验全部字段</Button>
      <p role="status">{{ result }}</p>
    </Form>
  </div>
</template>
