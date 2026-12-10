import { mount } from '@vue/test-utils';
import { expect, test, vi } from 'vitest';
import Table from '../index';
import type { TableColumn } from '../types';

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

test('嵌套 formatter 收到实际数值，缺失路径收到 undefined', () => {
  const formatter = vi.fn<Parameters<NonNullable<TableColumn['formatter']>>, string>((...args) => args[2] === undefined ? 'Missing' : `Score:${args[2]}`);
  const wrapper = mount(Table, {
    props: { data: [rows[1], {}], columns: [{ prop: 'profile.score', label: '分数', formatter }] }
  });
  try {
    expect(wrapper.findAll('tbody td').map(cell => cell.text())).toEqual(['Score:20', 'Missing']);
    expect(formatter.mock.calls.map(call => call[2])).toEqual([20, undefined]);
    expect(formatter.mock.calls.map(call => call[0])).toEqual([rows[1], {}]);
    expect(formatter.mock.calls.map(call => call[1].prop)).toEqual(['profile.score', 'profile.score']);
    expect(formatter.mock.calls.map(call => call[3])).toEqual([0, 1]);
  } finally {
    wrapper.unmount();
  }
});

test('多嵌套字段排序按分数再按姓名，区别于输入顺序和仅分数排序', async () => {
  const data = [
    { profile: { score: 20, name: 'Charlie' } },
    { profile: { score: 10, name: 'Zulu' } },
    { profile: { score: 20, name: 'Alpha' } },
    { profile: { score: 10, name: 'Beta' } }
  ];
  const wrapper = mount(Table, {
    props: { data, columns: [
      { prop: 'profile.score', sortable: true, sortBy: ['profile.score', 'profile.name'] },
      { prop: 'profile.name' }
    ] }
  });
  try {
    const names = () => wrapper.findAll('tbody tr').map(row => row.findAll('td')[1].text());
    expect(names()).toEqual(['Charlie', 'Zulu', 'Alpha', 'Beta']);
    await wrapper.get('thead button').trigger('click');
    expect(names()).toEqual(['Beta', 'Zulu', 'Alpha', 'Charlie']);
    await wrapper.setProps({ columns: [
      { prop: 'profile.score', sortable: true }, { prop: 'profile.name' }
    ] });
    expect(names()).toEqual(['Zulu', 'Beta', 'Charlie', 'Alpha']);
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
