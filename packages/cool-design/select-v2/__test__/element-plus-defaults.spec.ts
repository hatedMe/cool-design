import { mount } from '@vue/test-utils';
import { expect, test } from 'vitest';
import SelectV2 from '..';

test('默认下拉高度为 274px', async () => {
  const wrapper = mount(SelectV2, { props: { teleported: false, options: [{ value: 1, label: 'One' }] } });
  await wrapper.get('input').trigger('click');
  expect(wrapper.get('[role="listbox"]').attributes('style')).toContain('max-height: 274px');
  wrapper.unmount();
});
