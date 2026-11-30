import '../../config-provider/__test__/with-zh-cn';
import { mount } from '@vue/test-utils';
import { expect, test } from 'vitest';
import InputNumber from '..';

test('未指定精度时保留手动输入的小数', async () => {
  const wrapper = mount(InputNumber, { props: { modelValue: 0 } });
  await wrapper.get('input').trigger('focus');
  await wrapper.get('input').setValue('1.25');
  await wrapper.get('input').trigger('blur');
  expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([1.25]);
  wrapper.unmount();
});

test('增减运算保留 modelValue 的小数位并避免浮点误差', async () => {
  const wrapper = mount(InputNumber, { props: { modelValue: 1.25 } });
  await wrapper.get('.i-input-number__increase').trigger('click');
  expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([2.25]);
  await wrapper.setProps({ modelValue: 0.2, step: 0.1 });
  await wrapper.get('.i-input-number__increase').trigger('click');
  expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([0.3]);
  wrapper.unmount();
});

test('严格步长以零为基准，归一化后仍遵守上下限', async () => {
  const wrapper = mount(InputNumber, { props: { modelValue: 3, min: 3, max: 15, step: 4, stepStrictly: true } });
  await wrapper.get('input').setValue('8');
  await wrapper.get('input').trigger('blur');
  expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([8]);
  await wrapper.get('input').setValue('100');
  await wrapper.get('input').trigger('blur');
  expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([15]);
  wrapper.unmount();
});

test('严格小数步长不会向模型写入浮点尾数', async () => {
  const wrapper = mount(InputNumber, { props: { modelValue: 0, step: 0.1, stepStrictly: true } });
  await wrapper.get('input').setValue('0.26');
  expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([0.3]);
  wrapper.unmount();
});
