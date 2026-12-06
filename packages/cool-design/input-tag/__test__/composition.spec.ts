import { mount } from '@vue/test-utils';
import { expect, test } from 'vitest';
import InputTag from '..';

test('组合结束紧接原生 input 时只通知一次最终输入', async () => {
  const wrapper = mount(InputTag);
  try {
    const input = wrapper.get('input');
    await input.trigger('compositionstart');
    input.element.value = '中文';
    input.element.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
    input.element.dispatchEvent(new Event('input', { bubbles: true }));
    expect(wrapper.emitted('input')).toEqual([['中文']]);
    await input.trigger('keydown', { key: 'Enter' });
    expect(wrapper.emitted('add-tag')).toEqual([['中文']]);
  } finally {
    wrapper.unmount();
  }
});

test('组字 Enter 不添加标签，组合结束后 Enter 才添加', async () => {
  const wrapper = mount(InputTag);
  try {
    const input = wrapper.get('input');
    await input.trigger('compositionstart');
    await input.setValue('中文');
    await input.trigger('keydown', { key: 'Enter' });
    expect(wrapper.emitted('add-tag')).toBeUndefined();
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    await input.trigger('compositionend');
    await input.trigger('keydown', { key: 'Enter' });
    expect(wrapper.emitted('add-tag')).toEqual([['中文']]);
    expect(wrapper.emitted('update:modelValue')).toEqual([[['中文']]]);
  } finally {
    wrapper.unmount();
  }
});
