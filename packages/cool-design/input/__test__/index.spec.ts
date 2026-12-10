import '../../config-provider/__test__/with-zh-cn';
import { mount } from '@vue/test-utils';
import { expect, test } from 'vitest';
import Input from '../index';
import Select from '../../select/index';
import SelectOption from '../../select-option/index';
import Checkbox from '../../checkbox/index';
import Switch from '../../switch/index';
import { h } from 'vue';
import Form from '../../form';
import FormItem from '../../form-item';

test('输入框支持受控值、清空和禁用', async () => {
  const w = mount(Input, { props: { modelValue: '原值', clearable: true } });
  expect(w.find('input').element.value).toBe('原值');
  await w.find('input').setValue('新值');
  expect(w.emitted('update:modelValue')?.[0]).toEqual(['新值']);
  await w.find('button').trigger('click');
  expect(w.emitted('update:modelValue')?.[1]).toEqual(['']);
  await w.setProps({ modelValue: '父级值', disabled: true });
  expect(w.find('input').element.value).toBe('父级值');
  expect(w.find('button').attributes('disabled')).toBeDefined();
});

test('支持密码显示切换、文本域、长度统计和前后缀插槽', async () => {
  const w = mount(Input, {
    props: { modelValue: 'secret', type: 'password', showPassword: true, maxlength: 10, showWordLimit: true },
    slots: { prefix: () => '前', suffix: () => '后' }
  });
  expect(w.find('input').attributes('type')).toBe('password');
  expect(w.text()).toContain('6/10');
  expect(w.text()).toContain('前');
  await w.get('[aria-label="显示密码"]').trigger('click');
  expect(w.find('input').attributes('type')).toBe('text');
  const textarea = mount(Input, { props: { type: 'textarea', modelValue: '多行', rows: 3 } });
  expect(textarea.find('textarea').attributes('rows')).toBe('3');
});

test.each(['text', 'password', 'search'] as const)('show-password 覆盖 %s 类型并支持往返切换', async (type) => {
  const wrapper = mount(Input, { props: { type, showPassword: true, modelValue: 'secret' } });
  expect(wrapper.get('input').attributes('type')).toBe('password');
  await wrapper.get('[aria-label="显示密码"]').trigger('click');
  expect(wrapper.get('input').attributes('type')).toBe('text');
  await wrapper.get('[aria-label="隐藏密码"]').trigger('click');
  expect(wrapper.get('input').attributes('type')).toBe('password');
  await wrapper.setProps({ showPassword: false });
  expect(wrapper.get('input').attributes('type')).toBe(type);
  wrapper.unmount();
});

test('密码切换阻止鼠标默认聚焦行为并保留输入焦点', async () => {
  const wrapper = mount(Input, {
    attachTo: document.body,
    props: { showPassword: true, modelValue: 'secret' }
  });
  try {
    const input = wrapper.get('input').element;
    input.focus();
    const toggle = wrapper.get('[aria-label="显示密码"]');
    for (const type of ['mousedown', 'mouseup']) {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true });
      toggle.element.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    }
    await toggle.trigger('click');
    expect(document.activeElement).toBe(input);
    expect(wrapper.get('input').attributes('type')).toBe('text');
    expect(wrapper.emitted('blur')).toBeUndefined();
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  } finally {
    wrapper.unmount();
  }
});

test('show-password 不将文本域替换为密码输入框', () => {
  const wrapper = mount(Input, { props: { type: 'textarea', showPassword: true, modelValue: 'secret' } });
  expect(wrapper.get('textarea').element.value).toBe('secret');
  expect(wrapper.find('button').exists()).toBe(false);
  wrapper.unmount();
});

test.each(['email', 'url', 'tel', 'number', 'date', 'hidden'])('原生 %s 输入类型直接透传', async (type) => {
  const wrapper = mount(Input, { props: { type } });
  expect(wrapper.get('input').attributes('type')).toBe(type);
  await wrapper.setProps({ type: 'password' });
  expect(wrapper.get('input').attributes('type')).toBe('password');
  await wrapper.setProps({ type, showPassword: true });
  expect(wrapper.get('input').attributes('type')).toBe('password');
  await wrapper.setProps({ showPassword: false });
  expect(wrapper.get('input').attributes('type')).toBe(type);
  wrapper.unmount();
});

test('选择器保留数字类型，清空得到 undefined', async () => {
  const w = mount(Select, {
    props: { modelValue: 1, clearable: true },
    slots: {
      default: () => [h(SelectOption, { value: 1, label: '启用' }), h(SelectOption, { value: 2, label: '停用' })]
    }
  });
  await w.find('select').setValue('2');
  expect(w.emitted('update:modelValue')?.[0]).toEqual([2]);
  await w.find('button').trigger('click');
  expect(w.emitted('update:modelValue')?.[1]).toEqual([undefined]);
});

test('复选框与开关发出布尔值，禁用不改变值', async () => {
  for (const component of [Checkbox, Switch]) {
    const w = mount(component, { props: { modelValue: false } });
    await w.find('input').setValue(true);
    expect(w.emitted('update:modelValue')?.[0]).toEqual([true]);
    await w.setProps({ disabled: true });
    await w.find('input').trigger('change');
    expect(w.emitted('update:modelValue')).toHaveLength(1);
  }
});

test('formatter 只改变展示值，parser 写入模型，textarea 支持 autosize', async () => {
  const w = mount(Input, {
    props: {
      modelValue: '1234',
      formatter: (value: string) => `¥${value}`,
      parser: (value: string) => value.replace(/^¥/, ''),
      type: 'textarea',
      autosize: { minRows: 2, maxRows: 4 }
    }
  });
  expect(w.get('textarea').element.value).toBe('1234');
  await w.get('textarea').setValue('¥5678');
  expect(w.emitted('update:modelValue')?.at(-1)).toEqual(['¥5678']);
});

test('普通输入框输入时应用 parser', async () => {
  const w = mount(Input, {
    props: {
      modelValue: '1234',
      formatter: (value: string) => `¥${value}`,
      parser: (value: string) => value.replace(/^¥/, '')
    }
  });
  await w.get('input').setValue('¥5678');
  expect(w.emitted('update:modelValue')?.at(-1)).toEqual(['5678']);
});

test('textarea 聚焦时触发 focus 事件', async () => {
  const w = mount(Input, { props: { type: 'textarea' } });
  await w.get('textarea').trigger('focus');
  expect(w.emitted('focus')).toHaveLength(1);
});

test('实例方法支持选择文本、调整高度和受限清空', async () => {
  const w = mount(Input, { props: { modelValue: '内容', clearable: true } });
  const exposed = w.vm as unknown as { select: () => void; resize: () => void; clear: () => void };
  expect(() => exposed.select()).not.toThrow();
  expect(() => exposed.resize()).not.toThrow();
  exposed.clear();
  expect(w.emitted('clear')).toHaveLength(1);
  expect(w.emitted('change')?.at(-1)).toEqual(['']);

  await w.setProps({ modelValue: '不可清空', disabled: true });
  exposed.clear();
  expect(w.emitted('update:modelValue')).toHaveLength(1);
});

test('支持 prepend、append、password-icon 和外置字数统计', async () => {
  const w = mount(Input, {
    props: { modelValue: 'secret', type: 'password', showPassword: true, maxlength: 10, showWordLimit: true, wordLimitPosition: 'outside' },
    slots: {
      prepend: () => '前置',
      append: () => '后置',
      'password-icon': ({ visible }: { visible: boolean }) => (visible ? '已显示' : '未显示')
    }
  });
  expect(w.text()).toContain('前置');
  expect(w.text()).toContain('后置');
  expect(w.text()).toContain('未显示');
  expect(w.find('.i-input__count').exists()).toBe(true);
  await w.get('button').trigger('click');
  expect(w.text()).toContain('已显示');
});

test('textarea 支持 resize 属性', () => {
  const w = mount(Input, { props: { type: 'textarea', resize: 'none' } });
  expect(w.get('textarea').attributes('style')).toContain('resize: none');
});

test('loading 显示旋转图标，loadingIcon 可自定义', () => {
  const plain = mount(Input, { props: { modelValue: 'a' } });
  expect(plain.find('.i-input__loading').exists()).toBe(false);

  const w = mount(Input, { props: { modelValue: 'a', loading: true } });
  expect(w.find('.i-input__loading-spinner').exists()).toBe(true);
  expect(w.get('input').attributes('disabled')).toBeUndefined();

  const custom = mount(Input, { props: { modelValue: 'a', loading: true, loadingIcon: 'icon-refresh' } });
  expect(custom.find('.i-input__loading .i-input__icon.icon-refresh').exists()).toBe(true);
  expect(custom.find('.i-input__loading-spinner').exists()).toBe(false);
});

test('支持自定义字符计数和输入样式', () => {
  const w = mount(Input, {
    props: {
      modelValue: '😀',
      maxlength: 2,
      showWordLimit: true,
      countGraphemes: (value: string) => Array.from(value).length,
      inputStyle: { color: 'red' }
    }
  });
  expect(w.find('.i-input__count').text()).toBe('1/2');
  expect(w.get('input').attributes('style')).toContain('color: red');
});

test('数字 0 显示清空按钮且可清空', async () => {
  const w = mount(Input, { props: { modelValue: 0, clearable: true } });
  expect(w.find('button[aria-label="清空"]').exists()).toBe(true);
  await w.get('button[aria-label="清空"]').trigger('click');
  expect(w.emitted('update:modelValue')?.[0]).toEqual(['']);
  expect(w.emitted('clear')).toHaveLength(1);
});

test('未设置 maxlength 时不显示字数统计', () => {
  const plain = mount(Input, { props: { modelValue: '内容', showWordLimit: true } });
  expect(plain.find('.i-input__count').exists()).toBe(false);
  const withLimit = mount(Input, { props: { modelValue: '内容', showWordLimit: true, maxlength: 10 } });
  expect(withLimit.find('.i-input__count').text()).toBe('2/10');
});

test('支持组件形式的前缀、后缀和清空图标', async () => {
  const Icon = { setup: () => () => '图标' };
  const w = mount(Input, {
    props: { modelValue: '内容', clearable: true, prefixIcon: Icon, suffixIcon: Icon, clearIcon: Icon },
  });
  expect(w.text()).toContain('图标');
  await w.get('[aria-label="清空"]').trigger('click');
  expect(w.text()).toContain('图标');
});

test('透传原生属性并发出键盘和组合输入事件', async () => {
  const w = mount(Input, { attrs: { name: 'username', autocomplete: 'off', inputmode: 'email' } });
  expect(w.get('input').attributes()).toMatchObject({ name: 'username', autocomplete: 'off', inputmode: 'email' });
  await w.get('input').trigger('keydown', { key: 'a' });
  await w.get('input').trigger('compositionupdate');
  expect(w.emitted('keydown')).toHaveLength(1);
  expect(w.emitted('compositionupdate')).toHaveLength(1);
});

test.each(['text', 'textarea'] as const)('公开 id 绑定到 %s 控件并响应更新和清空', async (type) => {
  const wrapper = mount(Input, { props: { id: 'first', type }, attrs: { name: 'field' } });
  const control = wrapper.get(type === 'textarea' ? 'textarea' : 'input');

  expect(wrapper.props()).toHaveProperty('id', 'first');
  expect(control.attributes()).toMatchObject({ id: 'first', name: 'field' });
  expect(wrapper.attributes('id')).toBeUndefined();
  await wrapper.setProps({ id: 'second' });
  expect(control.attributes('id')).toBe('second');
  await wrapper.setProps({ id: '' });
  expect(control.attributes('id')).toBeUndefined();
});

test('change 仅在值变化后由 Enter 或失焦触发一次', async () => {
  const w = mount(Input, { props: { modelValue: '' } });
  await w.get('input').setValue('新值');
  await w.get('input').trigger('keydown', { key: 'Enter' });
  await w.get('input').trigger('change');
  expect(w.emitted('change')).toHaveLength(1);
  await w.get('input').trigger('blur');
  expect(w.emitted('change')).toHaveLength(1);
});

test('Input 与文本域继承表单尺寸和禁用，禁用时不能清空或编辑', async () => {
  const wrapper = mount(Form, {
    props: { model: {}, size: 'large', disabled: true },
    slots: { default: () => [
      h(Input, { modelValue: '已填', clearable: true }),
      h(FormItem, { size: 'small' }, { default: () => h(Input, { type: 'textarea', clearable: true, modelValue: '已填' }) })
    ] }
  });
  const [input, textarea] = wrapper.findAllComponents(Input);
  expect(input.get('.i-input').classes()).toContain('i-control--large');
  expect(textarea.get('.i-input').classes()).toContain('i-control--small');
  for (const control of [input, textarea]) {
    expect(control.get('input,textarea').attributes('disabled')).toBeDefined();
    const clear = control.find('[aria-label="清空"]');
    if (clear.exists()) await clear.trigger('click');
    await control.get('input,textarea').trigger('input');
    expect(control.emitted('update:modelValue')).toBeUndefined();
  }
  wrapper.unmount();
});

test('禁用密码输入框不改变模型也不切换显示', async () => {
  let inputRef: { clear(): void } | undefined;
  const wrapper = mount(Form, {
    props: { model: {}, disabled: true },
    slots: { default: () => h(Input, { type: 'password', showPassword: true, modelValue: '原值', clearable: true,
      ref: (value: unknown) => { inputRef = value as typeof inputRef; } }) }
  });
  const control = wrapper.getComponent(Input);
  control.get('input').element.value = '新值';
  control.get('input').element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
  control.get('button[aria-label="显示密码"]').element.dispatchEvent(new MouseEvent('click'));
  inputRef!.clear();
  await wrapper.vm.$nextTick();
  expect(control.get('input').attributes('type')).toBe('password');
  expect(control.emitted('change')).toBeUndefined();
  expect(control.emitted('update:modelValue')).toBeUndefined();
  wrapper.unmount();
});

test('commits lazy numeric input only on change and exposes textarea styling', async () => {
  const wrapper = mount(Input, {
    props: { type: 'textarea', modelModifiers: { trim: true, number: true, lazy: true }, resize: 'none' },
    attrs: { class: 'outer', name: 'amount' }
  });
  const control = wrapper.get('textarea');
  expect(wrapper.classes()).toContain('outer');
  expect(control.classes()).not.toContain('outer');
  expect(control.attributes('name')).toBe('amount');
  control.element.value = ' 12 ';
  await control.trigger('input');
  expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  await control.trigger('change');
  expect(wrapper.emitted('update:modelValue')).toEqual([[12]]);
  expect(wrapper.vm.textareaStyle).toBeDefined();
});
