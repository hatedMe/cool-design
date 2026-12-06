import { mount } from '@vue/test-utils';
import { h } from 'vue';
import { expect, test } from 'vitest';
import Progress from '..';

test.each(['success', 'exception', 'warning'] as const)('默认 %s 状态显示图标而非百分比，插槽仍优先', (status) => {
  const wrapper = mount(Progress, { props: { percentage: 50, status } });
  try {
    expect(wrapper.find('.i-progress__text svg').exists()).toBe(true);
    expect(wrapper.get('.i-progress__text').text()).not.toContain('50%');
  } finally { wrapper.unmount(); }
  const custom = mount(Progress, { props: { percentage: 50, status }, slots: { default: () => h('strong', 'Custom') } });
  try { expect(custom.get('.i-progress__text').text()).toBe('Custom'); }
  finally { custom.unmount(); }
});
