import { mount } from '@vue/test-utils';
import { h, ref } from 'vue';
import { expect, test, vi } from 'vitest';
import Form from '../index';
import FormItem from '../../form-item';
import type { FormItemInstance } from '../types';

test.each([{ prop: undefined }, { prop: '' }, { prop: [] }])('空 prop=$prop 时 validate 返回 false 且不调用回调或设置错误', async ({ prop }) => {
  const itemRef = ref<FormItemInstance>();
  const wrapper = mount(Form, {
    props: { model: {} },
    slots: { default: () => h(FormItem, { ref: itemRef, prop, rules: { required: true, message: '必填' } }) }
  });
  try {
    const callback = vi.fn();
    await expect(itemRef.value!.validate('submit')).resolves.toBe(false);
    await expect(itemRef.value!.validate('submit', callback)).resolves.toBe(false);
    expect(callback).not.toHaveBeenCalled();
    expect(wrapper.emitted('validate')).toBeUndefined();
    expect(itemRef.value!.validateState).toBe('');
    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
  } finally {
    wrapper.unmount();
  }
});

test.each([{ trigger: 'submit' }, { trigger: ['blur', 'submit'] }])('自定义触发器 $trigger 按匹配决定拒绝或回调失败', async ({ trigger }) => {
  const itemRef = ref<FormItemInstance>();
  const wrapper = mount(Form, {
    props: { model: { name: '' } },
    slots: { default: () => h(FormItem, {
      ref: itemRef, prop: 'name', rules: { required: true, message: '姓名必填', trigger }
    }) }
  });
  try {
    const item = itemRef.value!;
    const callback = vi.fn();
    await expect(item.validate('change', callback)).resolves.toBe(true);
    expect(callback.mock.calls).toEqual([[true]]);
    expect(item.validateState).toBe('');
    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
    expect(wrapper.emitted('validate')).toBeUndefined();
    const errors = { name: [expect.objectContaining({ message: '姓名必填', field: 'name' })] };
    await expect(item.validate('submit')).rejects.toEqual(errors);
    expect(wrapper.emitted('validate')).toEqual([['name', false, '姓名必填']]);
    expect(item.validateState).toBe('error');
    expect(wrapper.get('[role="alert"]').text()).toBe('姓名必填');
    callback.mockClear();
    await expect(item.validate('submit', callback)).resolves.toBe(false);
    expect(callback.mock.calls).toEqual([[false, errors]]);
    expect(wrapper.emitted('validate')).toEqual([['name', false, '姓名必填'], ['name', false, '姓名必填']]);
    const message = item.validateMessage;
    callback.mockClear();
    await expect(item.validate('change', callback)).resolves.toBe(true);
    expect(callback.mock.calls).toEqual([[true]]);
    expect(item.validateState).toBe('error');
    expect(item.validateMessage).toBe(message);
    expect(wrapper.emitted('validate')).toEqual([['name', false, '姓名必填'], ['name', false, '姓名必填']]);
    expect(wrapper.get('[role="alert"]').text()).toBe('姓名必填');
  } finally {
    wrapper.unmount();
  }
});

test('FormItem.validate 无回调时按字段拒绝失败结果', async () => {
  const itemRef = ref<FormItemInstance>();
  const wrapper = mount(Form, {
    props: { model: { name: '' } },
    slots: { default: () => h(FormItem, { ref: itemRef, prop: 'name', rules: { required: true, message: '姓名必填' } }) }
  });
  try {
    const item = itemRef.value!;
    await expect(item.validate('blur')).rejects.toMatchObject({ name: [{ message: '姓名必填', field: 'name' }] });
    expect(item.validateState).toBe('error');
    expect(wrapper.get('[role="alert"]').text()).toBe('姓名必填');
  } finally {
    wrapper.unmount();
  }
});

test.each(['', 'Ada'])('FormItem.validate 回调报告值 %s 的结果并 resolve', async (name) => {
  const itemRef = ref<FormItemInstance>();
  const wrapper = mount(Form, {
    props: { model: { name } },
    slots: { default: () => h(FormItem, { ref: itemRef, prop: 'name', rules: { required: true, message: '姓名必填' } }) }
  });
  try {
    const item = itemRef.value!;
    const callback = vi.fn();
    await expect(item.validate('blur', callback)).resolves.toBe(!!name);
    if (name) expect(callback).toHaveBeenCalledWith(true);
    else expect(callback).toHaveBeenCalledWith(false, { name: [expect.objectContaining({ message: '姓名必填', field: 'name' })] });
    expect(callback).toHaveBeenCalledTimes(1);
  } finally {
    wrapper.unmount();
  }
});

test.each([false, true])('FormItem.validate 嵌套规则保留子字段错误映射（回调=%s）', async (withCallback) => {
  const itemRef = ref<FormItemInstance>();
  const wrapper = mount(Form, {
    props: { model: { profile: { name: '' } } },
    slots: { default: () => h(FormItem, {
      ref: itemRef, prop: 'profile',
      rules: { type: 'object', fields: { name: { required: true, message: '姓名必填' } } }
    }) }
  });
  try {
    const errors = { 'profile.name': [expect.objectContaining({ field: 'profile.name', message: '姓名必填' })] };
    if (withCallback) {
      const callback = vi.fn();
      await expect(itemRef.value!.validate('', callback)).resolves.toBe(false);
      expect(callback).toHaveBeenCalledWith(false, errors);
    } else {
      await expect(itemRef.value!.validate('')).rejects.toEqual(errors);
    }
  } finally {
    wrapper.unmount();
  }
});

test('FormItem.validate 无规则返回 false，触发器无匹配规则返回 true', async () => {
  const itemRef = ref<FormItemInstance>();
  const wrapper = mount(Form, {
    props: { model: { name: '' } },
    slots: { default: () => h(FormItem, { ref: itemRef, prop: 'name' }) }
  });
  try {
    const item = itemRef.value!;
    const callback = vi.fn();
    await expect(item.validate('blur', callback)).resolves.toBe(false);
    expect(callback.mock.calls).toEqual([[false]]);
    await expect(item.validate('blur')).resolves.toBe(false);
    expect(wrapper.emitted('validate')).toBeUndefined();
    expect(item.validateState).toBe('');
    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
    await wrapper.setProps({ rules: { name: { required: true, trigger: 'change' } } });
    await expect(item.validate('blur', callback)).resolves.toBe(true);
    expect(callback).toHaveBeenLastCalledWith(true);
  } finally {
    wrapper.unmount();
  }
});
