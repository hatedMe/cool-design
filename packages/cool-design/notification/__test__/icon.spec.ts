import { mount } from '@vue/test-utils';
import { h } from 'vue';
import { expect, test } from 'vitest';
import Notification from '../notification';
import { Notify } from '..';

test('字符串 icon 在组件和服务入口渲染指定图标类', () => {
  const wrapper = mount(Notification, { props: { icon: 'icon-check', duration: 0 } });
  let handle: ReturnType<typeof Notify> | undefined;
  let notification: HTMLElement | null;
  let container: HTMLElement | null;
  try {
    handle = Notify({ icon: 'icon-warning', duration: 0 });
    notification = document.querySelector<HTMLElement>('.i-notification');
    container = notification?.parentElement ?? null;
    expect(notification).not.toBeNull();
    expect(container).not.toBeNull();
    expect(wrapper.get('.i-notification__icon').classes()).toContain('icon-check');
    expect(wrapper.findAll('.i-notification__icon')).toHaveLength(1);
    expect(document.querySelectorAll('.i-notification__icon.icon-warning')).toHaveLength(1);
    expect(document.querySelector('.i-notification__icon.icon-check')).toBeNull();
  } finally {
    handle?.close();
    wrapper.unmount();
  }
  expect(document.querySelector('.i-notification__icon.icon-warning')).toBeNull();
  expect(notification!.isConnected).toBe(false);
  expect(container!.isConnected).toBe(false);
});

test('服务将自定义 icon 传给通知组件', () => {
  const handle = Notify({ icon: () => h('svg', { 'data-service-icon': '' }), duration: 0 });
  try { expect(document.querySelector('[data-service-icon]')).not.toBeNull(); }
  finally { handle.close(); }
});

test('自定义 icon 组件渲染', () => {
  const icon = () => h('svg', { 'data-custom-icon': '' });
  const wrapper = mount(Notification, { props: { icon, type: 'success', duration: 0 } });
  try {
    expect(wrapper.find('[data-custom-icon]').exists()).toBe(true);
    expect(wrapper.findAll('.i-notification__icon')).toHaveLength(1);
  } finally { wrapper.unmount(); }
});
