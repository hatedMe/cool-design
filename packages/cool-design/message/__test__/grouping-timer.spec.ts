import { afterEach, expect, test, vi } from 'vitest';
import { nextTick } from 'vue';
import { ElMessage } from '..';

afterEach(() => { ElMessage.closeAll(); vi.useRealTimers(); });

test('悬停中分组合并仅重置时长，移出后才重新倒计时', async () => {
  vi.useFakeTimers();
  ElMessage({ message: 'same', grouping: true, duration: 1000 });
  vi.advanceTimersByTime(400);
  document.querySelector('.i-message')!.dispatchEvent(new MouseEvent('mouseenter'));
  vi.advanceTimersByTime(500);
  ElMessage({ message: 'same', grouping: true, duration: 1000 });
  await nextTick();
  vi.advanceTimersByTime(2000);
  expect(document.querySelector('.i-message')).not.toBeNull();
  document.querySelector('.i-message')!.dispatchEvent(new MouseEvent('mouseleave'));
  vi.advanceTimersByTime(999);
  expect(document.querySelector('.i-message')).not.toBeNull();
  vi.advanceTimersByTime(1);
  expect(document.querySelector('.i-message')).toBeNull();
});

test('临近关闭时分组合并重新开始完整倒计时', async () => {
  vi.useFakeTimers();
  ElMessage({ message: 'same', grouping: true, duration: 1000 });
  vi.advanceTimersByTime(900);
  ElMessage({ message: 'same', grouping: true, duration: 1000 });
  await nextTick();
  expect(document.querySelector('.i-message__badge')?.textContent).toBe('2');
  vi.advanceTimersByTime(200);
  expect(document.querySelector('.i-message')).not.toBeNull();
  vi.advanceTimersByTime(799);
  expect(document.querySelector('.i-message')).not.toBeNull();
  vi.advanceTimersByTime(1);
  expect(document.querySelector('.i-message')).toBeNull();
});
