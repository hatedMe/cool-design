import { mount } from '@vue/test-utils';
import { expect, test, vi } from 'vitest';
import { h, nextTick, ref } from 'vue';
import Mention from '..';

test.each([
  { text: '@user', caret: 5, whole: true, decision: true, accepted: false, result: '@user' },
  { text: '@user tail', caret: 6, whole: true, decision: true, accepted: true, result: 'tail' },
  { text: '@unknown ', caret: 9, whole: true, decision: true, accepted: true, result: '' },
  { text: '@user ', caret: 6, whole: true, decision: false, accepted: false, result: '@user ' },
  { text: '@user ', caret: 6, whole: false, decision: true, accepted: false, result: '@user ' }
])('整体删除边界 $text / whole=$whole / decision=$decision', async ({ text, caret, whole, decision, accepted, result }) => {
  const checkIsWhole = vi.fn<[string, string], boolean>(() => decision);
  const model = ref(text);
  const wrapper = mount(() => h(Mention, {
    modelValue: model.value, whole, checkIsWhole, options: [{ value: 'user' }],
    'onUpdate:modelValue': (value: string) => { model.value = value; }
  }));
  try {
    const component = wrapper.getComponent(Mention);
    const input = wrapper.get('input');
    input.element.setSelectionRange(caret, caret);
    const event = new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true });
    input.element.dispatchEvent(event);
    await nextTick();
    expect(event.defaultPrevented).toBe(accepted);
    if (accepted) {
      const pattern = text.includes('unknown') ? 'unknown' : 'user';
      expect(checkIsWhole.mock.calls).toEqual([[pattern, '@']]);
      expect(component.emitted('update:modelValue')).toEqual([[result]]);
      expect(component.emitted('whole-remove')).toEqual([[pattern, '@']]);
      expect(model.value).toBe(result);
      expect(input.element.value).toBe(result);
      expect(input.element.selectionStart).toBe(0);
      expect(input.element.selectionEnd).toBe(0);
    } else {
      expect(component.emitted('update:modelValue')).toBeUndefined();
      expect(component.emitted('whole-remove')).toBeUndefined();
      expect(model.value).toBe(result);
      expect(input.element.value).toBe(result);
      if (!whole || !text.endsWith(' ')) expect(checkIsWhole).not.toHaveBeenCalled();
      else expect(checkIsWhole.mock.calls).toEqual([['user', '@']]);
    }
  } finally {
    wrapper.unmount();
  }
});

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
