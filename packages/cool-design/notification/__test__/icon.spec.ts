import { mount } from '@vue/test-utils';
import { h } from 'vue';
import { expect, test } from 'vitest';
import Notification from '../notification';
import { Notify } from '..';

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
