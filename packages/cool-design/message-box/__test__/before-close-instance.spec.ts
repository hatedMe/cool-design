import { flushPromises, mount } from '@vue/test-utils';
import MessageBoxComponent from '../message-box';
import { expect, test } from 'vitest';
import MessageBox from '..';
import type { MessageBoxInstance } from '../types';

test('组件重开清除 beforeClose 的按钮覆盖和 loading', async () => {
  const wrapper = mount(MessageBoxComponent, {
    attachTo: document.body,
    props: {
      modelValue: true, confirmButtonText: 'Confirm',
      beforeClose: (_action, instance, done) => {
        instance.confirmButtonText = 'Saving';
        instance.confirmButtonLoading = true;
        done();
      }
    }
  });
  try {
    await flushPromises();
    document.querySelector<HTMLButtonElement>('[data-message-box-confirm]')!.click();
    await flushPromises();
    await wrapper.setProps({ modelValue: false });
    await wrapper.setProps({ modelValue: true });
    await flushPromises();
    const confirm = document.querySelector<HTMLButtonElement>('[data-message-box-confirm]')!;
    expect(confirm.textContent).toContain('Confirm');
    expect(confirm.disabled).toBe(false);
  } finally { wrapper.unmount(); }
});

test('beforeClose 的可变实例修改输入和确认按钮，并在 done 后提交更新值', async () => {
  let instance!: MessageBoxInstance;
  let finish!: () => void;
  const result = MessageBox.prompt('输入', '', {
    inputValue: 'old',
    beforeClose: (_action, current, done) => {
      instance = current;
      finish = done;
      current.inputValue = 'new';
      current.confirmButtonText = 'Saving';
      current.confirmButtonLoading = true;
    }
  });
  const settled = result.catch(() => undefined);
  try {
    await flushPromises();
    document.querySelector<HTMLButtonElement>('[data-message-box-confirm]')!.click();
    await flushPromises();
    expect((document.querySelector('.i-message-box input') as HTMLInputElement).value).toBe('new');
    expect(document.querySelector('[data-message-box-confirm]')!.textContent).toContain('Saving');
    instance.confirmButtonLoading = false;
    finish();
    await expect(result).resolves.toEqual({ value: 'new', action: 'confirm' });
  } finally {
    MessageBox.close();
    await settled;
    await flushPromises();
  }
});
