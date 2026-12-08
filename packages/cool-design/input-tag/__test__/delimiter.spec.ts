import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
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

test.each([{ delimiter: ',' }, { delimiter: /[,;]/ }])('delimiter=$delimiter 忽略空分段且批量只通知一次', async ({ delimiter }) => {
  const wrapper = mount(InputTag, { props: { delimiter } });
  try {
    await wrapper.get('input').setValue('A,, B,');
    expect(wrapper.emitted('update:modelValue')).toEqual([[['A', 'B']]]);
    expect(wrapper.emitted('add-tag')).toEqual([[['A', 'B']]]);
    expect(wrapper.findAll('.i-input-tag__tag').map(tag => tag.text().replace('×', ''))).toEqual(['A', 'B']);
    await wrapper.get('input').setValue(' , , ');
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1);
    expect(wrapper.emitted('add-tag')).toHaveLength(1);
    expect(wrapper.findAll('.i-input-tag__tag').map(tag => tag.text().replace('×', ''))).toEqual(['A', 'B']);
  } finally {
    wrapper.unmount();
  }
});

test.each(['input', 'paste'])('max 已满时 %s 多段不新增模型或 add-tag', async (action) => {
  const wrapper = mount(InputTag, { props: { modelValue: ['saved'], delimiter: ',', max: 1 } });
  try {
    const input = wrapper.get('input');
    if (action === 'input') await input.setValue('A,B');
    else {
      const event = new Event('paste', { bubbles: true, cancelable: true });
      Object.defineProperty(event, 'clipboardData', { value: { getData: () => 'A,B' } });
      input.element.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    }
    await nextTick();
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    expect(wrapper.emitted('add-tag')).toBeUndefined();
    expect(wrapper.findAll('.i-input-tag__tag')).toHaveLength(1);
    expect(wrapper.get('.i-input-tag__tag').text()).toContain('saved');
  } finally {
    wrapper.unmount();
  }
});

test.each(['input', 'paste'])('仅剩一个容量时 %s 多段只添加第一项并发送字符串事件', async (action) => {
  const wrapper = mount(InputTag, { props: { modelValue: ['saved'], delimiter: ',', max: 2 } });
  try {
    const input = wrapper.get('input');
    if (action === 'input') await input.setValue('A,B,C');
    else {
      const event = new Event('paste', { bubbles: true, cancelable: true });
      Object.defineProperty(event, 'clipboardData', { value: { getData: () => 'A,B,C' } });
      input.element.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    }
    await nextTick();
    expect(wrapper.findAll('.i-input-tag__tag').map(tag => tag.text().replace('×', ''))).toEqual(['saved', 'A']);
    expect(wrapper.emitted('update:modelValue')).toEqual([[['saved', 'A']]]);
    expect(wrapper.emitted('add-tag')).toEqual([['A']]);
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
