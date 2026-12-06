import { flushPromises } from '@vue/test-utils';
import { expect, test } from 'vitest';
import MessageBox from '..';

test('alert 默认不能通过 Escape 或遮罩关闭', async () => {
  const result = MessageBox.alert('内容');
  const settled = result.then(() => true, () => true);
  try {
    await flushPromises();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await flushPromises();
    expect(document.querySelector('.i-message-box')).not.toBeNull();
    const mask = document.querySelector<HTMLElement>('.i-dialog__mask');
    expect(mask).not.toBeNull();
    mask!.click();
    await flushPromises();
    expect(document.querySelector('.i-message-box')).not.toBeNull();
    document.querySelector<HTMLButtonElement>('[data-message-box-confirm]')!.click();
    await expect(result).resolves.toBe('confirm');
  } finally {
    MessageBox.close();
    await settled;
    await flushPromises();
  }
});
