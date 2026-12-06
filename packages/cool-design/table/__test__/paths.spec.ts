import { mount } from '@vue/test-utils';
import { expect, test } from 'vitest';
import Table from '../index';

const rows = [
  { profile: { id: 'b', name: 'Beta', score: 10 } },
  { profile: { id: 'a', name: 'Alpha', score: 20 } }
];

test('点号 prop 显示嵌套值，缺失路径显示空文本', () => {
  const wrapper = mount(Table, {
    props: { data: [...rows, {}], columns: [{ prop: 'profile.name', label: '姓名' }] }
  });
  try {
    expect(wrapper.findAll('tbody td').map(cell => cell.text())).toEqual(['Beta', 'Alpha', '']);
  } finally {
    wrapper.unmount();
  }
});

test.each([undefined, 'profile.score', ['profile.score']])('点号路径用于排序（sortBy=%s）', async (sortBy) => {
  const wrapper = mount(Table, {
    props: { data: rows, columns: [{ prop: 'profile.name', label: '姓名', sortable: true, sortBy }] }
  });
  try {
    await wrapper.get('thead button').trigger('click');
    expect(wrapper.findAll('tbody td').map(cell => cell.text())).toEqual(sortBy ? ['Beta', 'Alpha'] : ['Alpha', 'Beta']);
  } finally {
    wrapper.unmount();
  }
});

test('点号 row-key 区分行并在同键对象替换后保留选择', async () => {
  const wrapper = mount(Table, {
    props: { data: rows, rowKey: 'profile.id', selection: true, columns: [{ prop: 'profile.name' }] }
  });
  try {
    await wrapper.findAll('tbody input')[0].setValue(true);
    expect(wrapper.emitted('selection-change')?.at(-1)).toEqual([[rows[0]]]);
    const replacement = { profile: { id: 'b', name: 'Updated', score: 30 } };
    await wrapper.setProps({ data: [replacement, rows[1]] });
    expect(wrapper.findAll('tbody input').map(input => (input.element as HTMLInputElement).checked)).toEqual([true, false]);
  } finally {
    wrapper.unmount();
  }
});
