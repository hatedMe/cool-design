import { defineComponent, h, reactive, ref } from 'vue';
import { mount } from '@vue/test-utils';
import { expect, test } from 'vitest';
import Checkbox from '../index';
import CheckboxGroup from '../group';
import * as CoolDesign from '../../index';

test('CheckboxButton checked 初始化独立状态，之后可取消和重新选中', async () => {
  const wrapper = mount(CoolDesign.CheckboxButton, { props: { checked: true, trueValue: 'on', falseValue: 'off' } });
  expect(wrapper.classes()).toContain('is-checked');
  expect(wrapper.emitted('update:modelValue')).toEqual([['on']]);
  expect(wrapper.emitted('change')).toBeUndefined();
  await wrapper.trigger('click');
  expect(wrapper.classes()).not.toContain('is-checked');
  expect(wrapper.emitted('change')?.at(-1)).toEqual(['off']);
  await wrapper.trigger('click');
  expect(wrapper.classes()).toContain('is-checked');
  expect(wrapper.emitted('change')?.at(-1)).toEqual(['on']);
  wrapper.unmount();
});

test('CheckboxButton checked 不覆盖受控值，受控状态仍由父级决定', async () => {
  const wrapper = mount(CoolDesign.CheckboxButton, { props: { checked: true, modelValue: false } });
  expect(wrapper.emitted('update:modelValue')).toEqual([[true]]);
  expect(wrapper.classes()).not.toContain('is-checked');
  await wrapper.setProps({ modelValue: true });
  expect(wrapper.classes()).toContain('is-checked');
  await wrapper.trigger('click');
  expect(wrapper.classes()).toContain('is-checked');
  expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([false]);
  await wrapper.setProps({ modelValue: false });
  expect(wrapper.classes()).not.toContain('is-checked');
  wrapper.unmount();
});

test('CheckboxButton checked 将初始选项加入分组且不重复，后续服从分组模型', async () => {
  const selected = reactive(['a']);
  const wrapper = mount(CheckboxGroup, {
    props: { modelValue: selected },
    slots: { default: () => [
      h(CoolDesign.CheckboxButton, { value: 'a', checked: true }),
      h(CoolDesign.CheckboxButton, { value: 'b', checked: true })
    ] }
  });
  expect(selected).toEqual(['a', 'b']);
  expect(wrapper.findAll('button').every((button) => button.classes().includes('is-checked'))).toBe(true);
  selected.splice(0);
  await wrapper.vm.$nextTick();
  expect(wrapper.findAll('button').some((button) => button.classes().includes('is-checked'))).toBe(false);
  wrapper.unmount();
});

test('CheckboxGroup 使用数组模型并限制禁用项', async () => {
  const wrapper = mount(CheckboxGroup, {
    props: { modelValue: ['a'], min: 1, max: 2 },
    slots: { default: () => [h(Checkbox, { value: 'a' }), h(Checkbox, { value: 'b' })] }
  });
  expect(wrapper.findAll('input')[0].element.checked).toBe(true);
  await wrapper.findAll('input')[0].setValue(false);
  expect(wrapper.emitted('update:modelValue')?.length ?? 0).toBe(0);
  await wrapper.findAll('input')[1].setValue(true);
  expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([['a', 'b']]);
});

test('Checkbox 支持 label、size 和 true/false value', async () => {
  const model = ref('off');
  const wrapper = mount(Checkbox, {
    props: {
      modelValue: model.value,
      label: '通知',
      size: 'large',
      trueValue: 'on',
      falseValue: 'off',
      'onUpdate:modelValue': (value: string) => {
        model.value = value;
        wrapper.setProps({ modelValue: value });
      }
    }
  });
  expect(wrapper.text()).toBe('通知');
  expect(wrapper.find('input').classes()).toContain('is-large');
  await wrapper.find('input').setValue(true);
  expect(model.value).toBe('on');
  expect(wrapper.find('input').element.checked).toBe(true);
});

test('Checkbox 的 validate-event 为 false 时仍然触发 change', async () => {
  const wrapper = mount(Checkbox, { props: { modelValue: false, validateEvent: false } });
  await wrapper.find('input').trigger('change');
  expect(wrapper.emitted('change')).toHaveLength(1);
});

test('CheckboxButton 支持独立值和 CheckboxGroup 数组值', async () => {
  const Button = (await import('../button')).default;
  const single = mount(Button, { props: { modelValue: false, label: '独立' } });
  await single.find('button').trigger('click');
  expect(single.emitted('update:modelValue')?.[0]).toEqual([true]);

  const group = mount(CheckboxGroup, {
    props: { modelValue: ['a'] },
    slots: { default: () => [h(Button, { value: 'a', label: 'A' }), h(Button, { value: 'b', label: 'B' })] }
  });
  expect(group.findAll('button')[0].classes()).toContain('is-checked');
  await group.findAll('button')[1].trigger('click');
  expect(group.emitted('update:modelValue')?.[0]).toEqual([['a', 'b']]);
});

test('CheckboxGroup 的 options 支持字段映射函数和对象值比较', async () => {
  const wrapper = mount(CheckboxGroup, {
    props: {
      modelValue: [{ id: 1 }],
      options: [{ id: 1, name: 'A', locked: false }, { id: 2, name: 'B', locked: false }],
      props: {
        value: (option: Record<string, unknown>) => ({ id: option.id }),
        label: (option: Record<string, unknown>) => String(option.name),
        disabled: (option: Record<string, unknown>) => Boolean(option.locked)
      }
    }
  });
  expect(wrapper.findAll('input')[0].element.checked).toBe(true);
  expect(wrapper.findAll('label')[0].text()).toContain('A');
  await wrapper.findAll('input')[0].setValue(false);
  expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([[]]);
});

test('CheckboxGroup 支持 tag、options、props 和 button 类型', async () => {
  const wrapper = mount(CheckboxGroup, {
    props: {
      tag: 'section',
      type: 'button',
      options: [
        { code: 'a', text: 'A', blocked: false },
        { code: 'b', text: 'B', blocked: true }
      ],
      props: { value: 'code', label: 'text', disabled: 'blocked' },
      modelValue: ['a']
    }
  });
  expect(wrapper.element.tagName).toBe('SECTION');
  expect(wrapper.findAll('button')[0].text()).toBe('A');
  expect(wrapper.findAll('button')[0].classes()).toContain('is-checked');
  expect(wrapper.findAll('button')[1].attributes('disabled')).toBeDefined();
});

test('CheckboxGroup 的 min 和 max 动态更新后仍然生效', async () => {
  const max = ref(1);
  const values = ref<string[]>([]);
  const wrapper = mount(CheckboxGroup, {
    props: {
      modelValue: values.value,
      max: max.value,
      'onUpdate:modelValue': (value: string[]) => {
        values.value = value;
        wrapper.setProps({ modelValue: value });
      }
    },
    slots: { default: () => [h(Checkbox, { value: 'a' }), h(Checkbox, { value: 'b' })] }
  });
  max.value = 2;
  await wrapper.setProps({ max: max.value });
  await wrapper.findAll('input')[0].setValue(true);
  await wrapper.findAll('input')[1].setValue(true);
  expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([['a', 'b']]);
});

test('表单内继承 size 与禁用，无表单时回退全局尺寸', async () => {
  const model = reactive({ accepted: false });
  const Host = defineComponent({
    setup: () => () =>
      h(CoolDesign.Form, { model, size: 'large', disabled: true }, () =>
        h(CoolDesign.FormItem, { prop: 'accepted', label: '接受' }, () => [
          h(CoolDesign.Checkbox, { modelValue: model.accepted, label: '接受协议' }),
          h(CoolDesign.CheckboxButton, { modelValue: model.accepted, label: '按钮式' })
        ])
      )
  });
  const wrapper = mount(Host);
  const label = wrapper.find('.i-checkbox');
  const button = wrapper.find('.i-checkbox-button');
  expect(label.classes()).toContain('is-large');
  expect(button.classes()).toContain('is-large');
  expect(wrapper.find('input[type="checkbox"]').attributes('disabled')).toBeDefined();
  expect(button.attributes('disabled')).toBeDefined();
  wrapper.unmount();

  const GlobalHost = defineComponent({
    setup: () => () => h(CoolDesign.ConfigProvider, { size: 'small' }, () => h(CoolDesign.Checkbox, { label: '小尺寸' }))
  });
  const global = mount(GlobalHost);
  expect(global.find('.i-checkbox').classes()).toContain('is-small');
  global.unmount();

  const fallback = mount(Checkbox, { props: { label: '默认' } });
  expect(fallback.find('.i-checkbox').classes()).not.toContain('is-small');
  expect(fallback.find('.i-checkbox').classes()).not.toContain('is-large');
});

test('Checkbox 和 CheckboxButton 继承直挂 Form 的禁用和尺寸', () => {
  const wrapper = mount(CoolDesign.Form, {
    props: { model: {}, disabled: true, size: 'small' },
    slots: { default: () => [
      h(Checkbox, { modelValue: false }),
      h(CoolDesign.CheckboxButton, { modelValue: false }),
      h(CheckboxGroup, { modelValue: [], options: [{ value: 'a', label: 'A' }] })
    ] }
  });
  const button = wrapper.getComponent(CoolDesign.CheckboxButton);
  expect(button.classes()).toContain('is-small');
  expect(button.attributes('disabled')).toBeDefined();
  expect(wrapper.getComponent(Checkbox).classes()).toContain('is-small');
  const native = wrapper.findAll('input[type="checkbox"]');
  expect(native.length).toBeGreaterThan(0);
  for (const input of native) expect(input.attributes('disabled')).toBeDefined();
  wrapper.unmount();
});

test('CheckboxGroup 未设置尺寸时保留更近的 FormItem 尺寸', () => {
  const wrapper = mount(CoolDesign.Form, {
    props: { model: {}, size: 'small' },
    slots: { default: () => h(CheckboxGroup, {}, {
      default: () => h(CoolDesign.FormItem, { size: 'large' }, {
        default: () => h(Checkbox, { value: 'a' })
      })
    }) }
  });
  expect(wrapper.getComponent(Checkbox).classes()).toContain('is-large');
  wrapper.unmount();
});

test('supports legacy labels and prefers explicit checked values', async () => {
  const wrapper = mount(Checkbox, { props: { modelValue: 2, trueLabel: 2, trueValue: 3, falseLabel: 0 } });
  expect(wrapper.get('input').element.checked).toBe(true);
  await wrapper.get('input').setValue(false);
  expect(wrapper.emitted('update:modelValue')).toEqual([[0]]);
});

test('uses legacy label only when group value is omitted', async () => {
  const wrapper = mount(CheckboxGroup, {
    props: { modelValue: [7] },
    slots: { default: () => [
      h(Checkbox, { label: 7 }),
      h(Checkbox, { value: false, label: 7 })
    ] }
  });
  const inputs = wrapper.findAll('input');
  expect(inputs.map((input) => input.element.checked)).toEqual([true, false]);
  await inputs[1].setValue(true);
  expect(wrapper.emitted('update:modelValue')).toEqual([[[7, false]]]);
});

test('disables add and remove at the configured selection limits', () => {
  const wrapper = mount(CheckboxGroup, {
    props: { modelValue: ['a'], min: 1, max: 1 },
    slots: { default: () => [h(Checkbox, { value: 'a' }), h(Checkbox, { value: 'b' })] }
  });
  expect(wrapper.findAll('input').map(({ element }) => [element.checked, element.disabled]))
    .toEqual([[true, true], [false, true]]);
});
