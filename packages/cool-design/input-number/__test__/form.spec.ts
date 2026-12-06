import { flushPromises, mount } from '@vue/test-utils';
import { h, reactive } from 'vue';
import { expect, test } from 'vitest';
import Form from '../../form';
import type { FormInstance } from '../../form';
import FormItem from '../../form-item';
import InputNumber from '..';

test('InputNumber 接入表单校验，变更后触发 change 校验', async () => {
  const model = reactive<{ count: number | null }>({ count: null });
  const wrapper = mount(Form, {
    props: { model, rules: { count: [{ required: true, type: 'number', message: '数量必填' }] } },
    slots: {
      default: () =>
        h(
          FormItem,
          { prop: 'count', label: '数量' },
          () => h(InputNumber, { modelValue: model.count, 'onUpdate:modelValue': (v: number | null) => (model.count = v) })
        )
    }
  });
  const form = wrapper.vm as unknown as FormInstance;
  await expect(form.validate()).rejects.toMatchObject({ count: [{ message: '数量必填', field: 'count' }] });
  await flushPromises();
  expect(wrapper.text()).toContain('数量必填');

  await wrapper.find('button.i-input-number__increase').trigger('click');
  await flushPromises();
  expect(model.count).toBe(1);
  expect(wrapper.text()).not.toContain('数量必填');
});

test.each([true, false])('InputNumber 未改变值失焦遵循 validateEvent=%s 的 blur 校验', async (validateEvent) => {
  const wrapper = mount(Form, {
    props: {
      model: { count: 0 },
      rules: { count: [{ type: 'number', min: 1, message: '数量至少为1', trigger: 'blur' }] }
    },
    slots: { default: () => h(FormItem, { prop: 'count' }, () =>
      h(InputNumber, { modelValue: 0, validateEvent })) }
  });
  try {
    await wrapper.get('input').trigger('focus');
    await wrapper.get('input').trigger('blur');
    await flushPromises();
    expect(wrapper.find('[role="alert"]').exists()).toBe(validateEvent);
    if (validateEvent) {
      expect(wrapper.get('[role="alert"]').text()).toBe('数量至少为1');
      expect(wrapper.emitted('validate')?.at(-1)).toEqual(['count', false, '数量至少为1']);
    } else {
      expect(wrapper.emitted('validate')).toBeUndefined();
    }
    expect(wrapper.getComponent(InputNumber).emitted('change')).toBeUndefined();
  } finally {
    wrapper.unmount();
  }
});

test('InputNumber 按 Enter 提交但未失焦时不触发 blur 校验', async () => {
  const wrapper = mount(Form, {
    attachTo: document.body,
    props: {
      model: { count: 0 },
      rules: { count: [{ type: 'number', min: 1, message: '数量至少为1', trigger: 'blur' }] }
    },
    slots: { default: () => h(FormItem, { prop: 'count' }, () => h(InputNumber, { modelValue: 0 })) }
  });
  try {
    const input = wrapper.get('input');
    input.element.focus();
    await input.trigger('keydown', { key: 'Enter' });
    await flushPromises();
    expect(document.activeElement).toBe(input.element);
    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
    expect(wrapper.emitted('validate')).toBeUndefined();
    await input.trigger('blur');
    await flushPromises();
    expect(wrapper.get('[role="alert"]').text()).toBe('数量至少为1');
  } finally {
    wrapper.unmount();
  }
});

test('InputNumber validateEvent=false 不触发表单校验', async () => {
  const model = reactive<{ count: number | null }>({ count: null });
  const wrapper = mount(Form, {
    props: { model, rules: { count: [{ required: true, type: 'number', message: '数量必填' }] } },
    slots: {
      default: () =>
        h(
          FormItem,
          { prop: 'count', label: '数量' },
          () =>
            h(InputNumber, {
              modelValue: model.count,
              validateEvent: false,
              'onUpdate:modelValue': (v: number | null) => (model.count = v)
            })
        )
    }
  });
  await wrapper.find('button.i-input-number__increase').trigger('click');
  await flushPromises();
  expect(model.count).toBe(1);
  expect(wrapper.text()).not.toContain('数量必填');
});
