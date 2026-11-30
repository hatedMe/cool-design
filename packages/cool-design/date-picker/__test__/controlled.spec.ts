import { flushPromises, mount } from '@vue/test-utils';
import { h, reactive } from 'vue';
import { expect, test, vi } from 'vitest';
import DatePicker from '../date-picker';
import type { DateModelValue } from '../date';
import Form from '../../form';
import FormItem from '../../form-item';
import DatePickerPanel from '../../date-picker-panel';

test.each(['datetime', 'dates'] as const)('%s 输入框 Enter 关闭只触发一次 change 和 change 校验', async (type) => {
  const model = reactive<{ date: DateModelValue }>({ date: null });
  const validator = vi.fn((_rule: unknown, _value: unknown, callback: () => void) => callback());
  const wrapper = mount(Form, {
    props: { model, rules: { date: [{ validator, trigger: 'change' }] } },
    slots: { default: () => h(FormItem, { prop: 'date' }, () => h(DatePicker, {
      type, teleported: false, modelValue: model.date, defaultValue: new Date(2026, 10, 4),
      'onUpdate:modelValue': (value: DateModelValue) => { model.date = value; }
    })) }
  });
  const picker = wrapper.getComponent(DatePicker);
  await picker.get('input').trigger('click');
  await picker.get('[data-value="2026-11-06"]').trigger('click');
  expect(validator).not.toHaveBeenCalled();
  await picker.get('input').trigger('keydown', { key: 'Enter' });
  await flushPromises();
  expect(picker.find('.i-date-picker__dropdown').exists()).toBe(false);
  expect(picker.emitted('change')).toEqual([[model.date]]);
  expect(validator).toHaveBeenCalledTimes(1);
  await picker.get('input').trigger('keydown', { key: 'Escape' });
  await flushPromises();
  expect(picker.emitted('change')).toHaveLength(1);
  expect(validator).toHaveBeenCalledTimes(1);
  wrapper.unmount();
});

test.each([false, true])('日期时间键盘移动后修改时间保留新日期，父组件回写：%s', async (writeBack) => {
  const wrapper = mount(DatePicker, { props: {
    type: 'datetime', teleported: false, modelValue: new Date(2026, 10, 4, 10, 20, 30), valueFormat: 'YYYY-MM-DD HH:mm:ss'
  } });
  await wrapper.get('input').trigger('click');
  await wrapper.get('[role="grid"]').trigger('keydown', { key: 'ArrowRight' });
  if (writeBack) await wrapper.setProps({ modelValue: '2026-11-05 10:20:30' });
  await wrapper.get('[data-unit="second"][data-value="31"]').trigger('click');
  expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['2026-11-05 10:20:31']);
  wrapper.unmount();
});

test('内联日期时间键盘移动保留当前时间', async () => {
  const wrapper = mount(DatePickerPanel, { props: { type: 'datetime', modelValue: new Date(2026, 10, 4, 10, 20, 30) } });
  await wrapper.get('[role="grid"]').trigger('keydown', { key: 'ArrowRight' });
  expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]).toEqual(new Date(2026, 10, 5, 10, 20, 30));
  wrapper.unmount();
});

test.each(['datetime', 'dates'] as const)('%s 父组件覆盖模型后高亮和确认使用当前受控值', async (type) => {
  const wrapper = mount(DatePicker, { props: { type, teleported: false, defaultValue: new Date(2026, 10, 4), valueFormat: 'YYYY-MM-DD' } });
  await wrapper.get('input').trigger('click');
  await wrapper.get('[data-value="2026-11-06"]').trigger('click');
  const value = type === 'dates' ? ['2026-11-08', '2026-11-09'] : '2026-11-08';
  await wrapper.setProps({ modelValue: value });
  expect(wrapper.get('[data-value="2026-11-06"]').classes()).not.toContain('is-selected');
  expect(wrapper.get('[data-value="2026-11-08"]').classes()).toContain('is-selected');
  await wrapper.get('.i-date-picker__footer button').trigger('click');
  expect(wrapper.emitted('change')).toEqual([[value]]);
  expect(wrapper.emitted('update:modelValue')).toHaveLength(1);
  wrapper.unmount();
});

test.each(['datetime', 'dates'] as const)('%s 父组件清空模型不会在确认时恢复旧草稿', async (type) => {
  const wrapper = mount(DatePicker, { props: { type, teleported: false, modelValue: type === 'dates' ? ['2026-11-04'] : '2026-11-04', valueFormat: 'YYYY-MM-DD' } });
  await wrapper.get('input').trigger('click');
  await wrapper.get('[data-value="2026-11-06"]').trigger('click');
  await wrapper.setProps({ modelValue: null });
  expect(wrapper.findAll('[role="gridcell"][aria-selected="true"]')).toHaveLength(0);
  await wrapper.get('.i-date-picker__footer button').trigger('click');
  expect(wrapper.emitted('change')).toEqual([[null]]);
  expect(wrapper.emitted('update:modelValue')).toHaveLength(1);
  wrapper.unmount();
});

test('同步父组件规范化回写不会被提交后的草稿覆盖', async () => {
  const model = reactive({ date: '2026-11-04 10:20:30' });
  const wrapper = mount({ render: () => h(DatePicker, {
    type: 'datetime', teleported: false, modelValue: model.date, valueFormat: 'YYYY-MM-DD HH:mm:ss',
    'onUpdate:modelValue': () => { model.date = '2026-11-08 12:00:00'; }
  }) });
  const picker = wrapper.getComponent(DatePicker);
  await picker.get('input').trigger('click');
  await picker.get('[data-value="2026-11-06"]').trigger('click');
  expect(picker.get('[data-value="2026-11-08"]').classes()).toContain('is-selected');
  await picker.get('[data-value="2026-11-07"]').trigger('click');
  expect(picker.get('[data-value="2026-11-08"]').classes()).toContain('is-selected');
  expect(picker.get('[data-value="2026-11-07"]').classes()).not.toContain('is-selected');
  await picker.get('[data-unit="second"][data-value="31"]').trigger('click');
  expect(picker.emitted('update:modelValue')?.at(-1)).toEqual(['2026-11-08 12:00:31']);
  await picker.get('.i-date-picker__footer button').trigger('click');
  expect(picker.emitted('change')).toEqual([['2026-11-08 12:00:00']]);
  wrapper.unmount();
});

test('多选回写后继续选择使用父组件的新列表', async () => {
  const wrapper = mount(DatePicker, { props: { type: 'dates', teleported: false, modelValue: ['2026-11-04'], valueFormat: 'YYYY-MM-DD' } });
  await wrapper.get('input').trigger('click');
  await wrapper.get('[data-value="2026-11-06"]').trigger('click');
  await wrapper.setProps({ modelValue: ['2026-11-08'] });
  await wrapper.get('[data-value="2026-11-09"]').trigger('click');
  expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([['2026-11-08', '2026-11-09']]);
  await wrapper.setProps({ modelValue: null });
  await wrapper.get('[data-value="2026-11-10"]').trigger('click');
  expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([['2026-11-10']]);
  wrapper.unmount();
});
