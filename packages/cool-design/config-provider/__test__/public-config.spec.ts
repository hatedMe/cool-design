import { mount } from '@vue/test-utils';
import { h } from 'vue';
import { expect, test } from 'vitest';
import ConfigProvider from '..';
import type { Config } from '../context';
import Card from '../../card';

test('省略可访问性标记时根配置默认 true', () => {
  const wrapper = mount(ConfigProvider, {
    slots: { default: ({ config }) => h('span', `${config.a11y}/${config.keyboardNavigation}`) }
  });
  try {
    expect(wrapper.get('span').text()).toBe('true/true');
  } finally {
    wrapper.unmount();
  }
});

test('子配置省略标记及 undefined shadow 时保留父级 false 和 never', () => {
  const wrapper = mount(ConfigProvider, {
    props: { a11y: false, keyboardNavigation: false, card: { shadow: 'never' } },
    slots: { default: () => h(ConfigProvider, { card: { shadow: undefined } }, {
      default: ({ config }: { config: Config }) => h('div', [
        h('span', { 'data-merged': '' }, `${config.a11y}/${config.keyboardNavigation}/${config.card?.shadow}`),
        h(Card)
      ])
    }) }
  });
  try {
    expect(wrapper.get('[data-merged]').text()).toBe('false/false/never');
    expect(wrapper.get('.i-card').classes()).toContain('is-shadow-never');
  } finally {
    wrapper.unmount();
  }
});

test('Card 显式空字符串 shadow 回退父级 never 而非生成空阴影类', () => {
  const wrapper = mount(ConfigProvider, {
    props: { card: { shadow: 'never' } },
    slots: { default: () => {
      // @ts-expect-error 验证类型枚举之外的空字符串运行时回退，不扩大公开 shadow 类型。
      return h(Card, { shadow: '' });
    } }
  });
  try {
    expect(wrapper.get('.i-card').classes()).toContain('is-shadow-never');
    expect(wrapper.get('.i-card').classes()).not.toContain('is-shadow-');
  } finally {
    wrapper.unmount();
  }
});

test('未使用 Provider 的 Card 默认 always 阴影', () => {
  const wrapper = mount(Card);
  try {
    expect(wrapper.classes()).toContain('is-shadow-always');
  } finally {
    wrapper.unmount();
  }
});

test('default 插槽收到当前配置且 card shadow 被组件消费', async () => {
  const wrapper = mount(ConfigProvider, {
    props: { card: { shadow: 'never' }, a11y: false, keyboardNavigation: false },
    slots: { default: ({ config }) => h('div', [
      h('span', { 'data-config': '' }, `${config.a11y}/${config.keyboardNavigation}`),
      h(Card, { header: 'Inherited' }),
      h(Card, { header: 'Local', shadow: 'hover' })
    ]) }
  });
  try {
    expect(wrapper.get('[data-config]').text()).toBe('false/false');
    expect(wrapper.findAll('.i-card')[0].classes()).toContain('is-shadow-never');
    expect(wrapper.findAll('.i-card')[1].classes()).toContain('is-shadow-hover');
    await wrapper.setProps({ card: { shadow: 'always' }, a11y: true });
    expect(wrapper.get('[data-config]').text()).toBe('true/false');
    expect(wrapper.findAll('.i-card')[0].classes()).toContain('is-shadow-always');
  } finally {
    wrapper.unmount();
  }
});
