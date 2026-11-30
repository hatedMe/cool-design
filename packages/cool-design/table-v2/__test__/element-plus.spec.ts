import { mount } from '@vue/test-utils';
import { expect, test, vi } from 'vitest';
import { h, nextTick, ref } from 'vue';
import ConfigProvider, { zhCn } from '../../config-provider';
import TableV2 from '..';

test('空态和树形按钮默认英文并响应语言切换，显式空态文案优先', async () => {
  const props = { columns: [{ key: 'id', dataKey: 'id', width: 100 }], expandColumnKey: 'id' };
  const emptyText = ref<string>();
  const w = mount(ConfigProvider, { slots: { default: () => [h(TableV2, { ...props, emptyText: emptyText.value }),
    h(TableV2, { ...props, data: [{ id: 1, children: [{ id: 2 }] }] })] } });
  expect(w.get('.i-table-v2__empty').text()).toBe('No Data');
  const toggle = w.get('.i-table-v2__expand-toggle');
  expect(toggle.attributes('aria-label')).toBe('Expand children');
  await toggle.trigger('click');
  expect(toggle.attributes('aria-label')).toBe('Collapse children');
  await w.setProps({ locale: zhCn });
  expect(w.get('.i-table-v2__empty').text()).toBe('暂无数据');
  expect(toggle.attributes('aria-label')).toBe('收起子行');
  await toggle.trigger('click');
  expect(toggle.attributes('aria-label')).toBe('展开子行');
  const empty = w.findAllComponents(TableV2)[0];
  emptyText.value = '业务空态';
  await nextTick();
  expect(empty.get('.i-table-v2__empty').text()).toBe('业务空态');
  emptyText.value = '';
  await nextTick();
  expect(empty.get('.i-table-v2__empty').text()).toBe('');
});

test('排序由业务受控，点击只请求两态方向且提供列对象', async () => {
  const column = { key: 'value', dataKey: 'value', width: 100, sortable: true };
  const data = [{ id: 1, value: 2 }, { id: 2, value: 1 }];
  const w = mount(TableV2, { props: { columns: [column], data, sortBy: { key: 'value', order: 'asc' } } });
  const header = w.get('[role="columnheader"]');
  expect(w.get('.is-body').text()).toBe('2');
  await header.trigger('click');
  await header.trigger('click');
  expect(w.emitted('column-sort')).toEqual([
    [{ column, key: 'value', order: 'desc' }], [{ column, key: 'value', order: 'desc' }]
  ]);
  expect(header.attributes('aria-sort')).toBe('ascending');
  await w.setProps({ sortBy: { key: 'value', order: 'desc' } });
  await header.trigger('click');
  expect(w.emitted('column-sort')?.[2]).toEqual([{ column, key: 'value', order: 'asc' }]);
});

test('隐藏列不渲染、不占宽度，回调索引使用可见列', () => {
  const getter = vi.fn(() => '可见');
  const w = mount(TableV2, { props: {
    columns: [{ key: 'hidden', title: '隐藏', width: 300, hidden: true, fixed: 'left' },
      { key: 'shown', width: 80, fixed: 'left', dataGetter: getter }], data: [{ id: 1 }], fixed: true
  } });
  expect(w.text()).not.toContain('隐藏');
  expect(w.attributes('aria-colcount')).toBe('1');
  expect(w.get<HTMLElement>('.is-body').element.style.width).toBe('80px');
  expect(w.get<HTMLElement>('[role="gridcell"]').element.style.left).toBe('0px');
  expect(getter).toHaveBeenCalledWith(expect.objectContaining({ columnIndex: 0, columns: [expect.objectContaining({ key: 'shown' })] }));
});

test('不指定展开列时忽略树形展开键，默认缓存为2', async () => {
  const data = Array.from({ length: 30 }, (_, id) => ({ id, children: [{ id: `child-${id}` }] }));
  const w = mount(TableV2, { props: { columns: [{ key: 'id', dataKey: 'id', width: 100 }], data,
    defaultExpandedRowKeys: [0], height: 150, rowHeight: 50, headerHeight: 50 } });
  expect(w.find('.i-table-v2__expand-toggle').exists()).toBe(false);
  expect(w.attributes('aria-rowcount')).toBe('30');
  expect(w.emitted('rows-rendered')?.[0]).toEqual([{ rowVisibleStart: 0, rowVisibleEnd: 1, rowCacheStart: 0, rowCacheEnd: 3 }]);
  await w.setProps({ expandColumnKey: 'id' });
  expect(w.attributes('aria-rowcount')).toBe('31');
});

test('列样式、类名和弹性宽度约束在非fixed布局生效', async () => {
  const w = mount(TableV2, { props: { columns: [{ key: 'a', width: 100, minWidth: 60, maxWidth: 160,
    flexGrow: 1, flexShrink: 2, class: 'body-column', headerClass: 'head-column', style: { color: 'red' } }], data: [{ id: 1 }] } });
  const cell = w.get<HTMLElement>('[role="gridcell"]');
  expect(cell.classes()).toContain('body-column');
  expect(w.get('[role="columnheader"]').classes()).toContain('head-column');
  expect(cell.element.style.minWidth).toBe('60px');
  expect(cell.element.style.maxWidth).toBe('160px');
  expect(cell.element.style.flexGrow).toBe('1');
  expect(cell.element.style.flexShrink).toBe('2');
  expect(cell.element.style.color).toBe('red');
  await w.setProps({ fixed: true });
  expect(cell.element.style.minWidth).toBe('');
  expect(cell.element.style.maxWidth).toBe('');
  expect(cell.element.style.flexShrink).toBe('0');
});

test('固定列按左、中、右排列，行插槽收到可重组单元格及层级', () => {
  const columns = [{ key: 'right', width: 60, fixed: 'right' as const },
    { key: 'normal', width: 80 }, { key: 'left', width: 40, fixed: true }];
  const row = vi.fn(({ cells }) => cells);
  const w = mount(TableV2, { props: { columns, data: [{ id: 1 }], fixed: true, width: 100 }, slots: { row } });
  expect(w.findAll('[role="columnheader"]').map((cell) => cell.text())).toEqual(['left', 'normal', 'right']);
  expect(row).toHaveBeenCalledWith(expect.objectContaining({ columns: [columns[2], columns[1], columns[0]],
    rowData: { id: 1 }, rowIndex: 0, depth: 0, cells: expect.any(Array), style: expect.any(Object) }));
  expect(w.get<HTMLElement>('[role="gridcell"]').element.style.left).toBe('0px');
  expect(w.findAll<HTMLElement>('[role="gridcell"]')[2].element.style.right).toBe('0px');
});

test('sortState 的 key 和 order 都作为列键解析，键映射优先且数据不重排', async () => {
  const columns = ['key', 'order'].map((key) => ({ key, dataKey: key, width: 100, sortable: true }));
  const w = mount(TableV2, { props: { columns, data: [{ id: 1, key: 'Z', order: 2 }],
    sortBy: { key: 'key', order: 'desc' }, sortState: { key: 'asc', order: 'desc' } } });
  expect(w.findAll('[role="columnheader"]').map((cell) => cell.attributes('aria-sort'))).toEqual(['ascending', 'descending']);
  await w.findAll('[role="columnheader"]')[1].trigger('click');
  expect(w.emitted('column-sort')?.[0]).toEqual([{ column: columns[1], key: 'order', order: 'asc' }]);
  expect(w.get('[role="gridcell"]').text()).toBe('Z');
});

test('显式overscan保留兼容，cache显式配置优先', async () => {
  const w = mount(TableV2, { props: { columns: [], data: Array.from({ length: 20 }, (_, id) => ({ id })),
    height: 150, headerHeight: 50, rowHeight: 50, overscan: 0 } });
  expect(w.findAll('.is-body')).toHaveLength(2);
  await w.setProps({ cache: 1 });
  expect(w.findAll('.is-body')).toHaveLength(3);
});

test.each(['left', 'right'] as const)('非fixed布局的%s固定列保持声明宽度，表头与正文使用一致偏移', (side) => {
  const pinned = [
    { key: 'a', width: 200, fixed: side === 'left' ? true : side, flexGrow: 1, flexShrink: 2, minWidth: 250, maxWidth: 100 },
    { key: 'b', width: 200, fixed: side, flexGrow: 1, flexShrink: 2, minWidth: 250, maxWidth: 100 }
  ];
  const w = mount(TableV2, { props: {
    width: 400, columns: [...pinned, { key: 'normal', width: 200, minWidth: 200 }],
    data: [{ id: 1 }], fixedData: [{ id: 0 }]
  } });
  for (const row of w.findAll('.i-table-v2__row')) {
    expect((row.element as HTMLElement).style.width).toBe('600px');
    const cells = row.findAll<HTMLElement>('.i-table-v2__cell');
    const fixedCells = side === 'left' ? cells.slice(0, 2) : cells.slice(1);
    expect(fixedCells.map((cell) => cell.element.style[side])).toEqual(side === 'left' ? ['0px', '200px'] : ['200px', '0px']);
    for (const { element } of fixedCells) {
      expect(element.style.width).toBe('200px');
      expect(element.style.flexGrow).toBe('0');
      expect(element.style.flexShrink).toBe('0');
      expect(element.style.minWidth).toBe('');
      expect(element.style.maxWidth).toBe('');
    }
  }
});

test.each(['left', 'right'] as const)('fixedColumns的%s固定列同样禁止伸缩，切换后恢复普通列约束', async (side) => {
  const columns = Array.from({ length: 3 }, (_, index) => ({ key: index, width: 200, flexGrow: 1, minWidth: 80, maxWidth: 250 }));
  const w = mount(TableV2, { props: { columns, width: 400, data: [{ id: 1 }], fixedColumns: 2, fixedColumnsMode: side } });
  const cells = () => w.findAll<HTMLElement>('.is-body .i-table-v2__cell');
  const pinned = side === 'left' ? cells().slice(0, 2) : cells().slice(1);
  expect(w.get<HTMLElement>('.is-body').element.style.width).toBe('480px');
  for (const { element } of pinned) {
    expect(element.style.flexGrow).toBe('0');
    expect(element.style.flexShrink).toBe('0');
    expect(element.style.minWidth).toBe('');
    expect(element.style.maxWidth).toBe('');
  }
  await w.setProps({ fixedColumns: 0 });
  expect(w.get<HTMLElement>('.is-body').element.style.width).toBe('394px');
  for (const { element } of cells()) {
    expect(element.style.flexGrow).toBe('1');
    expect(element.style.flexShrink).toBe('1');
    expect(element.style.minWidth).toBe('80px');
    expect(element.style.maxWidth).toBe('250px');
  }
});
