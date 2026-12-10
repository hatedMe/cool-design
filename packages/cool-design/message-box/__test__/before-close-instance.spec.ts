import { flushPromises, mount } from '@vue/test-utils';
import MessageBoxComponent from '../message-box';
import { expect, test } from 'vitest';
import MessageBox from '..';
import type { MessageBoxInstance } from '../types';

test.each([false, true])('center=%s 时可变按钮状态保留 pending 防护并在重开后重置', async (center) => {
  let current!: MessageBoxInstance;
  let finish!: () => void;
  const host = document.createElement('div');
  document.body.append(host);
  const wrapper = mount(MessageBoxComponent, {
    attachTo: host,
    props: {
      modelValue: true, center, showCancelButton: true,
      confirmButtonText: 'Confirm', cancelButtonText: 'Cancel',
      beforeClose: (_action, instance, done) => {
        current = instance;
        finish = done;
        instance.confirmButtonText = 'Saving';
        instance.cancelButtonText = 'Waiting';
        instance.confirmButtonLoading = true;
        instance.cancelButtonLoading = true;
      }
    }
  });
  const confirm = () => document.querySelector<HTMLButtonElement>('[data-message-box-confirm]')!;
  const cancel = () => document.querySelector<HTMLButtonElement>('[data-message-box-cancel]')!;
  try {
    await flushPromises();
    expect(confirm().textContent).toContain('Confirm');
    expect(cancel().textContent).toContain('Cancel');
    confirm().click();
    await flushPromises();
    expect(document.querySelector('.i-message-box')!.classList.contains('is-center')).toBe(center);
    const footer = confirm().closest('footer')!;
    expect(confirm().parentElement === footer).toBe(!center);
    if (center) expect(confirm().parentElement!.style.justifyContent).toBe('center');
    expect(confirm().textContent).toContain('Saving');
    expect(cancel().textContent).toContain('Waiting');
    for (const button of [confirm(), cancel()]) {
      expect(button.disabled).toBe(true);
      expect(button.classList.contains('is-loading')).toBe(true);
      expect(button.querySelector('.i-button__loading')).not.toBeNull();
    }
    current.confirmButtonLoading = false;
    current.cancelButtonLoading = false;
    await flushPromises();
    expect(confirm().disabled).toBe(true);
    expect(confirm().classList.contains('is-loading')).toBe(true);
    expect(confirm().querySelector('.i-button__loading')).not.toBeNull();
    expect(cancel().disabled).toBe(true);
    expect(cancel().classList.contains('is-loading')).toBe(false);
    expect(cancel().querySelector('.i-button__loading')).toBeNull();
    expect(wrapper.emitted('confirm')).toBeUndefined();
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    current.confirmButtonLoading = true;
    current.cancelButtonLoading = true;
    finish();
    await flushPromises();
    expect(wrapper.emitted('confirm')).toHaveLength(1);
    expect(wrapper.emitted('update:modelValue')).toEqual([[false]]);
    for (const button of [confirm(), cancel()]) {
      expect(button.disabled).toBe(true);
      expect(button.querySelector('.i-button__loading')).not.toBeNull();
    }
    await wrapper.setProps({ modelValue: false });
    await wrapper.setProps({ modelValue: true });
    await flushPromises();
    expect(confirm().textContent).toContain('Confirm');
    expect(cancel().textContent).toContain('Cancel');
    for (const button of [confirm(), cancel()]) {
      expect(button.disabled).toBe(false);
      expect(button.classList.contains('is-loading')).toBe(false);
      expect(button.querySelector('.i-button__loading')).toBeNull();
    }
  } finally {
    wrapper.unmount();
    host.remove();
  }
});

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
