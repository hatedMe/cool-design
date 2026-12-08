import { mount, type VueWrapper } from '@vue/test-utils';
import { expect, test, vi } from 'vitest';
import Notification from '../notification';

test('多个实例各自响应 Escape，卸载一个不影响另一个监听', () => {
  const add = vi.spyOn(document, 'addEventListener');
  const remove = vi.spyOn(document, 'removeEventListener');
  let firstMounted = true;
  const firstClose = vi.fn();
  const secondClose = vi.fn();
  const first = mount(Notification, { props: { title: 'First', duration: 0, onClose: firstClose } });
  const second = mount(Notification, { props: { title: 'Second', duration: 0, onClose: secondClose } });
  try {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(firstClose).not.toHaveBeenCalled();
    expect(secondClose).not.toHaveBeenCalled();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(firstClose).toHaveBeenCalledTimes(1);
    expect(secondClose).toHaveBeenCalledTimes(1);
    expect(first.emitted('close')).toEqual([[]]);
    expect(second.emitted('close')).toEqual([[]]);
    const callbacks = add.mock.calls.filter(call => call[0] === 'keydown').map(call => call[1]);
    expect(callbacks).toHaveLength(2);
    first.unmount();
    firstMounted = false;
    expect(remove.mock.calls.filter(call => call[0] === 'keydown').map(call => call[1])).toEqual([callbacks[0]]);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(firstClose).toHaveBeenCalledTimes(1);
    expect(secondClose).toHaveBeenCalledTimes(2);
    expect(second.emitted('close')).toEqual([[], []]);
  } finally {
    if (firstMounted) first.unmount();
    second.unmount();
    add.mockRestore();
    remove.mockRestore();
  }
});

test('非零 duration 通知卸载后推进时间不再发出 close', () => {
  vi.useFakeTimers();
  const close = vi.fn();
  let wrapper: VueWrapper | undefined;
  let mounted = false;
  try {
    const timers = vi.getTimerCount();
    wrapper = mount(Notification, { props: { duration: 100, onClose: close } });
    mounted = true;
    expect(vi.getTimerCount()).toBe(timers + 1);
    vi.advanceTimersByTime(50);
    expect(close).not.toHaveBeenCalled();
    wrapper.unmount();
    mounted = false;
    expect(vi.getTimerCount()).toBe(timers);
    vi.advanceTimersByTime(1000);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(close).not.toHaveBeenCalled();
    expect(wrapper.emitted('close')).toBeUndefined();
  } finally {
    try {
      if (mounted) wrapper?.unmount();
    } finally {
      vi.useRealTimers();
    }
  }
});

test('Escape 关闭通知并在卸载后移除监听', () => {
  const onClose = vi.fn();
  const wrapper = mount(Notification, { props: { duration: 0, onClose } });
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  expect(onClose).toHaveBeenCalledTimes(1);
  wrapper.unmount();
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  expect(onClose).toHaveBeenCalledTimes(1);
});
