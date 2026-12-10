import { mount } from '@vue/test-utils';
import { expect, test } from 'vitest';
import CascaderPanel from '..';
import type { CascaderNode, CascaderOption } from '../../cascader/types';

test('disabled 函数接收 data/node 并阻止被禁用节点选择', async () => {
  const seen: Array<[CascaderOption, CascaderNode]> = [];
  const wrapper = mount(CascaderPanel, {
    props: {
      options: [{ value: 'a', label: 'Allowed' }, { value: 'b', label: 'Blocked' }],
      props: { disabled: (data: CascaderOption, node: CascaderNode) => {
        seen.push([data, node]);
        return data.value === 'b';
      } }
    }
  });
  try {
    const nodes = wrapper.findAll('.i-cascader-panel__node');
    await nodes[1].trigger('click');
    expect(wrapper.emitted('change')).toBeUndefined();
    await nodes[0].trigger('click');
    expect(wrapper.emitted('change')).toEqual([[['a']]]);
    expect(seen.some(([data, node]) => data.value === 'b' && node.value === 'b' && node.level === 0)).toBe(true);
  } finally {
    wrapper.unmount();
  }
});

test('子节点映射读取父节点最终的 disabled 状态', async () => {
  const wrapper = mount(CascaderPanel, {
    props: {
      options: [{ value: 'a', label: 'Parent', blocked: true, children: [{ value: 'child', label: 'Child' }] }],
      props: { checkStrictly: true, disabled: (data: CascaderOption, node: CascaderNode) => data.blocked === true || !!node.parent?.disabled }
    }
  });
  try {
    expect(wrapper.findAll('.i-cascader-panel__node')[0].attributes('aria-disabled')).toBe('true');
    const panel = wrapper.vm as unknown as { getFlattedNodes: () => CascaderNode[] };
    expect(panel.getFlattedNodes().find(node => node.value === 'child')?.disabled).toBe(true);
  } finally {
    wrapper.unmount();
  }
});

test('leaf 映射读取已完成的自身 children 结构', async () => {
  const wrapper = mount(CascaderPanel, { props: {
    options: [{ value: 'p', label: 'Parent', children: [{ value: 'c', label: 'Child' }] }],
    props: { leaf: (_data: CascaderOption, node: CascaderNode) => node.children.length === 0 }
  } });
  try {
    await wrapper.findAll('.i-cascader-panel__node')[0].trigger('click');
    expect(wrapper.emitted('change')).toBeUndefined();
    expect(wrapper.findAll('.i-cascader-panel__column')).toHaveLength(2);
    await wrapper.findAll('.i-cascader-panel__node')[1].trigger('click');
    expect(wrapper.emitted('change')?.at(-1)).toEqual([['p', 'c']]);
  } finally { wrapper.unmount(); }
});

test('leaf 函数覆盖子级存在性，undefined 回退默认叶节点判定', async () => {
  const wrapper = mount(CascaderPanel, {
    props: {
      options: [{ value: 'a', label: 'Terminal', children: [{ value: 'child', label: 'Child' }] }, { value: 'b', label: 'Default' }],
      props: { leaf: (data: CascaderOption, node: CascaderNode) => node.value === 'a' && data.value === 'a' ? true : undefined }
    }
  });
  try {
    await wrapper.findAll('.i-cascader-panel__node')[0].trigger('click');
    expect(wrapper.emitted('change')?.at(-1)).toEqual([['a']]);
    expect(wrapper.findAll('.i-cascader-panel__column')).toHaveLength(1);
    await wrapper.findAll('.i-cascader-panel__node')[1].trigger('click');
    expect(wrapper.emitted('change')?.at(-1)).toEqual([['b']]);
  } finally {
    wrapper.unmount();
  }
});
