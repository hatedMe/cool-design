import { mount } from '@vue/test-utils';
import { createTextVNode, defineComponent, h, markRaw, nextTick, ref, watch } from 'vue';
import { describe, expect, test, vi } from 'vitest';

import Button from '..';
import ButtonGroup from '../group';
import Form from '../../form/form';
import FormItem from '../../form-item/form-item';
import ConfigProvider from '../../config-provider';

describe('test `Button` component', () => {
  test('renders a component', async () => {
    const wrapper = mount(Button);
    expect(wrapper.exists()).toBeTruthy();
  });
  test('渲染原生按钮和插槽，禁用及加载时不触发点击', async () => {
    const wrapper = mount(Button, { slots: { default: '保存' } });
    expect(wrapper.element.tagName).toBe('BUTTON');
    expect(wrapper.text()).toBe('保存');
    expect(wrapper.attributes('type')).toBe('button');
    await wrapper.trigger('click');
    expect(wrapper.emitted('click')).toHaveLength(1);
    await wrapper.setProps({ disabled: true });
    await wrapper.trigger('click');
    expect(wrapper.emitted('click')).toHaveLength(1);
    await wrapper.setProps({ disabled: false, loading: true });
    await wrapper.trigger('click');
    expect(wrapper.emitted('click')).toHaveLength(1);
  });
  test('尺寸依次继承按钮组、表单项、表单和全局并响应更新', async () => {
    const buttonSize = ref<'small' | 'large'>();
    const groupSize = ref<'small' | 'large'>();
    const fieldSize = ref<'small' | 'large'>('small');
    const formSize = ref<'small' | 'large'>('large');
    const wrapper = mount({ render: () => h(Form, { model: {}, size: formSize.value }, {
      default: () => h(FormItem, { size: fieldSize.value }, {
        default: () => h(ButtonGroup, { size: groupSize.value }, {
          default: () => h(Button, { size: buttonSize.value })
        })
      })
    }) });
    const button = wrapper.getComponent(Button);
    expect(button.classes()).toContain('i-button--small');
    fieldSize.value = undefined;
    await nextTick();
    expect(button.classes()).toContain('i-button--large');
    groupSize.value = 'small';
    await nextTick();
    expect(button.classes()).toContain('i-button--small');
    buttonSize.value = 'large';
    await nextTick();
    expect(button.classes()).toContain('i-button--large');
    buttonSize.value = undefined;
    groupSize.value = undefined;
    formSize.value = undefined;
    await nextTick();
    expect(button.classes()).toContain('i-button--default');
    wrapper.unmount();
  });

  test('全局尺寸响应更新且显式 default/normal 覆盖上级并同步公开 size', async () => {
    const globalSize = ref<'small' | 'large'>('small');
    const localSize = ref<'default' | 'normal'>();
    const instance = ref<InstanceType<typeof Button>>();
    const wrapper = mount({ render: () => h(ConfigProvider, { size: globalSize.value }, {
      default: () => h(Button, { ref: instance, size: localSize.value })
    }) });
    const button = wrapper.getComponent(Button);
    expect(instance.value?.size).toBe('small');
    globalSize.value = 'large';
    await nextTick();
    expect(instance.value?.size).toBe('large');
    for (const size of ['default', 'normal'] as const) {
      localSize.value = size;
      await nextTick();
      expect(button.classes()).toContain('i-button--default');
      expect(instance.value?.size).toBe('default');
    }
    wrapper.unmount();
  });

  test('动态修改尺寸同步更新', async () => {
    const wrapper = mount(Button, { props: { size: 'small' } });
    expect(wrapper.classes()).toContain('i-button--small');
    await wrapper.setProps({ size: 'large' });
    expect(wrapper.classes()).toContain('i-button--large');
  });
  test('支持常见的外观属性和图标', () => {
    const wrapper = mount(Button, {
      props: {
        type: 'info',
        plain: true,
        text: true,
        link: true,
        round: true,
        circle: true,
        dashed: true,
        color: '#626aef',
        icon: 'icon-add'
      },
      slots: { default: '新增' }
    });
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining(['i-button--info', 'is-plain', 'is-text', 'is-link', 'is-round', 'is-circle', 'is-dashed'])
    );
    expect(wrapper.find('.i-button__icon').classes()).toContain('icon-add');
    expect(wrapper.attributes('style')).toContain('--i-button-color');
  });
  test('四种语义类型输出稳定变体 class', () => {
    for (const type of ['success', 'warning', 'danger', 'info'] as const) {
      const wrapper = mount(Button, { props: { type } });
      expect(wrapper.classes()).toContain(`i-button--${type}`);
    }
  });
  test('自定义颜色按 dark 切换 hover/active 派生色的混合方向', () => {
    const light = mount(Button, { props: { color: '#8b5cf6' } });
    const lightStyle = light.attributes('style') ?? '';
    expect(lightStyle).toContain('--i-button-color: #8b5cf6');
    expect(lightStyle).toContain('--i-button-hover-bg-color: color-mix(in srgb, #8b5cf6, #fff 30%)');
    expect(lightStyle).toContain('--i-button-active-bg-color: color-mix(in srgb, #8b5cf6, #141414 20%)');

    const dark = mount(Button, { props: { color: '#8b5cf6', dark: true } });
    const darkStyle = dark.attributes('style') ?? '';
    expect(darkStyle).toContain('--i-button-hover-bg-color: color-mix(in srgb, #8b5cf6, #141414 30%)');
    expect(darkStyle).toContain('--i-button-active-bg-color: color-mix(in srgb, #8b5cf6, #fff 20%)');
    expect(dark.classes()).not.toContain('is-dark');
  });
  test('自定义颜色的 plain 按钮按 dark 计算背景与边框', () => {
    const light = mount(Button, { props: { color: '#8b5cf6', plain: true } });
    const lightStyle = light.attributes('style') ?? '';
    expect(lightStyle).toContain('--i-button-bg-color: color-mix(in srgb, #8b5cf6, #fff 90%)');
    expect(lightStyle).toContain('--i-button-border-color: color-mix(in srgb, #8b5cf6, #fff 50%)');

    const dark = mount(Button, { props: { color: '#8b5cf6', plain: true, dark: true } });
    const darkStyle = dark.attributes('style') ?? '';
    expect(darkStyle).toContain('--i-button-bg-color: color-mix(in srgb, #8b5cf6, #141414 90%)');
    expect(darkStyle).toContain('--i-button-border-color: color-mix(in srgb, #8b5cf6, #141414 50%)');
  });
  test('default 类型也消费自定义颜色变量', () => {
    const wrapper = mount(Button, { props: { color: '#8b5cf6' } });
    expect(wrapper.classes()).toContain('i-button--default');
    expect(wrapper.attributes('style')).toContain('--i-button-color: #8b5cf6');
    expect(wrapper.attributes('style')).toContain('--i-button-bg-color: #8b5cf6');
    expect(wrapper.attributes('style')).toContain('--i-button-hover-border-color: color-mix(in srgb, #8b5cf6, #fff 30%)');
  });
  test('dark 无自定义颜色时不覆盖主题颜色变量', () => {
    const wrapper = mount(Button, { props: { type: 'success', dark: true } });
    expect(wrapper.attributes('style')).toBeUndefined();
  });
  test('text 和 link 保持透明语义，只有 text bg 生成背景状态', async () => {
    const wrapper = mount(Button, { props: { type: 'success', text: true, link: true, bg: true } });
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['is-text', 'is-link', 'is-has-bg']));
    await wrapper.setProps({ text: false });
    expect(wrapper.classes()).not.toContain('is-has-bg');
  });
  test('bg 只在 text button 上生成 has-bg 状态', async () => {
    const wrapper = mount(Button, { props: { bg: true } });
    expect(wrapper.classes()).not.toContain('is-has-bg');
    await wrapper.setProps({ text: true });
    expect(wrapper.classes()).toContain('is-has-bg');
  });
  test('支持 loading 插槽和自定义标签', () => {
    const wrapper = mount(Button, {
      props: { loading: true, tag: 'a' },
      slots: { loading: () => '等待中', default: '保存' }
    });
    expect(wrapper.element.tagName).toBe('A');
    expect(wrapper.find('.i-button__loading').text()).toBe('等待中');
    expect(wrapper.attributes('aria-busy')).toBe('true');
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['is-disabled', 'is-loading']));
  });
  test('loading 默认使用项目 Icon，且 loading 插槽优先', () => {
    const defaultLoading = mount(Button, { props: { loading: true } });
    expect(defaultLoading.find('.i-button__loading .i-icon').classes()).toContain('icon-refresh');
    expect(defaultLoading.find('.i-button__loading .i-icon').classes()).toContain('is-loading');
    expect(defaultLoading.find('.i-button__loading').text()).toBe('');

    const slottedLoading = mount(Button, {
      props: { loading: true, loadingIcon: 'icon-warning' },
      slots: { loading: () => '加载中' }
    });
    expect(slottedLoading.find('.i-button__loading').text()).toBe('加载中');
    expect(slottedLoading.find('.i-button__loading .i-icon').exists()).toBe(false);
  });
  test('支持 autofocus 和组件型 tag', () => {
    const CustomTag = markRaw(
      defineComponent({
        setup(_, { slots, attrs }) {
          return () => h('a', attrs, { default: () => slots.default?.() });
        }
      })
    );
    const wrapper = mount(Button, {
      props: { autofocus: true, tag: CustomTag },
      slots: { default: '保存' }
    });
    expect(wrapper.attributes('autofocus')).toBeDefined();
    expect(wrapper.element.tagName).toBe('A');
  });
  test('autoInsertSpace 只处理恰好两个中文字符，不改动带空白内容', () => {
    const chinese = mount(Button, { props: { autoInsertSpace: true }, slots: { default: '保存' } });
    expect(chinese.text()).toBe('保 存');
    const padded = mount(Button, {
      props: { autoInsertSpace: true },
      slots: { default: () => h('span', ' 保存 ') }
    });
    expect(padded.find('span').element.textContent).toBe(' 保存 ');
  });
  test('响应默认插槽变化并且每次渲染只求值一次', async () => {
    const label = ref(' 𠮷野 ');
    const slot = vi.fn(() => createTextVNode(label.value));
    const wrapper = mount(Button, { props: { autoInsertSpace: true }, slots: { default: slot } });
    const changes: boolean[] = [];
    const stop = watch(() => wrapper.vm.shouldAddSpace, (spaced) => changes.push(spaced));
    try {
      expect(wrapper.vm.shouldAddSpace).toBe(true);
      expect(wrapper.element.textContent).toBe(' 𠮷 野 ');
      expect(slot).toHaveBeenCalledTimes(1);

      label.value = '𠮷A';
      await nextTick();
      expect(wrapper.vm.shouldAddSpace).toBe(false);
      expect(wrapper.text()).toBe('𠮷A');
      expect(changes).toEqual([false]);
      expect(slot).toHaveBeenCalledTimes(2);
    } finally {
      stop();
      wrapper.unmount();
    }
  });
  test('排版保留元素和多节点内容', () => {
    const element = mount(Button, {
      props: { autoInsertSpace: true },
      slots: { default: () => h('strong', '保存') }
    });
    const nodes = mount(Button, {
      props: { autoInsertSpace: true },
      slots: { default: () => [createTextVNode('保'), createTextVNode('存')] }
    });
    expect(element.find('strong').text()).toBe('保存');
    expect(element.vm.shouldAddSpace).toBe(false);
    expect(nodes.vm.shouldAddSpace).toBe(false);
    expect(nodes.text()).toBe('保存');
  });
  test('非 button 标签在禁用或加载时阻止冒泡且不触发点击', async () => {
    const parent = vi.fn();
    const wrapper = mount(
      {
        render: () => h('div', { onClick: parent }, [h(Button, { tag: 'a', disabled: true })])
      },
      { attachTo: document.body }
    );
    await wrapper.find('a').trigger('click');
    expect(parent).not.toHaveBeenCalled();
    expect(wrapper.findComponent(Button).emitted('click')).toBeUndefined();
    wrapper.unmount();

    const loadingParent = vi.fn();
    const loadingWrapper = mount(
      {
        render: () => h('section', { onClick: loadingParent }, [h(Button, { tag: 'div', loading: true })])
      },
      { attachTo: document.body }
    );
    await loadingWrapper.find('div.i-button').trigger('click');
    expect(loadingParent).not.toHaveBeenCalled();
    expect(loadingWrapper.findComponent(Button).emitted('click')).toBeUndefined();
    loadingWrapper.unmount();
  });
  test('按钮组默认属性可被子按钮显式属性覆盖', () => {
    const wrapper = mount(ButtonGroup, {
      props: { type: 'primary', size: 'small' },
      slots: { default: () => h(Button, { type: 'default', size: 'large' }) }
    });
    const child = wrapper.findComponent(Button);
    expect(child.classes()).toContain('i-button--default');
    expect(child.classes()).toContain('i-button--large');
  });
  test('reset 原生按钮调用 Form resetFields', async () => {
    const model = { name: 'initial' };
    const wrapper = mount(Form, {
      props: { model },
      slots: {
        default: () => [
          h(FormItem, { prop: 'name' }, { default: () => h('input', { value: model.name }) }),
          h(Button, { nativeType: 'reset' })
        ]
      }
    });
    model.name = 'changed';
    await wrapper.find('button').trigger('click');
    expect(model.name).toBe('initial');
  });
  test('按钮组统一尺寸和类型', () => {
    const wrapper = mount(ButtonGroup, {
      props: { type: 'primary', size: 'small' },
      slots: { default: () => ['前', '后'].map((text) => h(Button, null, () => text)) }
    });
    expect(wrapper.classes()).toContain('i-button-group');
    expect(wrapper.findAll('.i-button--primary')).toHaveLength(2);
    expect(wrapper.findAll('.i-button--small')).toHaveLength(2);
  });
});
