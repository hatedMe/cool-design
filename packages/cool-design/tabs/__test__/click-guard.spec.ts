import { flushPromises, mount } from '@vue/test-utils';
import { h } from 'vue';
import { expect, test } from 'vitest';
import Tabs from '..';
import TabPane from '../tab-pane';

test('禁用页签点击不通知或执行守卫，普通页签仍先点击后守卫再切换', async () => {
  const order: string[] = [];
  const wrapper = mount(Tabs, {
    props: {
      modelValue: 'a',
      beforeLeave: (next, old) => { order.push(`guard:${next}/${old}`); return true; },
      onTabClick: pane => { order.push(`click:${pane.name}`); },
      'onUpdate:modelValue': name => { order.push(`update:${name}`); }
    },
    slots: { default: () => [
      h(TabPane, { name: 'a', label: 'Alpha' }),
      h(TabPane, { name: 'b', label: 'Blocked', disabled: true }),
      h(TabPane, { name: 'c', label: 'Gamma' })
    ] }
  });
  try {
    await wrapper.get('[data-tabs-tab="b"]').trigger('click');
    await flushPromises();
    expect(order).toEqual([]);
    expect(wrapper.emitted('tab-click')).toBeUndefined();
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    expect(wrapper.emitted('tab-change')).toBeUndefined();
    expect(wrapper.get('[data-tabs-tab="a"]').attributes('aria-selected')).toBe('true');
    await wrapper.get('[data-tabs-tab="c"]').trigger('click');
    await flushPromises();
    expect(order).toEqual(['click:c', 'guard:c/a', 'update:c']);
    expect(wrapper.emitted('tab-click')).toHaveLength(1);
    expect(wrapper.emitted('tab-click')?.[0][0]).toMatchObject({ name: 'c' });
    expect(wrapper.emitted('update:modelValue')).toEqual([['c']]);
    expect(wrapper.emitted('tab-change')).toEqual([['c']]);
  } finally {
    wrapper.unmount();
  }
});

test.each([false, 'reject'])('beforeLeave=%s 阻止切换但不阻止 tab-click', async (result) => {
  const wrapper = mount(Tabs, {
    props: { modelValue: 'a', beforeLeave: () => result === 'reject' ? Promise.reject(new Error('blocked')) : false },
    slots: { default: () => [h(TabPane, { name: 'a', label: 'Alpha' }), h(TabPane, { name: 'b', label: 'Beta' })] }
  });
  try {
    await wrapper.get('[data-tabs-tab="b"]').trigger('click');
    await flushPromises();
    expect(wrapper.emitted('tab-click')).toHaveLength(1);
    expect(wrapper.emitted('tab-click')?.[0][0]).toMatchObject({ name: 'b' });
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    expect(wrapper.emitted('tab-change')).toBeUndefined();
    expect(wrapper.get('[data-tabs-tab="a"]').attributes('aria-selected')).toBe('true');
  } finally { wrapper.unmount(); }
});
