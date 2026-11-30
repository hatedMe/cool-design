import { mount } from '@vue/test-utils';
import { h, reactive, ref } from 'vue';
import { expect, test } from 'vitest';
import Form from '..';
import FormItem from '../../form-item';

test('required 生成必填规则，并允许显式 false 覆盖规则和动态更新', async () => {
  const required = ref<boolean | undefined>(true);
  const wrapper = mount(Form, {
    props: { model: { name: '' }, rules: { name: [{ required: true, message: '必填' }] } },
    slots: { default: () => h(FormItem, { prop: 'name', label: '姓名', required: required.value }) }
  });
  await expect(wrapper.vm.validate()).rejects.toMatchObject({ name: [{ message: '必填' }] });
  required.value = false;
  await wrapper.vm.$nextTick();
  await expect(wrapper.vm.validate()).resolves.toBe(true);
  expect(wrapper.find('.i-form-item__required').exists()).toBe(false);
  required.value = undefined;
  await wrapper.vm.$nextTick();
  expect(wrapper.find('.i-form-item__required').exists()).toBe(true);
  await expect(wrapper.vm.validate()).rejects.toHaveProperty('name');
  wrapper.unmount();
});

test('只有 FormItem required 也校验空字段', async () => {
  const wrapper = mount(Form, {
    props: { model: { name: '' } },
    slots: { default: () => h(FormItem, { prop: 'name', required: true }) }
  });
  await expect(wrapper.vm.validate()).rejects.toHaveProperty('name');
  wrapper.unmount();
});

test('Form 字段接受单条规则对象', async () => {
  const wrapper = mount(Form, {
    props: { model: { name: '' }, rules: { name: { required: true, message: '必填' } } },
    slots: { default: () => h(FormItem, { prop: 'name' }) }
  });
  await expect(wrapper.vm.validate()).rejects.toMatchObject({ name: [{ message: '必填' }] });
  wrapper.unmount();
});

test('局部规则与表单规则累积，局部通过后仍执行全局约束', async () => {
  const model = reactive({ name: '' });
  const wrapper = mount(Form, {
    props: { model, rules: { name: [{ required: true, message: '必填' }] } },
    slots: { default: () => h(FormItem, { prop: 'name', rules: { min: 3, message: '至少三字' } }) }
  });
  await expect(wrapper.vm.validate()).rejects.toMatchObject({ name: [{ message: '必填' }] });
  model.name = 'a';
  await expect(wrapper.vm.validate()).rejects.toMatchObject({ name: [{ message: '至少三字' }] });
  model.name = 'abc';
  await expect(wrapper.vm.validate()).resolves.toBe(true);
  wrapper.unmount();
});
