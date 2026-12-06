import { mount } from '@vue/test-utils';
import { h, ref, nextTick } from 'vue';
import { expect, test } from 'vitest';
import ColorPicker, { type ColorPickerInstance } from '..';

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
