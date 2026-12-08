import { mount } from '@vue/test-utils';
import { createCommentVNode, h } from 'vue';
import { expect, test } from 'vitest';
import Segmented from '..';

test('默认插槽按每个原始选项接收 item 并保留选择行为', async () => {
  const options = [{ value: 'a', label: 'Alpha', icon: 'A' }, { value: 'b', label: 'Beta', icon: 'B' }];
  const wrapper = mount(Segmented, {
    props: { options, modelValue: 'a' },
    slots: { default: ({ item }) => h('strong', `${item.icon}:${item.label}`) }
  });
  try {
    expect(wrapper.findAll('strong').map(item => item.text())).toEqual(['A:Alpha', 'B:Beta']);
    await wrapper.findAll('[role="radio"]')[1].trigger('click');
    expect(wrapper.emitted('update:modelValue')).toEqual([['b']]);
  } finally {
    wrapper.unmount();
  }
});

test('动态重排及替换选项时插槽字段、选中态和点击值保持对应', async () => {
  const a = { value: 'a', label: 'Alpha', icon: 'A' };
  const b = { value: 'b', label: 'Beta', icon: 'B' };
  const wrapper = mount(Segmented, {
    props: { options: [a, b], modelValue: 'a' },
    slots: { default: ({ item }) => h('strong', { 'data-value': item.value }, `${item.icon}:${item.label}`) }
  });
  try {
    await wrapper.setProps({ options: [b, a] });
    expect(wrapper.findAll('strong').map(item => item.text())).toEqual(['B:Beta', 'A:Alpha']);
    expect(wrapper.findAll('[role="radio"]').map(item => item.attributes('aria-checked'))).toEqual(['false', 'true']);
    const updated = { ...b, label: 'Updated', icon: 'New' };
    await wrapper.setProps({ options: [updated, a] });
    expect(wrapper.findAll('strong').map(item => item.text())).toEqual(['New:Updated', 'A:Alpha']);
    expect(wrapper.findAll('strong').map(item => item.attributes('data-value'))).toEqual(['b', 'a']);
    expect(wrapper.findAll('[role="radio"]').map(item => item.attributes('aria-checked'))).toEqual(['false', 'true']);
    await wrapper.findAll('[role="radio"]')[0].trigger('click');
    expect(wrapper.emitted('update:modelValue')).toEqual([['b']]);
    expect(wrapper.emitted('change')).toEqual([['b']]);
    await wrapper.setProps({ modelValue: 'b' });
    expect(wrapper.findAll('[role="radio"]').map(item => item.attributes('aria-checked'))).toEqual(['true', 'false']);
  } finally {
    wrapper.unmount();
  }
});

test('默认插槽为空或仅注释时回退选项标签', () => {
  for (const content of [[], [createCommentVNode('hidden')]]) {
    const wrapper = mount(Segmented, { props: { options: ['Alpha'] }, slots: { default: () => content } });
    try { expect(wrapper.get('[role="radio"]').text()).toBe('Alpha'); }
    finally { wrapper.unmount(); }
  }
});

test('原始字符串选项在默认插槽中仍是字符串', () => {
  const wrapper = mount(Segmented, {
    props: { options: ['Alpha', 'Beta'] },
    slots: { default: ({ item }) => h('strong', `${typeof item}:${item}`) }
  });
  try {
    expect(wrapper.findAll('strong').map(item => item.text())).toEqual(['string:Alpha', 'string:Beta']);
  } finally {
    wrapper.unmount();
  }
});
