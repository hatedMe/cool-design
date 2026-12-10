import '../../config-provider/__test__/with-zh-cn';
import { mount } from '@vue/test-utils';
import { defineComponent, h, ref } from 'vue';
import { describe, expect, test } from 'vitest';
import InputNumber from '../index';
import * as CoolDesign from '../../index';

describe('InputNumber', () => {
  test('input 事件提供解析值而不是原生事件，失焦不重复通知', async () => {
    const received: unknown[] = [];
    const wrapper = mount(InputNumber, { props: { modelValue: 1, max: 10, onInput: (value: unknown) => received.push(value) } });
    const input = wrapper.get('input');
    await input.trigger('focus');
    await input.setValue('12');
    expect(received).toEqual([12]);
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([10]);
    await input.setValue('');
    expect(received).toEqual([12, null]);
    await input.trigger('blur');
    expect(received).toEqual([12, null]);
    wrapper.unmount();
  });

  test('按钮和方向键各发送一次提交后的数值 input 事件', async () => {
    const wrapper = mount(InputNumber, { props: { modelValue: 2, step: 0.5, precision: 1 } });
    await wrapper.get('.i-input-number__increase').trigger('click');
    await wrapper.get('.i-input-number__decrease').trigger('click');
    await wrapper.get('input').trigger('keydown', { key: 'ArrowUp' });
    await wrapper.get('input').trigger('keydown', { key: 'ArrowDown' });
    expect(wrapper.emitted('input')).toEqual([[2.5], [1.5], [2.5], [1.5]]);
    wrapper.unmount();
  });

  test.each([
    { value: 10, key: 'ArrowUp' },
    { value: 0, key: 'ArrowDown' }
  ])('边界 $value 的 $key 不重复发送 input 或模型更新', async ({ value, key }) => {
    const wrapper = mount(InputNumber, { props: { modelValue: value, min: 0, max: 10 } });
    await wrapper.get('input').trigger('keydown', { key });
    await wrapper.get('input').trigger('keydown', { key });
    expect(wrapper.emitted('input')).toBeUndefined();
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    wrapper.unmount();
  });

  test.each([
    { min: 0, max: 10, key: 'ArrowDown' },
    { min: -10, max: 0, key: 'ArrowUp' }
  ])('空值在 $key 时仍可初始化到零边界', async ({ min, max, key }) => {
    const wrapper = mount(InputNumber, { props: { modelValue: null, min, max } });
    await wrapper.get('input').trigger('keydown', { key });
    expect(wrapper.emitted('input')).toEqual([[0]]);
    expect(wrapper.emitted('update:modelValue')).toEqual([[0]]);
    wrapper.unmount();
  });

  test('真实 v-model 聚焦后方向键提交不被失焦旧草稿覆盖', async () => {
    const value = ref<number | null>(2);
    const wrapper = mount({ render: () => h(InputNumber, {
      modelValue: value.value, 'onUpdate:modelValue': (next: number | null) => { value.value = next; }
    }) });
    const input = wrapper.get('input');
    await input.trigger('focus');
    await input.trigger('keydown', { key: 'ArrowUp' });
    expect(value.value).toBe(3);
    expect(input.element.value).toBe('3');
    await input.trigger('blur');
    expect(value.value).toBe(3);
    expect(wrapper.getComponent(InputNumber).emitted('change')).toEqual([[3, 2]]);
    wrapper.unmount();
  });

  test('百分比 parser 不重复解析聚焦和步进产生的内部草稿', async () => {
    const value = ref<number | null>(0.5);
    const wrapper = mount({ render: () => h(InputNumber, {
      modelValue: value.value, step: 0.1, precision: 3,
      formatter: (number: number | null) => `${(number ?? 0) * 100}%`,
      parser: (text: string) => Number.parseFloat(text) / 100,
      'onUpdate:modelValue': (next: number | null) => { value.value = next; }
    }) });
    const input = wrapper.get('input');
    await input.trigger('focus');
    await input.trigger('blur');
    expect(value.value).toBe(0.5);
    await input.trigger('focus');
    await input.trigger('keydown', { key: 'ArrowUp' });
    await input.trigger('blur');
    expect(value.value).toBe(0.6);
    await input.trigger('focus');
    await input.setValue('75%');
    await input.trigger('blur');
    expect(value.value).toBe(0.75);
    wrapper.unmount();
  });

  test('align 控制输入文字对齐并支持动态更新', async () => {
    const wrapper = mount(InputNumber);
    expect(wrapper.get('input').element.style.textAlign).toBe('center');
    await wrapper.setProps({ align: 'left' });
    expect(wrapper.get('input').element.style.textAlign).toBe('left');
    await wrapper.setProps({ align: 'right' });
    expect(wrapper.get('input').element.style.textAlign).toBe('right');
    expect(wrapper.get('input').attributes('align')).toBeUndefined();
    wrapper.unmount();
  });
  test('支持标准 v-model、默认步长和手动输入', async () => {
    const wrapper = mount(InputNumber, { props: { modelValue: 2 } });
    expect(wrapper.get('input').element.value).toBe('2');
    await wrapper.get('.i-input-number__increase ').trigger('click');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([3]);
    await wrapper.get('input').setValue('8');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([8]);
  });

  test('按 min、max、step 和 precision 约束数值', async () => {
    const wrapper = mount(InputNumber, {
      props: { modelValue: 1, min: 0, max: 2, step: 0.1, precision: 2 }
    });
    await wrapper.get('.i-input-number__increase ').trigger('click');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([1.1]);
    await wrapper.get('input').setValue('3.456');
    await wrapper.get('input').trigger('blur');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([2]);
  });

  test('step-strictly 限制为 step 的整数倍', async () => {
    const wrapper = mount(InputNumber, {
      props: { modelValue: 3, min: 3, max: 15, step: 4, stepStrictly: true }
    });
    await wrapper.get('input').setValue('8');
    await wrapper.get('input').trigger('blur');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([8]);
  });

  test('支持 controls、readonly、禁用状态和前后缀插槽', async () => {
    const wrapper = mount(InputNumber, {
      props: { modelValue: 1, controls: false, readonly: true },
      slots: { prefix: '¥', suffix: '元' }
    });
    expect(wrapper.find('.i-input-number__increase').exists()).toBe(false);
    expect(wrapper.text()).toContain('¥');
    expect(wrapper.text()).toContain('元');
    await wrapper.get('input').setValue('2');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  test('支持键盘方向键、focus、blur 和实例方法', async () => {
    const wrapper = mount(InputNumber, { props: { modelValue: 1 } });
    await wrapper.get('input').trigger('keydown', { key: 'ArrowUp' });
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([2]);
    await wrapper.get('input').trigger('focus');
    await wrapper.get('input').trigger('blur');
    expect(wrapper.emitted('focus')).toHaveLength(1);
    expect(wrapper.emitted('blur')).toHaveLength(1);
    const instance = wrapper.vm as unknown as { focus: () => void; blur: () => void };
    expect(() => instance.focus()).not.toThrow();
    expect(() => instance.blur()).not.toThrow();
  });

  test('未设置 size 时依次回退 FormItem 与全局配置', () => {
    const Host = defineComponent({
      setup: () => () => h(CoolDesign.ConfigProvider, { size: 'small' }, () => h(InputNumber, { modelValue: 1 }))
    });
    const wrapper = mount(Host);
    expect(wrapper.find('.i-input-number').classes()).toContain('i-control--small');
    wrapper.unmount();

    const fallback = mount(InputNumber, { props: { modelValue: 1 } });
    expect(fallback.find('.i-input-number').classes()).toContain('i-control--default');
  });

  test('change 携带新旧值，提交值未变化时不触发', async () => {
    const value = ref(2);
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(InputNumber, {
            modelValue: value.value,
            max: 3,
            'onUpdate:modelValue': (v: number | null) => {
              value.value = v ?? 2;
            }
          })
      })
    );
    const number = wrapper.getComponent(InputNumber);
    await wrapper.get('.i-input-number__increase').trigger('click');
    expect(number.emitted('change')!.at(-1)).toEqual([3, 2]);

    // 已到上限：继续加不产生 change。
    await wrapper.get('.i-input-number__increase').trigger('click');
    expect(number.emitted('change')).toHaveLength(1);

    // 未修改直接失焦：不产生 change。
    await wrapper.get('input').trigger('focus');
    await wrapper.get('input').trigger('blur');
    expect(number.emitted('change')).toHaveLength(1);

    // 修改后失焦：携带新旧值触发一次。
    await wrapper.get('input').setValue('1');
    await wrapper.get('input').trigger('blur');
    expect(number.emitted('change')!.at(-1)).toEqual([1, 3]);
    expect(number.emitted('change')).toHaveLength(2);
  });
});

test('InputNumber 直挂 Form 时继承尺寸和禁用', async () => {
  const wrapper = mount(CoolDesign.Form, {
    props: { model: {}, size: 'large', disabled: true },
    slots: { default: () => h(InputNumber, { modelValue: 2 }) }
  });
  const control = wrapper.getComponent(InputNumber);
  control.get('button.i-input-number__increase').element.dispatchEvent(new MouseEvent('click'));
  expect(control.emitted('update:modelValue')).toBeUndefined();
  expect(control.classes()).toContain('i-control--large');
  expect(control.get('input').attributes('disabled')).toBeDefined();
  wrapper.unmount();
});

test('InputNumber 禁用后不提交失焦草稿', async () => {
  const wrapper = mount(CoolDesign.Form, {
    props: { model: {} },
    slots: { default: () => h(InputNumber, { modelValue: 2 }) }
  });
  const control = wrapper.getComponent(InputNumber);
  const input = control.get('input');
  await input.trigger('focus');
  input.element.value = '5';
  input.element.dispatchEvent(new Event('input'));
  await wrapper.setProps({ disabled: true });
  input.element.dispatchEvent(new FocusEvent('blur'));
  expect(control.emitted('update:modelValue')).toEqual([[5]]);
  expect(control.emitted('change')).toBeUndefined();
  wrapper.unmount();
});

test('rejects scientific text through keyboard and native input while preserving decimals', async () => {
  const wrapper = mount(InputNumber, { props: { modelValue: 3, disabledScientific: true, precision: 1 } });
  const input = wrapper.get('input');
  const key = new KeyboardEvent('keydown', { key: 'e', bubbles: true, cancelable: true });
  input.element.dispatchEvent(key);
  expect(key.defaultPrevented).toBe(true);
  await input.setValue('2e3');
  expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  await input.setValue('-2.5');
  expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([-2.5]);
});

test('retains the previous display when scientific text reaches native input', async () => {
  const wrapper = mount(InputNumber, {
    props: { modelValue: 3, disabledScientific: true, parser: (text: string) => Number.parseFloat(text) }
  });
  const input = wrapper.get('input');
  await input.trigger('focus');
  await input.setValue('2E+3');
  expect(input.element.value).toBe('3');
  expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  await input.setValue('20EUR');
  expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([20]);
});
