import { mount } from '@vue/test-utils';
import { expect, test } from 'vitest';
import Rate from '..';

test('数组颜色 lowThreshold 包含边界，highThreshold 不包含中间段边界', async () => {
  const wrapper = mount(Rate, { props: { modelValue: 2, colors: ['red', 'green', 'blue'], lowThreshold: 2, highThreshold: 4 } });
  try {
    expect(wrapper.get('.i-rate__item .i-icon').attributes('style')).toContain('red');
    await wrapper.setProps({ modelValue: 4 });
    expect(wrapper.get('.i-rate__item .i-icon').attributes('style')).toContain('blue');
  } finally { wrapper.unmount(); }
});

test('对象 excluded 仅排除阈值本身而不是整段', () => {
  const wrapper = mount(Rate, { props: { modelValue: 3, colors: { 4: { value: 'green', excluded: true }, 5: 'blue' } } });
  try { expect(wrapper.get('.i-rate__item .i-icon').attributes('style')).toContain('green'); }
  finally { wrapper.unmount(); }
});
