import { mount } from '@vue/test-utils';
import { expect, test } from 'vitest';
import InputTag from '..';

test('清空同时清除输入草稿，后续失焦不重新添加', async () => {
  const wrapper = mount(InputTag, { props: { modelValue: ['saved'], clearable: true } });
  try {
    const input = wrapper.get('input');
    await input.setValue('draft');
    await wrapper.get('.i-input-tag__clear').trigger('click');
    expect(input.element.value).toBe('');
    await input.trigger('blur');
    expect(wrapper.emitted('update:modelValue')).toEqual([[[]]]);
    expect(wrapper.emitted('add-tag')).toBeUndefined();
  } finally {
    wrapper.unmount();
  }
});
