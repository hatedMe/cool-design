import '../../config-provider/__test__/with-zh-cn';
import { mount } from '@vue/test-utils';
import { expect, test } from 'vitest';
import Table from '../index';

test('树节点展开和收起事件第二参数是布尔值', async () => {
  const row = { id: 1, name: '父', children: [{ id: 2, name: '子' }] };
  const wrapper = mount(Table, { props: { data: [row], rowKey: 'id', columns: [{ prop: 'name' }] } });
  try {
    await wrapper.get('[aria-label="展开子行"]').trigger('click');
    expect(wrapper.emitted('expand-change')?.at(-1)).toEqual([row, true]);
    expect(wrapper.findAll('tbody tr')).toHaveLength(2);
    await wrapper.get('[aria-label="收起子行"]').trigger('click');
    expect(wrapper.emitted('expand-change')?.at(-1)).toEqual([row, false]);
    expect(wrapper.findAll('tbody tr')).toHaveLength(1);
  } finally {
    wrapper.unmount();
  }
});

test('懒加载树节点完成后发出布尔展开事件', async () => {
  const row = { id: 1, name: '父', hasChildren: true };
  const wrapper = mount(Table, {
    props: {
      data: [row], rowKey: 'id', columns: [{ prop: 'name' }], lazy: true,
      load: (_row, _node, resolve) => resolve([{ id: 2, name: '子' }])
    }
  });
  try {
    await wrapper.get('[aria-label="展开子行"]').trigger('click');
    expect(wrapper.emitted('expand-change')?.at(-1)).toEqual([row, true]);
    expect(wrapper.findAll('tbody tr')).toHaveLength(2);
  } finally {
    wrapper.unmount();
  }
});
