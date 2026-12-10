import { afterEach, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import LocaleDemo from '../../../packages/cool-design/config-provider/demo/locale.vue';
import OptionsDemo from '../../../packages/cool-design/config-provider/demo/options.vue';
import RangeDemo from '../../../packages/cool-design/date-picker/demo/range.vue';
import InfiniteDemo from '../../../packages/cool-design/scrollbar/demo/infinite.vue';
import { ElMessage, Scrollbar } from '../../../packages/cool-design';

afterEach(() => ElMessage.closeAll());

it('滚动条到底部后追加数据，暂停和卸载会阻止后续加载', async () => {
  vi.useFakeTimers();
  const wrapper = mount(InfiniteDemo);
  try {
    const scrollbar = wrapper.getComponent(Scrollbar);
    scrollbar.vm.$emit('end-reached', 'top');
    await vi.advanceTimersByTimeAsync(500);
    expect(wrapper.findAll('.i-scrollbar__view > p')).toHaveLength(16);
    scrollbar.vm.$emit('end-reached', 'bottom');
    await vi.advanceTimersByTimeAsync(500);
    expect(wrapper.findAll('.i-scrollbar__view > p')).toHaveLength(26);
    await wrapper.get('[role="switch"]').setValue(true);
    scrollbar.vm.$emit('end-reached', 'bottom');
    await vi.advanceTimersByTimeAsync(500);
    expect(wrapper.findAll('.i-scrollbar__view > p')).toHaveLength(26);
    await wrapper.get('[role="switch"]').setValue(false);
    scrollbar.vm.$emit('end-reached', 'bottom');
  } finally {
    wrapper.unmount();
    expect(vi.getTimerCount()).toBe(0);
    vi.useRealTimers();
  }
});

it('语言演示切换后同步更新选择器占位文案', async () => {
  const wrapper = mount(LocaleDemo);
  try {
    const before = wrapper.get('[role="combobox"]').text();
    await wrapper.get('[role="switch"]').setValue(true);
    expect(wrapper.get('[role="combobox"]').text()).not.toBe(before);
  } finally {
    wrapper.unmount();
  }
});

it('配置演示的重复消息确实使用全局合并设置', async () => {
  const wrapper = mount(OptionsDemo);
  try {
    const button = wrapper.findAll('button').find((item) => item.text() === '合并消息')!;
    await button.trigger('click');
    await button.trigger('click');
    expect(document.querySelectorAll('.i-message')).toHaveLength(1);
    expect(document.querySelector('.i-message')?.textContent).toContain('2');
  } finally {
    wrapper.unmount();
  }
});

it('范围演示的快捷选项更新起止日期并显示绑定值', async () => {
  const wrapper = mount(RangeDemo, { attachTo: document.body });
  try {
    await wrapper.find('input').trigger('focus');
    await flushPromises();
    const shortcut = Array.from(document.querySelectorAll('button')).find((item) => item.textContent === '最近七天');
    expect(shortcut).toBeDefined();
    shortcut!.click();
    await flushPromises();
    expect(wrapper.get('output').text()).not.toContain('未选择');
    expect(wrapper.findAll('input')[0].element.value).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(wrapper.findAll('input')[1].element.value).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  } finally {
    wrapper.unmount();
  }
});
