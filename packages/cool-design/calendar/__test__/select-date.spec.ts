import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import { expect, test } from 'vitest';
import Calendar from '..';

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
  } finally {
    wrapper.unmount();
  }
});
