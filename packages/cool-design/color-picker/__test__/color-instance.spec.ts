import { mount } from '@vue/test-utils';
import { h, ref, nextTick } from 'vue';
import { expect, test } from 'vitest';
import ColorPicker, { type ColorPickerInstance } from '..';

test.each([
  { stage: '未打开', persistent: true },
  { stage: '打开', persistent: true },
  { stage: '隐藏保留', persistent: true },
  { stage: '关闭卸载', persistent: false }
])('公开颜色通道在$stage阶段保持一致并在重开后重置', async ({ stage, persistent }) => {
  const picker = ref<ColorPickerInstance>();
  const wrapper = mount(() => h(ColorPicker, {
    ref: picker, modelValue: '#ff0000', teleported: false, persistent
  }));
  try {
    if (stage !== '未打开') {
      picker.value!.show();
      await nextTick();
      if (stage !== '打开') {
        picker.value!.hide();
        await nextTick();
      }
    }
    expect(wrapper.find('[role="dialog"]').exists()).toBe(stage === '打开' || stage === '隐藏保留');
    if (stage === '打开' || stage === '隐藏保留') {
      expect(wrapper.get('[role="dialog"]').attributes('aria-hidden')).toBe(stage === '打开' ? undefined : 'true');
      expect(wrapper.get<HTMLElement>('[role="dialog"]').element.style.display).toBe(stage === '打开' ? '' : 'none');
    }
    const color = picker.value!.color;
    color.set('hue', 120);
    color.set('saturation', 50);
    color.set('value', 80);
    color.set('alpha', 100);
    await nextTick();
    await nextTick();
    expect(color.get('hue')).toBe(120);
    expect(color.get('saturation')).toBe(50);
    expect(color.get('value')).toBe(80);
    expect(color.get('alpha')).toBe(100);
    expect(color.value).toBe('#66cc66');
    expect(color.toRgb()).toEqual({ r: 102, g: 204, b: 102, a: 1 });
    if (stage === '打开') {
      picker.value!.hide();
      await nextTick();
    }
    picker.value!.show();
    await nextTick();
    await nextTick();
    expect(color.value).toBe('#ff0000');
    expect(color.toRgb()).toEqual({ r: 255, g: 0, b: 0, a: 1 });
    expect(wrapper.get<HTMLInputElement>('.i-color-picker-editor input[type="text"]').element.value).toBe('#ff0000');
    color.set('hue', 120);
    await nextTick();
    await nextTick();
    expect(wrapper.get<HTMLButtonElement>('.i-color-picker__trigger').element.style.backgroundColor).toBe('rgb(0, 255, 0)');
    await wrapper.get('.i-color-picker__confirm').trigger('click');
    expect(wrapper.getComponent(ColorPicker).emitted('update:modelValue')).toEqual([['#00ff00']]);
    expect(wrapper.getComponent(ColorPicker).emitted('change')).toEqual([['#00ff00']]);
  } finally {
    wrapper.unmount();
  }
});

test.each([
  { stage: '未打开', persistent: true },
  { stage: '打开', persistent: true },
  { stage: '隐藏保留', persistent: true },
  { stage: '关闭卸载', persistent: false }
])('rgba 通道在$stage阶段使用同一颜色并遵守 disabled', async ({ stage, persistent }) => {
  const picker = ref<ColorPickerInstance>();
  const disabled = ref(false);
  const wrapper = mount(() => h(ColorPicker, {
    ref: picker, disabled: disabled.value, modelValue: 'rgba(255, 0, 0, 1)', showAlpha: true, colorFormat: 'rgb', teleported: false, persistent
  }));
  try {
    if (stage !== '未打开') {
      picker.value!.show();
      await nextTick();
      if (stage !== '打开') {
        picker.value!.hide();
        await nextTick();
      }
    }
    expect(wrapper.find('[role="dialog"]').exists()).toBe(stage === '打开' || stage === '隐藏保留');
    if (stage === '打开' || stage === '隐藏保留') {
      expect(wrapper.get('[role="dialog"]').attributes('aria-hidden')).toBe(stage === '打开' ? undefined : 'true');
      expect(wrapper.get<HTMLElement>('[role="dialog"]').element.style.display).toBe(stage === '打开' ? '' : 'none');
    }
    const color = picker.value!.color;
    color.set('hue', 240);
    color.set('saturation', 50);
    color.set('value', 80);
    color.set('alpha', 50);
    await nextTick();
    await nextTick();
    expect(color.value).toBe('rgba(102, 102, 204, 0.5)');
    expect(color.toRgb()).toEqual({ r: 102, g: 102, b: 204, a: 0.5 });
    expect(color.get('hue')).toBe(240);
    expect(color.get('saturation')).toBe(50);
    expect(color.get('value')).toBe(80);
    expect(color.get('alpha')).toBe(50);
    color.clear();
    await nextTick();
    await nextTick();
    expect(color.value).toBe('');
    expect(color.toRgb()).toEqual({ r: 255, g: 255, b: 255, a: 0 });

    color.fromString('rgba(255, 0, 0, 1)');
    await nextTick();
    await nextTick();
    const component = wrapper.getComponent(ColorPicker);
    disabled.value = true;
    await nextTick();
    await nextTick();
    const before = color.value;
    const beforeRgb = color.toRgb();
    for (const channel of ['hue', 'saturation', 'value', 'alpha'] as const) {
      color.set(channel, 25);
      await nextTick();
      expect(color.value).toBe(before);
      expect(color.toRgb()).toEqual(beforeRgb);
    }
    color.set({ hue: 120, saturation: 50, value: 50, alpha: 75 });
    await nextTick();
    expect(color.value).toBe(before);
    expect(color.toRgb()).toEqual(beforeRgb);
    color.fromString('#00ff00');
    await nextTick();
    expect(color.value).toBe(before);
    expect(color.toRgb()).toEqual(beforeRgb);
    color.clear();
    await nextTick();
    expect(color.value).toBe(before);
    expect(color.toRgb()).toEqual(beforeRgb);
    expect(component.emitted('update:modelValue')).toBeUndefined();
    picker.value!.show();
    await nextTick();
    expect(wrapper.get('.i-color-picker__trigger').attributes('aria-expanded')).toBe('false');
  } finally {
    wrapper.unmount();
  }
});

test('受控 rgba 四通道草稿的预览确认与下次重开使用同一提交值', async () => {
  const picker = ref<ColorPickerInstance>();
  const model = ref<string | number | boolean | null | undefined>('rgba(255, 0, 0, 1)');
  const wrapper = mount(() => h(ColorPicker, {
    ref: picker, modelValue: model.value, showAlpha: true, colorFormat: 'rgb', teleported: false,
    'onUpdate:modelValue': (value: string | number | boolean | null | undefined) => { model.value = value; }
  }));
  try {
    picker.value!.show();
    await nextTick();
    const color = picker.value!.color;
    color.set({ hue: 240, saturation: 50, value: 80, alpha: 50 });
    await nextTick();
    await nextTick();
    const component = wrapper.getComponent(ColorPicker);
    expect(color.value).toBe('rgba(102, 102, 204, 0.5)');
    expect(color.toRgb()).toEqual({ r: 102, g: 102, b: 204, a: 0.5 });
    expect(wrapper.get<HTMLButtonElement>('.i-color-picker__trigger').element.style.backgroundColor).toBe('rgba(102, 102, 204, 0.5)');
    expect(component.emitted('active-change')).toEqual([['rgba(102, 102, 204, 0.5)']]);
    expect(component.emitted('update:modelValue')).toBeUndefined();
    expect(model.value).toBe('rgba(255, 0, 0, 1)');
    await wrapper.get('.i-color-picker__confirm').trigger('click');
    await nextTick();
    expect(model.value).toBe('rgba(102, 102, 204, 0.5)');
    expect(component.emitted('update:modelValue')).toEqual([['rgba(102, 102, 204, 0.5)']]);
    expect(component.emitted('change')).toEqual([['rgba(102, 102, 204, 0.5)']]);
    color.fromString('#00ff00');
    await nextTick();
    expect(color.value).toBe('rgb(0, 255, 0)');
    expect(color.toRgb()).toEqual({ r: 0, g: 255, b: 0, a: 1 });
    expect(model.value).toBe('rgba(102, 102, 204, 0.5)');
    picker.value!.show();
    await nextTick();
    await nextTick();
    expect(color.value).toBe('rgba(102, 102, 204, 0.5)');
    expect(wrapper.get<HTMLInputElement>('.i-color-picker-editor input[type="text"]').element.value).toBe('rgba(102, 102, 204, 0.5)');
    expect(wrapper.get<HTMLButtonElement>('.i-color-picker__trigger').element.style.backgroundColor).toBe('rgba(102, 102, 204, 0.5)');
    expect(component.emitted('change')).toHaveLength(1);
  } finally {
    wrapper.unmount();
  }
});

test('公开 color 在挂载前透明度值与空值保持一致', () => {
  const picker = ref<ColorPickerInstance>();
  const wrapper = mount(() => h(ColorPicker, { ref: picker, modelValue: '#ff0000', showAlpha: true }));
  try {
    picker.value!.color.set('alpha', 25);
    expect(picker.value!.color.value).toBe('#ff000040');
    expect(picker.value!.color.toRgb().a).toBe(0.25);
    picker.value!.color.clear();
    expect(picker.value!.color.value).toBe('');
    expect(picker.value!.color.toRgb()).toEqual({ r: 255, g: 255, b: 255, a: 0 });
  } finally { wrapper.unmount(); }
});

test('空模型的公开颜色为空，面板清空与重开重置保持同步', async () => {
  const picker = ref<ColorPickerInstance>();
  const wrapper = mount(() => h(ColorPicker, { ref: picker, modelValue: null, teleported: false }));
  try {
    expect(picker.value!.color.value).toBe('');
    picker.value!.show();
    await nextTick();
    picker.value!.color.clear();
    await nextTick();
    expect(picker.value!.color.value).toBe('');
  } finally { wrapper.unmount(); }
});

test('隐藏面板修改公开颜色后重开与预览保持一致', async () => {
  const picker = ref<ColorPickerInstance>();
  const wrapper = mount(() => h(ColorPicker, { ref: picker, modelValue: '#ff0000', teleported: false }));
  try {
    picker.value!.show(); await nextTick();
    picker.value!.hide(); await nextTick();
    picker.value!.color.fromString('#00ff00'); await nextTick();
    picker.value!.show(); await nextTick(); await nextTick();
    expect(picker.value!.color.toRgb()).toMatchObject({ r: 255, g: 0, b: 0 });
  } finally { wrapper.unmount(); }
});

test('非空颜色在面板挂载后通过公开 clear 清空', async () => {
  const picker = ref<ColorPickerInstance>();
  const wrapper = mount(() => h(ColorPicker, { ref: picker, modelValue: '#ff0000', teleported: false }));
  try {
    picker.value!.show(); await nextTick();
    picker.value!.color.clear(); await nextTick(); await nextTick();
    expect(picker.value!.color.value).toBe('');
    expect(picker.value!.color.toRgb()).toEqual({ r: 255, g: 255, b: 255, a: 0 });
  } finally { wrapper.unmount(); }
});

test('公开 color 对象在面板打开前可读取并与面板同步', async () => {
  const picker = ref<ColorPickerInstance>();
  const wrapper = mount(() => h(ColorPicker, { ref: picker, modelValue: '#ff0000', teleported: false }));
  try {
    expect(picker.value!.color.toRgb()).toMatchObject({ r: 255, g: 0, b: 0 });
    picker.value!.show();
    await nextTick();
    picker.value!.color.fromString('#00ff00');
    await nextTick();
    expect(picker.value!.color.toRgb()).toMatchObject({ r: 0, g: 255, b: 0 });
    expect(wrapper.findComponent(ColorPicker).emitted('active-change')?.at(-1)).toEqual(['#00ff00']);
  } finally {
    wrapper.unmount();
  }
});
