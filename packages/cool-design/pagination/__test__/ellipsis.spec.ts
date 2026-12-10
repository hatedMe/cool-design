import { mount } from '@vue/test-utils';
import { expect, test } from 'vitest';
import { h, nextTick, ref } from 'vue';
import Pagination from '..';

test.each([
  { current: 1, count: 5, index: 0, ellipses: 1, expected: 4 },
  { current: 100, count: 5, index: 0, ellipses: 1, expected: 97 },
  { current: 50, count: 5, index: 0, ellipses: 2, expected: 47 },
  { current: 50, count: 5, index: 1, ellipses: 2, expected: 53 },
  { current: 1, count: 7, index: 0, ellipses: 1, expected: 6 },
  { current: 100, count: 7, index: 0, ellipses: 1, expected: 95 },
  { current: 5, count: 7, index: 0, ellipses: 2, expected: 1 },
  { current: 96, count: 7, index: 1, ellipses: 2, expected: 100 },
  { current: 1, count: 6, index: 0, ellipses: 1, expected: 4 }
])('pagerCount=$count 第$current页省略号$index 跳到$expected', async ({ current, count, index, ellipses, expected }) => {
  const wrapper = mount(Pagination, { props: { total: 1000, currentPage: current, pageSize: 10, pagerCount: count } });
  try {
    const buttons = wrapper.findAll('.i-pagination__ellipsis');
    expect(buttons).toHaveLength(ellipses);
    await buttons[index].trigger('click');
    expect(wrapper.emitted('update:currentPage')).toEqual([[expected]]);
    expect(wrapper.emitted('current-change')).toEqual([[expected]]);
  } finally {
    wrapper.unmount();
  }
});

test.each(['click', 'Enter'])('disabled 时省略号 %s 不更新', async (action) => {
  const wrapper = mount(Pagination, { props: { total: 1000, currentPage: 50, disabled: true } });
  try {
    const button = wrapper.get('.i-pagination__ellipsis');
    if (action === 'click') button.element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    else button.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    await nextTick();
    expect(wrapper.emitted('update:currentPage')).toBeUndefined();
    expect(wrapper.emitted('current-change')).toBeUndefined();
  } finally {
    wrapper.unmount();
  }
});

test('真实父级回写时一次 Enter 只产生一次更新并取消按键默认行为', async () => {
  const page = ref(50);
  const wrapper = mount(() => h(Pagination, {
    total: 1000, currentPage: page.value, pagerCount: 7,
    'onUpdate:currentPage': (value: number) => { page.value = value; }
  }));
  try {
    const component = wrapper.getComponent(Pagination);
    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    wrapper.findAll('.i-pagination__ellipsis')[1].element.dispatchEvent(event);
    await nextTick();
    expect(event.defaultPrevented).toBe(true);
    expect(page.value).toBe(55);
    expect(component.emitted('update:currentPage')).toEqual([[55]]);
    expect(component.emitted('current-change')).toEqual([[55]]);
    expect(wrapper.get('[aria-current="page"]').text()).toBe('55');
  } finally {
    wrapper.unmount();
  }
});

test('省略号点击和 Enter 按 pagerCount-2 向前后跳页', async () => {
  const wrapper = mount(Pagination, { props: { total: 1000, currentPage: 50, pageSize: 10, pagerCount: 7 } });
  try {
    const ellipses = wrapper.findAll('.i-pagination__ellipsis');
    await ellipses[0].trigger('click');
    expect(wrapper.emitted('update:currentPage')?.at(-1)).toEqual([45]);
    await ellipses[1].trigger('keydown', { key: 'Enter' });
    expect(wrapper.emitted('update:currentPage')?.at(-1)).toEqual([55]);
  } finally { wrapper.unmount(); }
});
