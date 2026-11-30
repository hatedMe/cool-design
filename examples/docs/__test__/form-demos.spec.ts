import { afterEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import Tags from '../../../packages/cool-design/input-tag/demo/advanced.vue';
import SelectV2Demo from '../../../packages/cool-design/select-v2/demo/advanced.vue';
import DynamicForm from '../../../packages/cool-design/form/demo/advanced.vue';
import AutocompleteDemo from '../../../packages/cool-design/autocomplete/demo/advanced.vue';
import Nested from '../../../packages/cool-design/form/demo/nested.vue';

describe('表单演示真实交互', () => {
  it('嵌套字段先显示必填错误，填写后校验通过', async () => {
    const wrapper = mount(Nested);
    await wrapper.get('button').trigger('click');
    await flushPromises();
    expect(wrapper.find('.i-form-item__error').text()).toBe('请输入联系人');
    await wrapper.get('input').setValue('小明');
    await wrapper.get('button').trigger('click');
    await flushPromises();
    expect(wrapper.find('.i-form-item__error').exists()).toBe(false);
    expect(wrapper.get('[role="status"]').text()).toContain('校验通过');
    wrapper.unmount();
  });
});

const wrappers: ReturnType<typeof mount>[] = [];
afterEach(() => {
  wrappers.forEach((wrapper) => wrapper.unmount());
  wrappers.length = 0;
  vi.useRealTimers();
});

describe('新增高级演示关键交互', () => {
  it('拖动标签后顺序反馈随绑定值更新', async () => {
    const wrapper = mount(Tags);
    wrappers.push(wrapper);
    const tags = wrapper.findAll('[draggable="true"]');
    await tags[0].trigger('dragstart');
    await tags[2].trigger('drop');
    expect(wrapper.get('[role="status"]').text()).toContain('TypeScript → Vite → Vue');
  });

  it('自定义 SelectV2 标签删除按钮实际移除值', async () => {
    const wrapper = mount(SelectV2Demo);
    wrappers.push(wrapper);
    const remove = wrapper.findAll('button').find((button) => button.text() === 'Vue ×')!;
    await remove.trigger('click');
    expect(wrapper.findAll('p').some((p) => p.text() === 'Vite、TypeScript')).toBe(true);
  });

  it('动态新增字段参与必填校验，删除后不再阻止通过', async () => {
    const wrapper = mount(DynamicForm);
    wrappers.push(wrapper);
    const button = (text: string) => wrapper.findAll('button').find((item) => item.text() === text)!;
    await wrapper.get('input[type="text"]').setValue('20');
    await wrapper.get('input[type="text"]').trigger('blur');
    const name = wrapper.get('.i-input input');
    await name.setValue('小明');
    await button('新增联系人').trigger('click');
    await button('校验全部字段').trigger('click');
    await flushPromises();
    expect(wrapper.text()).toContain('请输入联系人姓名');
    await button('删除联系人 2').trigger('click');
    await button('校验全部字段').trigger('click');
    await flushPromises();
    expect(wrapper.get('[role="status"]').text()).toBe('校验通过');
  });

  it('远程建议先展示加载，再选中真实候选', async () => {
    vi.useFakeTimers();
    const wrapper = mount(AutocompleteDemo, { attachTo: document.body });
    wrappers.push(wrapper);
    const input = wrapper.get('input');
    await input.trigger('focus');
    await input.setValue('vit');
    await vi.advanceTimersByTimeAsync(300);
    await flushPromises();
    expect(document.body.textContent).toContain('正在查找建议');
    await vi.advanceTimersByTimeAsync(400);
    await flushPromises();
    const option = document.body.querySelector<HTMLElement>('[role="option"]')!;
    expect(option.textContent).toContain('Vite');
    option.click();
    await flushPromises();
    expect(wrapper.get('[role="status"]').text()).toContain('选中：Vite');
  });
});
