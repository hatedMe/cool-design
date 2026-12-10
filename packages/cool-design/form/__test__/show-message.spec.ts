import { mount } from '@vue/test-utils';
import { h, nextTick, ref } from 'vue';
import { expect, test } from 'vitest';
import Form from '../index';
import FormItem from '../../form-item';
import Input from '../../input';

test.each([
  [undefined, undefined, true],
  [false, undefined, false],
  [false, true, false],
  [true, false, false],
  [true, true, true]
])('Form showMessage=%s 和 FormItem showMessage=%s 共同控制消息', (formValue, itemValue, visible) => {
  const wrapper = mount(Form, {
    props: { model: {}, ...(formValue === undefined ? {} : { showMessage: formValue }) },
    slots: { default: () => h(FormItem, {
      error: '必填', ...(itemValue === undefined ? {} : { showMessage: itemValue })
    }, () => h(Input)) }
  });
  try {
    expect(wrapper.find('[role="alert"]').exists()).toBe(visible);
    expect(!!wrapper.get('input').attributes('aria-describedby')).toBe(visible);
    expect(wrapper.get('input').attributes('aria-invalid')).toBe('true');
  } finally {
    wrapper.unmount();
  }
});

test('动态切换子项消息只移除自动错误描述并保留用户描述和无效状态', async () => {
  const show = ref(true);
  const wrapper = mount(Form, {
    props: { model: {}, showMessage: true },
    slots: { default: () => h(FormItem, { error: '必填', showMessage: show.value }, () => [
      h('span', { id: 'user-description' }, '用户说明'),
      h(Input, { 'aria-describedby': 'user-description' })
    ]) }
  });
  try {
    const input = wrapper.get('input');
    const errorId = wrapper.get('[role="alert"]').attributes('id');
    expect(errorId).toBeTruthy();
    expect(input.attributes('aria-describedby')?.split(' ')).toEqual(['user-description', errorId]);
    expect(input.attributes('aria-invalid')).toBe('true');
    show.value = false;
    await nextTick();
    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
    expect(input.attributes('aria-describedby')).toBe('user-description');
    expect(input.attributes('aria-invalid')).toBe('true');
    show.value = true;
    await nextTick();
    expect(wrapper.get('[role="alert"]').text()).toBe('必填');
    expect(input.attributes('aria-describedby')?.split(' ')).toEqual(['user-description', wrapper.get('[role="alert"]').attributes('id')]);
    expect(input.attributes('aria-invalid')).toBe('true');
  } finally {
    wrapper.unmount();
  }
});

test('动态切换 Form show-message 同步控制错误插槽及描述关联', async () => {
  const wrapper = mount(Form, {
    props: { model: {}, showMessage: false },
    slots: { default: () => h(FormItem, { error: '必填' }, {
      default: () => h(Input),
      error: ({ error }: { error: string }) => h('strong', { 'data-custom-error': '' }, error)
    }) }
  });
  try {
    expect(wrapper.find('[data-custom-error]').exists()).toBe(false);
    await wrapper.setProps({ showMessage: true });
    const error = wrapper.get('[role="alert"]');
    expect(error.get('[data-custom-error]').text()).toBe('必填');
    expect(wrapper.get('input').attributes('aria-describedby')).toBe(error.attributes('id'));
    await wrapper.setProps({ showMessage: false });
    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
    expect(wrapper.get('input').attributes('aria-describedby')).toBeUndefined();
  } finally {
    wrapper.unmount();
  }
});
