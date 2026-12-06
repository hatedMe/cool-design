import { mount } from '@vue/test-utils';
import { expect, test } from 'vitest';
import Mention from '..';

test('非空选区按退格时不整体删除选区前的提及', async () => {
  const wrapper = mount(Mention, { props: { modelValue: '@user tail', whole: true, options: [{ value: 'user' }] } });
  try {
    const input = wrapper.get('input');
    input.element.setSelectionRange(6, 10);
    const event = new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true });
    input.element.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    expect(wrapper.emitted('whole-remove')).toBeUndefined();
  } finally {
    wrapper.unmount();
  }
});

test.each(['user', 'unknown'])('whole 仅在候选匹配时删除包含末尾 split 的提及：%s', async (value) => {
  const wrapper = mount(Mention, { props: { modelValue: `@${value} `, whole: true, options: [{ value: 'user', label: 'User' }] } });
  try {
    const input = wrapper.get('input');
    input.element.setSelectionRange(value.length + 2, value.length + 2);
    await input.trigger('keydown', { key: 'Backspace' });
    if (value === 'user') {
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['']);
      expect(wrapper.emitted('whole-remove')).toEqual([['user', '@']]);
    } else {
      expect(wrapper.emitted('update:modelValue')).toBeUndefined();
      expect(wrapper.emitted('whole-remove')).toBeUndefined();
    }
  } finally {
    wrapper.unmount();
  }
});
