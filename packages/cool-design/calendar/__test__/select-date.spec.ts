import { mount } from '@vue/test-utils';
import { h, nextTick, ref } from 'vue';
import { expect, test } from 'vitest';
import Calendar, { type CalendarInstance } from '..';

test.each([false, true])('真实父级导航回写不重复 panel-change，disabled=%s', async (disabled) => {
  const calendar = ref<CalendarInstance>();
  const model = ref(new Date(2026, 10, 15));
  const target = new Date(2026, 9, 1);
  const wrapper = mount(() => h(Calendar, {
    ref: calendar, modelValue: model.value,
    disabledDate: (date: Date) => disabled && date.getTime() === target.getTime(),
    'onUpdate:modelValue': (date: Date) => { model.value = date; }
  }));
  try {
    const component = wrapper.getComponent(Calendar);
    const before = wrapper.get('.i-calendar__title').text();
    calendar.value!.selectDate('prev-month');
    await nextTick();
    await nextTick();
    if (disabled) {
      expect(model.value).toEqual(new Date(2026, 10, 15));
      expect(wrapper.get('.i-calendar__title').text()).toBe(before);
      expect(wrapper.get('[aria-pressed="true"]').attributes('aria-label')).toBe('2026-11-15');
      expect(component.emitted('update:modelValue')).toBeUndefined();
      expect(component.emitted('panel-change')).toBeUndefined();
      expect(component.emitted('input')).toBeUndefined();
    } else {
      expect(model.value).toEqual(target);
      expect(wrapper.get('[aria-pressed="true"]').attributes('aria-label')).toBe('2026-10-01');
      expect(component.emitted('update:modelValue')).toEqual([[target]]);
      expect(component.emitted('panel-change')).toEqual([[target]]);
      expect(component.emitted('input')).toEqual([[target]]);
    }
    expect(wrapper.findAll('[aria-pressed="true"]')).toHaveLength(1);
  } finally {
    wrapper.unmount();
  }
});

test.each([
  ['prev-month', new Date(2026, 9, 1)],
  ['next-month', new Date(2026, 11, 1)],
  ['prev-year', new Date(2025, 10, 1)],
  ['next-year', new Date(2027, 10, 1)]
] as const)('selectDate(%s) 更新绑定值及选中态', async (type, expected) => {
  const wrapper = mount(Calendar, { props: { modelValue: new Date(2026, 10, 15) } });
  try {
    (wrapper.vm as unknown as { selectDate: (type: string) => void }).selectDate(type);
    await nextTick();
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([expected]);
    expect(wrapper.emitted('input')?.at(-1)).toEqual([expected]);
    expect(wrapper.findAll('[aria-pressed="true"]')).toHaveLength(1);
    expect(wrapper.get('[aria-pressed="true"]').attributes('aria-label')).toBe(
      `${expected.getFullYear()}-${String(expected.getMonth() + 1).padStart(2, '0')}-01`
    );
  } finally {
    wrapper.unmount();
  }
});
