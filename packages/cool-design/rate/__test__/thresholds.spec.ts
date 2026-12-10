import { mount } from '@vue/test-utils';
import { expect, test } from 'vitest';
import { h } from 'vue';
import Rate from '..';

test.each([
  { excluded: true, score: 3.5, color: 'green', icon: 'low' },
  { excluded: true, score: 4, color: 'blue', icon: 'high' },
  { excluded: true, score: 4.5, color: 'blue', icon: 'high' },
  { excluded: false, score: 3.5, color: 'green', icon: 'low' },
  { excluded: false, score: 4, color: 'green', icon: 'low' },
  { excluded: false, score: 4.5, color: 'blue', icon: 'high' }
])('excluded=$excluded 分数$score 的颜色及图标遵守同一阈值', ({ excluded, score, color, icon }) => {
  const low = () => h('svg', { 'data-threshold-icon': 'low' });
  const high = () => h('svg', { 'data-threshold-icon': 'high' });
  const wrapper = mount(Rate, { props: {
    modelValue: score,
    colors: { 4: { value: 'green', excluded }, 5: 'blue' },
    icons: { 4: { value: low, excluded }, 5: high }
  } });
  try {
    const active = wrapper.get<HTMLElement>('.i-rate__item .i-icon');
    expect(active.element.style.color).toBe(color);
    expect(active.get('svg').attributes('data-threshold-icon')).toBe(icon);
  } finally {
    wrapper.unmount();
  }
});

test.each([
  { score: 2, expected: 'low' }, { score: 2.5, expected: 'middle' },
  { score: 3.5, expected: 'middle' }, { score: 4, expected: 'high' }, { score: 4.5, expected: 'high' }
])('icons 数组在分数$score使用$expected组件', ({ score, expected }) => {
  const low = () => h('svg', { 'data-array-icon': 'low' });
  const middle = () => h('svg', { 'data-array-icon': 'middle' });
  const high = () => h('svg', { 'data-array-icon': 'high' });
  const wrapper = mount(Rate, { props: { modelValue: score, icons: [low, middle, high], lowThreshold: 2, highThreshold: 4 } });
  try {
    expect(wrapper.get('.i-rate__item svg').attributes('data-array-icon')).toBe(expected);
  } finally {
    wrapper.unmount();
  }
});

test('legacy excluded 评分数组仅在精确评分回退默认颜色与图标', async () => {
  const custom = () => h('svg', { 'data-legacy-icon': '' });
  const wrapper = mount(Rate, { props: {
    modelValue: 3.5,
    colors: { 5: 'green', excluded: [4] }, icons: { 5: custom, excluded: [4] }
  } });
  try {
    expect(wrapper.get<HTMLElement>('.i-rate__item .i-icon').element.style.color).toBe('green');
    expect(wrapper.find('.i-rate__item [data-legacy-icon]').exists()).toBe(true);
    await wrapper.setProps({ modelValue: 4 });
    expect(wrapper.get<HTMLElement>('.i-rate__item .i-icon').element.style.color).toBe('rgb(247, 186, 42)');
    expect(wrapper.find('[data-legacy-icon]').exists()).toBe(false);
    expect(wrapper.get<HTMLElement>('.i-rate__item .i-icon').classes()).toContain('icon-collection_fill');
    await wrapper.setProps({ modelValue: 4.5 });
    expect(wrapper.get<HTMLElement>('.i-rate__item .i-icon').element.style.color).toBe('green');
    expect(wrapper.find('.i-rate__item [data-legacy-icon]').exists()).toBe(true);
  } finally {
    wrapper.unmount();
  }
});

test('数组颜色 lowThreshold 包含边界，highThreshold 不包含中间段边界', async () => {
  const wrapper = mount(Rate, { props: { modelValue: 2, colors: ['red', 'green', 'blue'], lowThreshold: 2, highThreshold: 4 } });
  try {
    expect(wrapper.get<HTMLElement>('.i-rate__item .i-icon').attributes('style')).toContain('red');
    await wrapper.setProps({ modelValue: 4 });
    expect(wrapper.get<HTMLElement>('.i-rate__item .i-icon').attributes('style')).toContain('blue');
  } finally { wrapper.unmount(); }
});

test('对象 excluded 仅排除阈值本身而不是整段', () => {
  const wrapper = mount(Rate, { props: { modelValue: 3, colors: { 4: { value: 'green', excluded: true }, 5: 'blue' } } });
  try { expect(wrapper.get<HTMLElement>('.i-rate__item .i-icon').attributes('style')).toContain('green'); }
  finally { wrapper.unmount(); }
});
