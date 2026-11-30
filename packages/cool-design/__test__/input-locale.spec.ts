import { mount } from '@vue/test-utils';
import { h, ref } from 'vue';
import { expect, test } from 'vitest';
import { ConfigProvider, en, zhCn, Input, InputTag, InputNumber, SelectV2 } from '..';

test('输入控件的操作文案随语言切换，显式输入值不受影响', async () => {
  const locale = ref(en);
  const wrapper = mount(ConfigProvider, {
    props: { locale: locale.value },
    slots: { default: () => [
      h(Input, { modelValue: 'secret', type: 'password', showPassword: true, clearable: true }),
      h(InputTag, { modelValue: ['tag'], clearable: true }),
      h(InputNumber, { modelValue: 1 }),
      h(SelectV2, { modelValue: 1, options: [{ value: 1, label: 'One' }], clearable: true, teleported: false })
    ] }
  });
  expect(wrapper.findAll('[aria-label="Clear"]')).toHaveLength(3);
  expect(wrapper.find('[aria-label="Show password"]').exists()).toBe(true);
  expect(wrapper.find('[aria-label="Remove tag"]').exists()).toBe(true);
  expect(wrapper.find(`[aria-label="${en.el.inputNumber.increase}"]`).exists()).toBe(true);
  await wrapper.setProps({ locale: zhCn });
  expect(wrapper.findAll('[aria-label="清空"]')).toHaveLength(3);
  expect(wrapper.find('[aria-label="显示密码"]').exists()).toBe(true);
  expect(wrapper.find('[aria-label="移除 tag"]').exists()).toBe(true);
  expect(wrapper.find(`[aria-label="${zhCn.el.inputNumber.increase}"]`).exists()).toBe(true);
  expect(wrapper.getComponent(Input).get('input').element.value).toBe('secret');
  wrapper.unmount();
});
