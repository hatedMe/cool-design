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

test('中间节点展开祖先、勾选及收起事件反映实际状态，删除后重开不复活', async () => {
  const host = document.createElement('div');
  document.body.append(host);
  const wrapper = mount(Tree, {
    attachTo: host,
    props: {
      data: [{ id: 1, label: 'Root', children: [{ id: 2, label: 'Branch', children: [{ id: 3, label: 'Leaf' }, { id: 4, label: 'Kept' }] }] }],
      nodeKey: 'id', showCheckbox: true
    }
  });
  try {
    const tree = wrapper.vm as unknown as TreeExposed;
    const root = tree.getNode(1)!;
    const branch = tree.getNode(2)!;
    const leaf = tree.getNode(3)!;
    const kept = tree.getNode(4)!;
    const seen: boolean[][] = [];
    branch.expand(() => seen.push([root.expanded, branch.expanded]), true);
    expect(seen).toEqual([[true, true]]);
    await nextTick();
    expect(wrapper.findAll('[role="treeitem"]').map(item => item.attributes('aria-expanded')))
      .toEqual(['true', 'true', undefined, undefined]);
    expect(wrapper.text()).toContain('Leaf');
    const expanded = wrapper.emitted('node-expand')!;
    expect(expanded).toHaveLength(2);
    expect(expanded.map(args => args.slice(0, 2))).toEqual([[root.data, root], [branch.data, branch]]);
    expect(expanded.every(args => args.length === 3 && args[2] !== null && typeof args[2] === 'object')).toBe(true);
    expect(expanded[1][2]).toBe(expanded[0][2]);
    expect((expanded[0][2] as { $el: HTMLElement }).$el).toBe(wrapper.element);
    expect(expanded[0][0]).toBe(root.data);
    expect(expanded[0][1]).toBe(root);
    expect(expanded[1][0]).toBe(branch.data);
    expect(expanded[1][1]).toBe(branch);

    branch.setChecked(true, true);
    await nextTick();
    expect(tree.getCheckedKeys()).toEqual([1, 2, 3, 4]);
    expect(wrapper.findAll('input[type="checkbox"]')).toHaveLength(4);
    expect(wrapper.findAll('input[type="checkbox"]').every(input => (input.element as HTMLInputElement).checked)).toBe(true);
    expect(wrapper.emitted('check-change')).toEqual([
      [branch.data, true, false], [leaf.data, true, false], [kept.data, true, false], [root.data, true, false]
    ]);
    expect(wrapper.emitted('check')).toEqual([[branch.data, {
      checkedNodes: [root.data, branch.data, leaf.data, kept.data], checkedKeys: [1, 2, 3, 4],
      halfCheckedNodes: [], halfCheckedKeys: []
    }]]);

    branch.collapse();
    await nextTick();
    expect(branch.expanded).toBe(false);
    expect(wrapper.findAll('[role="treeitem"]')[1].attributes('aria-expanded')).toBe('false');
    expect(wrapper.emitted('node-collapse')).toEqual([[branch.data, branch, expanded[0][2]]]);
    expect(wrapper.findAll('[role="treeitem"]')[2].isVisible()).toBe(false);
    expect(wrapper.findAll('[role="treeitem"]')[3].isVisible()).toBe(false);
    leaf.remove();
    await nextTick();
    expect(tree.getNode(3)).toBeNull();
    expect(wrapper.text()).not.toContain('Leaf');
    const currentRoot = tree.getNode(1)!;
    const currentBranch = tree.getNode(2)!;
    currentRoot.collapse();
    expect(currentRoot.expanded).toBe(false);
    await nextTick();
    expect(wrapper.findAll('[role="treeitem"]')[0].attributes('aria-expanded')).toBe('false');
    expect(wrapper.findAll('[role="treeitem"]')[1].isVisible()).toBe(false);
    currentRoot.expand();
    await nextTick();
    expect(wrapper.findAll('[role="treeitem"]')[1].isVisible()).toBe(true);
    expect(wrapper.findAll('[role="treeitem"]')[2].isVisible()).toBe(false);
    currentBranch.expand();
    await nextTick();
    expect(currentBranch.expanded).toBe(true);
    expect(wrapper.findAll('[role="treeitem"]')[2].isVisible()).toBe(true);
    expect(wrapper.findAll('[role="treeitem"]')[2].text()).toContain('Kept');
    expect(tree.getNode(3)).toBeNull();
    expect(currentBranch.childNodes).toEqual([tree.getNode(4)]);
    expect(wrapper.text()).not.toContain('Leaf');
    expect(wrapper.findAll('[role="treeitem"]')).toHaveLength(3);
    expect(wrapper.emitted('check')).toHaveLength(1);
    expect(wrapper.emitted('check-change')).toHaveLength(4);
  } finally {
    wrapper.unmount();
    host.remove();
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
