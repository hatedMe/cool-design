import { flushPromises, mount } from '@vue/test-utils';
import { h } from 'vue';
import { expect, test } from 'vitest';
import Tabs from '..';
import TabPane from '../tab-pane';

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
