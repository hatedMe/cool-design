import { mount } from '@vue/test-utils';
import { h } from 'vue';
import { expect, test } from 'vitest';
import Progress from '..';

test.each([
  { status: 'success', path: 'M6 12l4 4 8-8' },
  { status: 'exception', path: 'M7 7l10 10M17 7L7 17' },
  { status: 'warning', path: 'M12 6v8m0 3v1' }
] as const)('$status 图形在 line 有外圈，圆形状态无额外外圈', ({ status, path }) => {
  for (const type of ['line', 'circle', 'dashboard'] as const) {
    const wrapper = mount(Progress, { props: { percentage: 50, status, type, format: () => 'Formatted' } });
    try {
      const icon = wrapper.get('.i-progress__status-icon');
      expect(icon.get('path').attributes('d')).toBe(path);
      expect(icon.findAll('circle')).toHaveLength(type === 'line' ? 1 : 0);
      expect(wrapper.get('.i-progress__text').text()).not.toContain('Formatted');
    } finally {
      wrapper.unmount();
    }
  }
});

test('line textInside 保留 format 且默认插槽优先于 format 和状态', () => {
  const wrapper = mount(Progress, { props: { percentage: 50, status: 'success', textInside: true, format: value => `Done ${value}` } });
  try {
    expect(wrapper.get('.i-progress__inner-text').text()).toBe('Done 50');
    expect(wrapper.find('.i-progress__status-icon').exists()).toBe(false);
  } finally {
    wrapper.unmount();
  }
  const custom = mount(Progress, {
    props: { percentage: 50, status: 'warning', textInside: true, format: () => 'Formatted' },
    slots: { default: ({ percentage }) => h('strong', `Slot ${percentage}`) }
  });
  try {
    expect(custom.get('.i-progress__inner-text').text()).toBe('Slot 50');
    expect(custom.find('.i-progress__status-icon').exists()).toBe(false);
  } finally {
    custom.unmount();
  }
});

test.each(['line', 'circle', 'dashboard'] as const)('无插槽 showText=false 的 %s 不显示状态图标', (type) => {
  const wrapper = mount(Progress, { props: { percentage: 50, status: 'success', type, showText: false } });
  try {
    expect(wrapper.find('.i-progress__status-icon').exists()).toBe(false);
    expect(wrapper.find('.i-progress__text').exists()).toBe(false);
    expect(wrapper.find('.i-progress__inner-text').exists()).toBe(false);
  } finally {
    wrapper.unmount();
  }
});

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
