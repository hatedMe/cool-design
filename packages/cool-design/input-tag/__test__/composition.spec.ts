import { mount } from '@vue/test-utils';
import { expect, test } from 'vitest';
import InputTag from '..';

test('最终组字只写入 DOM 时结束后 Enter 添加一次', async () => {
  const wrapper = mount(InputTag);
  try {
    const input = wrapper.get('input');
    await input.trigger('compositionstart');
    input.element.value = '最终文字';
    await input.trigger('compositionend');
    expect(wrapper.emitted('add-tag')).toBeUndefined();
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    expect(wrapper.findAll('.i-input-tag__tag')).toHaveLength(0);
    await input.trigger('keydown', { key: 'Enter' });
    expect(wrapper.emitted('add-tag')).toEqual([['最终文字']]);
    expect(wrapper.emitted('update:modelValue')).toEqual([[['最终文字']]]);
    expect(wrapper.findAll('.i-input-tag__tag')).toHaveLength(1);
    await input.trigger('keydown', { key: 'Enter' });
    expect(wrapper.emitted('input')).toEqual([['最终文字']]);
    expect(wrapper.emitted('add-tag')).toEqual([['最终文字']]);
    expect(wrapper.emitted('update:modelValue')).toEqual([[['最终文字']]]);
    expect(wrapper.findAll('.i-input-tag__tag')).toHaveLength(1);
    expect(wrapper.get('.i-input-tag__tag').text()).toContain('最终文字');
  } finally {
    wrapper.unmount();
  }
});

test('仅原生键盘 isComposing 标记也阻止提交', async () => {
  const wrapper = mount(InputTag);
  try {
    const input = wrapper.get('input');
    await input.setValue('草稿');
    input.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true }));
    expect(wrapper.emitted('add-tag')).toBeUndefined();
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    expect(wrapper.findAll('.i-input-tag__tag')).toHaveLength(0);
    await input.trigger('keydown', { key: 'Enter' });
    expect(wrapper.emitted('add-tag')).toEqual([['草稿']]);
    expect(wrapper.emitted('update:modelValue')).toEqual([[['草稿']]]);
  } finally {
    wrapper.unmount();
  }
});

test.each(['disabled', 'readonly'] as const)('组字期间切换 %s 后不提交，恢复新组字后可提交', async (prop) => {
  const wrapper = mount(InputTag);
  try {
    const input = wrapper.get('input');
    await input.trigger('compositionstart');
    await input.setValue('旧草稿');
    await wrapper.setProps({ [prop]: true });
    // 直接派发，确保禁用状态下的防护不是测试工具跳过事件造成的假象。
    input.element.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
    input.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(wrapper.emitted('input')).toBeUndefined();
    expect(wrapper.emitted('add-tag')).toBeUndefined();
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    expect(wrapper.findAll('.i-input-tag__tag')).toHaveLength(0);

    await wrapper.setProps({ [prop]: false });
    await input.trigger('compositionstart');
    input.element.value = '新组合';
    await input.trigger('compositionend');
    await input.trigger('keydown', { key: 'Enter' });
    expect(wrapper.emitted('input')).toEqual([['新组合']]);
    expect(wrapper.emitted('add-tag')).toEqual([['新组合']]);
    expect(wrapper.emitted('update:modelValue')).toEqual([[['新组合']]]);
    expect(wrapper.get('.i-input-tag__tag').text()).toContain('新组合');
  } finally {
    wrapper.unmount();
  }
});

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
