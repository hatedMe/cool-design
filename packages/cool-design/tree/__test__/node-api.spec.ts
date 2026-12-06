import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import { expect, test } from 'vitest';
import Tree from '..';
import type { TreeExposed } from '../types';

test('lazy 加载中重复 expand 的所有回调都等待完成', async () => {
  let finish!: (children: Array<{ id: number; label: string }>) => void;
  const wrapper = mount(Tree, { props: {
    data: [{ id: 1, label: 'Parent' }], nodeKey: 'id', lazy: true,
    load: (_node, resolve) => { finish = resolve; }
  } });
  try {
    const parent = (wrapper.vm as unknown as TreeExposed).getNode(1)!;
    const seen: number[] = [];
    parent.expand(() => seen.push(parent.childNodes.length));
    parent.expand(() => seen.push(parent.childNodes.length));
    expect(seen).toEqual([]);
    expect(wrapper.emitted('node-expand')).toBeUndefined();
    finish([{ id: 2, label: 'Child' }]); await nextTick();
    expect(seen).toEqual([1, 1]);
    expect(wrapper.emitted('node-expand')).toHaveLength(1);
  } finally { wrapper.unmount(); }
});

test('lazy 节点 expand 回调在子节点加载完成并展开后调用', async () => {
  let finish!: (children: Array<{ id: number; label: string }>) => void;
  const wrapper = mount(Tree, {
    props: {
      data: [{ id: 1, label: 'Parent' }], nodeKey: 'id', lazy: true,
      load: (node, resolve) => { if (node.level === 1) finish = resolve; }
    }
  });
  try {
    const parent = (wrapper.vm as unknown as TreeExposed).getNode(1)!;
    const seen: Array<[boolean, number]> = [];
    parent.expand(() => seen.push([parent.expanded, parent.childNodes.length]));
    expect(seen).toEqual([]);
    finish([{ id: 2, label: 'Child' }]);
    await nextTick();
    expect(seen).toEqual([[true, 1]]);
    expect(wrapper.text()).toContain('Child');
    expect(wrapper.emitted('node-expand')).toHaveLength(1);
  } finally {
    wrapper.unmount();
  }
});

test('getNode 返回 childNodes，并通过节点方法更新展开、勾选及删除 UI', async () => {
  const wrapper = mount(Tree, {
    props: { data: [{ id: 1, label: 'Parent', children: [{ id: 2, label: 'Child' }] }], nodeKey: 'id', showCheckbox: true }
  });
  try {
    const tree = wrapper.vm as unknown as TreeExposed;
    const parent = tree.getNode(1)!;
    expect(parent.childNodes).toHaveLength(1);
    expect(parent.childNodes[0]).toBe(tree.getNode(2));
    parent.expand();
    await nextTick();
    expect(wrapper.get('[role="treeitem"]').attributes('aria-expanded')).toBe('true');
    parent.setChecked(true, true);
    await nextTick();
    expect(tree.getCheckedKeys()).toEqual([1, 2]);
    expect(wrapper.findAll('input[type="checkbox"]').every(input => (input.element as HTMLInputElement).checked)).toBe(true);
    parent.collapse();
    await nextTick();
    expect(wrapper.get('[role="treeitem"]').attributes('aria-expanded')).toBe('false');
    parent.childNodes[0].remove();
    await nextTick();
    expect(tree.getNode(2)).toBeNull();
    expect(wrapper.text()).not.toContain('Child');
  } finally {
    wrapper.unmount();
  }
});
