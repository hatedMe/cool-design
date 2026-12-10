import { flushPromises, mount } from '@vue/test-utils';
import { expect, test, vi } from 'vitest';
import Cascader from '..';
import type { CascaderNode, CascaderOption } from '../types';

test('空选项懒加载的 leaf 函数在虚拟根读取 level=0', async () => {
  const lazyLoad = vi.fn((node, resolve) => resolve([{ value: 'a', label: 'Alpha' }]));
  const wrapper = mount(Cascader, {
    props: {
      options: [], lazy: true, lazyLoad, teleported: false,
      props: { leaf: (_data: CascaderOption, node: CascaderNode) => node.level === 1 ? true : undefined }
    }
  });
  try {
    await flushPromises();
    expect(lazyLoad).toHaveBeenCalledTimes(1);
    expect(lazyLoad.mock.calls[0][0].level).toBe(0);
    await wrapper.get('[role="combobox"]').trigger('click');
    expect(wrapper.find('.i-cascader__node').text()).toContain('Alpha');
  } finally {
    wrapper.unmount();
  }
});
