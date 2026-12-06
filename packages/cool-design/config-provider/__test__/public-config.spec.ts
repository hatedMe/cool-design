import { mount } from '@vue/test-utils';
import { h } from 'vue';
import { expect, test } from 'vitest';
import ConfigProvider from '..';
import Card from '../../card';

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
