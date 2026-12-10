import { mount } from '@vue/test-utils';
import { expect, test, vi } from 'vitest';
import Cascader from '..';
import type { CascaderNode } from '../types';

test('filterMethod 接收节点和关键词，并按返回值展示建议项', async () => {
  const filterMethod = vi.fn((node: CascaderNode, keyword: string) => node.label === keyword);
  const wrapper = mount(Cascader, {
    props: {
      options: [{ value: 'root', label: 'Root', children: [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }] }],
      filterable: true, debounce: 0, teleported: false, filterMethod
    }
  });
  try {
    await wrapper.get('input').trigger('click');
    await wrapper.get('input').setValue('Beta');
    expect(wrapper.findAll('.i-cascader__suggestion').map(item => item.text())).toEqual(['Root / Beta']);
    const [node, keyword] = filterMethod.mock.calls.at(-1)!;
    expect(keyword).toBe('Beta');
    expect(node.value).toBe('b');
    expect(node.data).toEqual({ value: 'b', label: 'Beta' });
    expect(node.path.map(entry => entry.value)).toEqual(['root', 'b']);
  } finally {
    wrapper.unmount();
  }
});
