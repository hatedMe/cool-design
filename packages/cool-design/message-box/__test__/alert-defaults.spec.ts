import { flushPromises, mount } from '@vue/test-utils';
import { defineComponent, h } from 'vue';
import { expect, test } from 'vitest';
import MessageBox, { useMessageBox } from '..';

test.each([
  { modal: false, distinguish: false, action: 'confirm' },
  { modal: true, distinguish: false, action: 'cancel' },
  { modal: true, distinguish: true, action: 'close' }
])('setup hook alert 遮罩覆盖=$modal 区分关闭=$distinguish', async ({ modal, distinguish, action }) => {
  let service!: ReturnType<typeof useMessageBox>;
  const app = mount(defineComponent({
    setup() {
      service = useMessageBox();
      return () => h('div');
    }
  }));
  const result = service.alert('Hook alert', '', modal ? { closeOnClickModal: true, distinguishCancelAndClose: distinguish } : {});
  const settled = result.then(value => ({ resolved: value }), reason => ({ rejected: reason }));
  try {
    await flushPromises();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await flushPromises();
    expect(document.querySelectorAll('.i-message-box')).toHaveLength(1);
    document.querySelector<HTMLElement>('.i-dialog__mask')!.click();
    await flushPromises();
    if (modal) {
      await expect(settled).resolves.toEqual({ rejected: action });
      expect(document.querySelector('.i-message-box')).toBeNull();
    } else {
      expect(document.querySelectorAll('.i-message-box')).toHaveLength(1);
      document.querySelector<HTMLButtonElement>('[data-message-box-confirm]')!.click();
      await expect(settled).resolves.toEqual({ resolved: 'confirm' });
    }
  } finally {
    app.unmount();
    MessageBox.close();
    await settled;
    await flushPromises();
  }
  expect(document.querySelector('.i-message-box')).toBeNull();
});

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
