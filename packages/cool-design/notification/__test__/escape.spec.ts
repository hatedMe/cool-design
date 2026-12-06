import { mount } from '@vue/test-utils';
import { expect, test, vi } from 'vitest';
import Notification from '../notification';

test('Escape 关闭通知并在卸载后移除监听', () => {
  const onClose = vi.fn();
  const wrapper = mount(Notification, { props: { duration: 0, onClose } });
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  expect(onClose).toHaveBeenCalledTimes(1);
  wrapper.unmount();
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  expect(onClose).toHaveBeenCalledTimes(1);
});
