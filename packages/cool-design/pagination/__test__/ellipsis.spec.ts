import { mount } from '@vue/test-utils';
import { expect, test } from 'vitest';
import Pagination from '..';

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
