import { mount } from '@vue/test-utils';
import { expect, test } from 'vitest';
import InputTag from '..';

test.each(['.', /[;,]/])('delimiter=%s 将多段输入全部收为标签', async (delimiter) => {
  const wrapper = mount(InputTag, { props: { delimiter } });
  try {
    await wrapper.get('input').setValue(typeof delimiter === 'string' ? 'Alpha.Beta.Gamma' : 'Alpha;Beta,Gamma');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([['Alpha', 'Beta', 'Gamma']]);
    expect(wrapper.get('input').element.value).toBe('');
    expect(wrapper.emitted('add-tag')).toEqual([[['Alpha', 'Beta', 'Gamma']]]);
  } finally {
    wrapper.unmount();
  }
});

test('字符串分隔符按字面量匹配而不是正则', async () => {
  const wrapper = mount(InputTag, { props: { delimiter: '.' } });
  try {
    await wrapper.get('input').setValue('Alpha');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    expect(wrapper.get('input').element.value).toBe('Alpha');
  } finally {
    wrapper.unmount();
  }
});

test('粘贴多段替换输入选区并遵守 max', async () => {
  const wrapper = mount(InputTag, { props: { modelValue: ['saved'], delimiter: ',', max: 3 } });
  try {
    const input = wrapper.get('input');
    await input.setValue('leftOLDright');
    input.element.setSelectionRange(4, 7);
    const event = new Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'clipboardData', { value: { getData: () => 'A,B,C' } });
    input.element.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([['saved', 'leftA', 'B']]);
    expect(wrapper.emitted('input')?.at(-1)).toEqual(['leftA,B,Cright']);
    expect(wrapper.emitted('add-tag')).toEqual([[['leftA', 'B']]]);
  } finally {
    wrapper.unmount();
  }
});
