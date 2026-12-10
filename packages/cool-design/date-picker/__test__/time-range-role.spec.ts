import { mount } from '@vue/test-utils';
import { expect, test, vi } from 'vitest';
import TimePicker from '../time-picker';

test('不点击而键盘聚焦结束输入时使用 end 角色校验', async () => {
  const wrapper = mount(TimePicker, {
    props: {
      isRange: true, modelValue: ['10:00:00', '12:00:00'], valueFormat: 'HH:mm:ss',
      disabledHours: role => role === 'end' ? [11] : []
    }
  });
  try {
    const end = wrapper.findAll('input')[1];
    await end.trigger('focus');
    await end.setValue('11:00:00');
    await end.trigger('blur');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  } finally {
    wrapper.unmount();
  }
});

test('键盘在结束输入按 Enter 打开面板使用 end 草稿与禁用规则', async () => {
  const wrapper = mount(TimePicker, { props: {
    isRange: true, modelValue: ['10:00:00', '12:00:00'], teleported: false,
    disabledHours: role => role === 'end' ? [11] : [9]
  } });
  try {
    const end = wrapper.findAll('input')[1];
    await end.trigger('focus');
    await end.trigger('keydown', { key: 'Enter' });
    expect(wrapper.get('[data-unit="hour"][data-value="11"]').attributes('disabled')).toBeDefined();
    expect(wrapper.get('[data-unit="hour"][data-value="12"]').attributes('aria-selected')).toBe('true');
    expect(wrapper.get('[data-unit="hour"][data-value="09"]').attributes('disabled')).toBeUndefined();
  } finally { wrapper.unmount(); }
});

test('时间范围面板禁用回调接收 start/end 角色', async () => {
  const disabledHours = vi.fn((role: string) => role === 'end' ? [11] : [9]);
  const disabledMinutes = vi.fn((_hour: number, role: string) => role === 'end' ? [20] : []);
  const disabledSeconds = vi.fn((_hour: number, _minute: number, role: string) => role === 'end' ? [30] : []);
  const wrapper = mount(TimePicker, {
    props: { isRange: true, modelValue: ['10:10:10', '12:10:10'], teleported: false, disabledHours, disabledMinutes, disabledSeconds }
  });
  try {
    await wrapper.findAll('input')[0].trigger('click');
    expect(wrapper.get('[data-unit="hour"][data-value="09"]').attributes('disabled')).toBeDefined();
    expect(disabledHours).toHaveBeenCalledWith('start');
    await wrapper.findAll('input')[1].trigger('click');
    expect(wrapper.get('[data-unit="hour"][data-value="11"]').attributes('disabled')).toBeDefined();
    expect(disabledMinutes).toHaveBeenCalledWith(12, 'end');
    expect(disabledSeconds).toHaveBeenCalledWith(12, 10, 'end');
  } finally {
    wrapper.unmount();
  }
});
