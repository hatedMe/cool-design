import { flushPromises, mount } from '@vue/test-utils';
import { h, ref } from 'vue';
import { expect, test } from 'vitest';
import Popconfirm, { type PopconfirmInstance } from '..';

test.each(['Escape', 'trigger', 'controlled', 'hide'])('%s 被动关闭不伪造取消，重开后取消仅一次', async (action) => {
  const visible = ref(false);
  const popconfirm = ref<PopconfirmInstance>();
  const host = document.createElement('div');
  document.body.append(host);
  const wrapper = mount(() => h(Popconfirm, {
    ref: popconfirm, modelValue: visible.value, title: 'Confirm?', hideAfter: 0, transition: { css: false },
    'onUpdate:modelValue': (value: boolean) => { visible.value = value; }
  }, () => h('button', 'Open')), {
    attachTo: host, global: { stubs: { transition: false } }
  });
  try {
    const component = wrapper.getComponent(Popconfirm);
    await wrapper.get('button').trigger('click');
    await flushPromises();
    expect(visible.value).toBe(true);
    expect(document.querySelectorAll('.i-popconfirm')).toHaveLength(1);
    if (action === 'Escape') document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    else if (action === 'trigger') await wrapper.get('button').trigger('click');
    else if (action === 'controlled') visible.value = false;
    else popconfirm.value!.hide();
    await flushPromises();
    expect(visible.value).toBe(false);
    expect(document.querySelector('.i-popconfirm')).toBeNull();
    expect(component.emitted('cancel')).toBeUndefined();
    expect(component.emitted('confirm')).toBeUndefined();
    await wrapper.get('button').trigger('click');
    await flushPromises();
    const cancel = document.querySelector<HTMLButtonElement>('.i-popconfirm__actions button:not([data-popconfirm-confirm])')!;
    expect(cancel).not.toBeNull();
    cancel.click();
    await flushPromises();
    expect(component.emitted('cancel')).toHaveLength(1);
    expect(component.emitted('confirm')).toBeUndefined();
    expect(visible.value).toBe(false);
    expect(document.querySelector('.i-popconfirm')).toBeNull();
  } finally {
    wrapper.unmount();
    host.remove();
  }
});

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
