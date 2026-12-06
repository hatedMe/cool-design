import { flushPromises, mount } from '@vue/test-utils';
import { h } from 'vue';
import { expect, test } from 'vitest';
import Popconfirm from '..';

test('外部点击只关闭，不发 cancel；取消按钮仍发 cancel', async () => {
  const wrapper = mount(Popconfirm, {
    props: { title: 'Confirm?', hideAfter: 0, transition: { css: false } },
    slots: { default: () => h('button', 'Open') }, attachTo: document.body,
    global: { stubs: { transition: false } }
  });
  try {
    await wrapper.get('button').trigger('click'); await flushPromises();
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await flushPromises();
    expect(wrapper.emitted('cancel')).toBeUndefined();
    expect(document.querySelector('.i-popconfirm')).toBeNull();
    await wrapper.get('button').trigger('click'); await flushPromises();
    document.querySelector<HTMLButtonElement>('.i-popconfirm__actions button:not([data-popconfirm-confirm])')!.click();
    await flushPromises();
    expect(wrapper.emitted('cancel')).toHaveLength(1);
  } finally { wrapper.unmount(); }
});
