import '../../config-provider/__test__/with-zh-cn';
import { mount } from '@vue/test-utils';
import { expect, test } from 'vitest';
import InputNumber from '..';

test.each([[20, 10], [-5, 0]])('初始化越界值 %s 显示并回写边界 %s', (modelValue, expected) => {
  const wrapper = mount(InputNumber, { props: { modelValue, min: 0, max: 10 } });
  try {
    expect(wrapper.get('input').element.value).toBe(String(expected));
    expect(wrapper.emitted('update:modelValue')).toEqual([[expected]]);
    expect(wrapper.emitted('change')).toBeUndefined();
  } finally {
    wrapper.unmount();
  }
});

test('外部动态越界值被裁剪且增减基于显示边界', async () => {
  const wrapper = mount(InputNumber, { props: { modelValue: 5, min: 0, max: 10 } });
  try {
    await wrapper.setProps({ modelValue: 20 });
    expect(wrapper.get('input').element.value).toBe('10');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([10]);
    expect(wrapper.emitted('change')).toBeUndefined();
    await wrapper.get('.i-input-number__decrease').trigger('click');
    expect(wrapper.emitted('change')?.at(-1)).toEqual([9, 10]);
    await wrapper.setProps({ modelValue: -5 });
    expect(wrapper.get('input').element.value).toBe('0');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([0]);
    await wrapper.get('.i-input-number__increase').trigger('click');
    expect(wrapper.emitted('change')?.at(-1)).toEqual([1, 0]);
  } finally {
    wrapper.unmount();
  }
});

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
