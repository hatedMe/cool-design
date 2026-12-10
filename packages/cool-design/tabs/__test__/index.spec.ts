import { Fragment, computed, h, nextTick, onUnmounted, ref, watchEffect } from 'vue';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { describe, expect, test, vi } from 'vitest';
import ConfigProvider from '../../config-provider';
import Tabs, { TabPane as PublicTabPane } from '../index';
import TabPane from '../tab-pane';

const panelFor = (wrapper: VueWrapper, name: string) => {
  const tab = wrapper.find(`[data-tabs-tab="${name}"]`);
  return tab.exists()
    ? wrapper.findAll('[role="tabpanel"]').find((panel) => panel.attributes('aria-labelledby') === tab.element.id)
    : undefined;
};

describe('Tabs', () => {
  test('命名空间切换后保留 Tabs 和活动面板节点及 ARIA 配对', async () => {
    const wrapper = mount(ConfigProvider, {
      props: { namespace: 'acme' },
      slots: {
        default: () => h(Tabs, { class: 'user-tabs', defaultValue: 'a' }, {
          default: () => h(PublicTabPane, { name: 'a', label: 'A' }, () => 'content')
        })
      }
    });
    const root = wrapper.get('.user-tabs').element;
    const panel = wrapper.get('[role="tabpanel"]').element;
    const tab = wrapper.get('[role="tab"]').element;
    expect(root.classList.contains('acme-tabs')).toBe(true);
    expect(panel.classList.contains('acme-tabs__pane')).toBe(true);

    await wrapper.setProps({ namespace: 'local' });
    expect(wrapper.get('.local-tabs.user-tabs').element).toBe(root);
    expect(wrapper.get('.local-tabs__pane').element).toBe(panel);
    expect(wrapper.get('.local-tabs__item').element).toBe(tab);
    expect(tab.getAttribute('aria-controls')).toBe(panel.id);
    expect(panel.getAttribute('aria-labelledby')).toBe(tab.id);
    wrapper.unmount();
  });

  test('独立 TabPane 跟随最近 Provider 并保留调用方的类名与内容', async () => {
    const innerNamespace = ref('acme');
    const wrapper = mount(ConfigProvider, {
      props: { namespace: 'outer' },
      slots: {
        default: () => h(ConfigProvider, { namespace: innerNamespace.value }, {
          default: () => h(PublicTabPane, { class: 'user-pane', name: 0 }, () => 'standalone')
        })
      }
    });
    const pane = wrapper.get('.user-pane');
    expect(pane.classes()).toContain('acme-tab-pane');
    innerNamespace.value = 'local';
    await nextTick();
    expect(wrapper.get('.local-tab-pane.user-pane').element).toBe(pane.element);
    expect(pane.attributes('data-name')).toBe('0');
    expect(pane.text()).toBe('standalone');
    wrapper.unmount();
  });

  test('在无键 Fragment 前增删独立页签后保留已访问的懒面板实例', async () => {
    const showPrefix = ref(false);
    const active = ref('a');
    const mounted: string[] = [];
    const unmounted: string[] = [];
    const Counter = {
      props: { name: { type: String, required: true } },
      setup(props: { name: string }) {
        const count = ref(0);
        const name = props.name;
        mounted.push(name);
        onUnmounted(() => unmounted.push(name));
        return () => h('button', { onClick: () => { count.value++; } }, `${name}:${count.value}`);
      }
    };
    const pane = (name: string) =>
      h(TabPane, { name, key: name, label: name, lazy: true }, () => h(Counter, { name }));
    const wrapper = mount({
      render: () => h(Tabs, { modelValue: active.value }, {
        default: () => [
          ...(showPrefix.value ? [pane('prefix'), h(Fragment, { key: 'prefix-group' }, [pane('group')])] : []),
          h(Fragment, null, [h(Fragment, null, [pane('a'), pane('b'), pane('c')])])
        ]
      })
    });
    const a = panelFor(wrapper, 'a')!;
    const aTab = wrapper.get('[data-tabs-tab="a"]').element;
    await a.get('button').trigger('click');
    active.value = 'b';
    await nextTick();
    const b = panelFor(wrapper, 'b')!;
    active.value = 'a';
    await nextTick();

    for (const visible of [true, false]) {
      showPrefix.value = visible;
      await nextTick();
      expect(wrapper.find('[data-tabs-tab="prefix"]').exists()).toBe(visible);
      expect(wrapper.find('[data-tabs-tab="group"]').exists()).toBe(visible);
      expect(wrapper.get('[data-tabs-tab="a"]').element).toBe(aTab);
      expect(panelFor(wrapper, 'a')!.element).toBe(a.element);
      expect(panelFor(wrapper, 'a')!.text()).toBe('a:1');
      expect(panelFor(wrapper, 'b')!.element).toBe(b.element);
      expect(panelFor(wrapper, 'c')).toBeUndefined();
      expect(mounted).toEqual(['a', 'b']);
      expect(unmounted).toEqual([]);
    }
    wrapper.unmount();
    expect(unmounted).toEqual(['a', 'b']);
  });

  test('多层 Fragment 中相同的局部键各自保留面板实例和懒挂载状态', async () => {
    const names = ref(['a', 'b', 'c']);
    const groups = new Map(names.value.map((name) => [name, Symbol('group')]));
    const mounted: string[] = [];
    const unmounted: string[] = [];
    const warnings: string[] = [];
    const Content = {
      props: { name: { type: String, required: true } },
      setup(props: { name: string }) {
        const name = props.name;
        mounted.push(name);
        onUnmounted(() => unmounted.push(name));
        return () => h('span', name);
      }
    };
    const wrapper = mount({
      render: () => h(Tabs, { defaultValue: 'a' }, {
        default: () => names.value.map((name) => h(Fragment, { key: groups.get(name) }, [
          h(Fragment, { key: 'inner' }, [
            h(TabPane, { name, key: 'leaf', label: name, lazy: true }, () => h(Content, { name }))
          ])
        ]))
      })
    }, { global: { config: { warnHandler: (message) => warnings.push(message) } } });
    const first = panelFor(wrapper, 'a')!.element;
    const firstTab = wrapper.get('[data-tabs-tab="a"]').element;
    expect(mounted).toEqual(['a']);

    names.value = ['c', 'b', 'a'];
    await nextTick();
    expect(wrapper.findAll('[role="tab"]').map((tab) => tab.text())).toEqual(['c', 'b', 'a']);
    expect(wrapper.get('[data-tabs-tab="a"]').element).toBe(firstTab);
    expect(panelFor(wrapper, 'a')!.element).toBe(first);
    expect(mounted).toEqual(['a']);

    await wrapper.get('[data-tabs-tab="b"]').trigger('click');
    await wrapper.get('[data-tabs-tab="a"]').trigger('click');
    expect(mounted).toEqual(['a', 'b']);
    names.value = ['c', 'a'];
    await nextTick();
    expect(panelFor(wrapper, 'a')!.element).toBe(first);
    expect(panelFor(wrapper, 'a')!.text()).toBe('a');
    expect(unmounted).toEqual(['b']);

    names.value = ['b', 'a', 'c'];
    await nextTick();
    expect(panelFor(wrapper, 'b')).toBeUndefined();
    expect(mounted).toEqual(['a', 'b']);
    expect(warnings).toEqual([]);
    wrapper.unmount();
  });

  test('键盘切换事件同步重排后聚焦仍存在的目标页签', async () => {
    const names = ref(['a', 'b', 'c']);
    const wrapper = mount({
      render: () => h(Tabs, {
        defaultValue: 'a',
        'onTab-change': () => { names.value = ['b', 'a', 'c']; }
      }, { default: () => names.value.map((name) => h(TabPane, { key: name, name, label: name })) })
    }, { attachTo: document.body });
    const target = wrapper.get('[data-tabs-tab="b"]').element;
    try {
      await wrapper.get('[data-tabs-tab="a"]').trigger('keydown', { key: 'ArrowRight' });
      await new Promise((resolve) => requestAnimationFrame(resolve));
      expect(wrapper.get('[aria-selected="true"]').element).toBe(target);
      expect(document.activeElement).toBe(target);
    } finally {
      wrapper.unmount();
    }
  });

  test.each(['modelValue', 'defaultValue'] as const)('panes 的空字符串 %s 回退到首个可用页签', (prop) => {
    const tabs = ref<InstanceType<typeof Tabs>>();
    const wrapper = mount({
      render: () => h(Tabs, {
        ref: tabs,
        [prop]: '',
        panes: [{ name: 'a', label: 'A', disabled: true }, { name: 'b', label: 'B' }]
      }, { default: ({ name }: { name: string | number }) => String(name) })
    });
    expect(tabs.value?.currentName).toBe('b');
    expect(wrapper.get('[aria-selected="true"]').text()).toBe('B');
    expect(wrapper.get('[role="tabpanel"]').text()).toBe('b');
  });

  test('声明式空字符串名称可选中，改动同一名称的键会更换面板实例', async () => {
    const key = ref('first');
    const wrapper = mount({
      render: () => h(Tabs, { defaultValue: '' }, {
        default: () => [h(TabPane, { label: '索引' }), h(TabPane, { key: key.value, name: '', label: '空字符串' })]
      })
    });
    expect(wrapper.get('[aria-selected="true"]').text()).toBe('空字符串');
    const initial = panelFor(wrapper, '')!.element;
    key.value = 'updated';
    await nextTick();
    expect(wrapper.get('[aria-selected="true"]').text()).toBe('空字符串');
    expect(panelFor(wrapper, '')!.element).not.toBe(initial);
  });

  test('在渲染中读取动态 Fragment 与 TabPane 插槽', async () => {
    const names = ref(['a', 'b']);
    const custom = ref(false);
    const label = ref('标题');
    const content = ref('内容');
    const warnings: string[] = [];
    const renderTabs = vi.fn(() => h(Fragment, names.value.map((name) =>
      h(TabPane, { key: name, name, label: name, lazy: name === 'b' }, {
        ...(custom.value && { label: () => `${label.value}-${name}` }),
        default: () => `${content.value}-${name}`
      })
    )));
    const wrapper = mount({
      render: () => h(Tabs, { defaultValue: 'a' }, { default: renderTabs })
    }, { global: { config: { warnHandler: (message) => warnings.push(message) } } });
    const tabs = () => wrapper.findAll('[role="tab"]').map((tab) => tab.text());
    expect(warnings).toEqual([]);
    expect(renderTabs).toHaveBeenCalledTimes(1);
    expect(tabs()).toEqual(['a', 'b']);
    expect(wrapper.text()).not.toContain('内容-b');

    custom.value = true;
    names.value = ['b', 'a', 'c'];
    await nextTick();
    expect(tabs()).toEqual(['标题-b', '标题-a', '标题-c']);
    await wrapper.get('[data-tabs-tab="b"]').trigger('click');
    expect(panelFor(wrapper, 'b')!.attributes('hidden')).toBeUndefined();
    await wrapper.get('[data-tabs-tab="a"]').trigger('click');
    expect(panelFor(wrapper, 'b')!.attributes('hidden')).toBeDefined();

    names.value = ['c', 'a'];
    label.value = '更新标题';
    content.value = '更新内容';
    await nextTick();
    expect(tabs()).toEqual(['更新标题-c', '更新标题-a']);
    expect(panelFor(wrapper, 'a')!.text()).toBe('更新内容-a');
    expect(panelFor(wrapper, 'b')).toBeUndefined();

    custom.value = false;
    names.value = ['c', 'b', 'a'];
    await nextTick();
    expect(tabs()).toEqual(['c', 'b', 'a']);
    expect(panelFor(wrapper, 'b')).toBeUndefined();
    expect(warnings).toEqual([]);
    wrapper.unmount();
  });

  test('响应式公开当前页签与可操作的真实导航元素', async () => {
    const instance = ref<InstanceType<typeof Tabs>>();
    const model = ref<string | number>();
    const observed: (string | number | undefined)[] = [];
    const wrapper = mount({
      setup() {
        watchEffect(() => observed.push(instance.value?.currentName));
        return () => h(Tabs, { ref: instance, modelValue: model.value }, {
          default: () => [h(TabPane, { label: '一' }, () => 'A'), h(TabPane, { label: '二' }, () => 'B')]
        });
      }
    }, { attachTo: document.body });
    const tabs = instance.value!;
    expect(tabs.currentName).toBe('0');
    expect(wrapper.get('[aria-selected="true"]').text()).toBe('一');

    const nav = tabs.tabNavRef!;
    expect(nav.tabListRef).toBe(wrapper.get('[role="tablist"]').element);
    expect(nav.tabBarRef?.ref).toBe(wrapper.get('.i-tabs__active-bar').element);
    await nextTick();
    await tabs.setActive('1');
    await nav.focusActiveTab();
    expect(tabs.currentName).toBe('1');
    expect(observed).toEqual([undefined, '0', '1']);
    expect(document.activeElement).toBe(wrapper.get('[data-tabs-tab="1"]').element);
    expect(wrapper.get('[data-tabs-tab="1"]').classes()).toContain('is-focus');
    expect(nav.removeFocus()).toBe(false);
    await nextTick();
    expect(wrapper.get('[data-tabs-tab="1"]').classes()).not.toContain('is-focus');

    model.value = '0';
    await nextTick();
    expect(tabs.currentName).toBe('0');
    expect(observed.at(-1)).toBe('0');
    wrapper.unmount();
  });

  test('异步拒绝保留当前项但发送点击，异步通过后发送切换事件', async () => {
    let decide: ((result: boolean | void) => void) | undefined;
    const beforeLeave = vi.fn()
      .mockReturnValueOnce(false)
      .mockRejectedValueOnce(new Error('阻止切换'))
      .mockImplementationOnce(() => new Promise<boolean | void>((resolve) => { decide = resolve; }));
    const order: string[] = [];
    const wrapper = mount(Tabs, {
      props: {
        defaultValue: 0,
        panes: [{ name: 0, label: 'A' }, { name: 1, label: 'B' }],
        beforeLeave,
        'onUpdate:modelValue': () => order.push('update'),
        onTabClick: () => order.push('click'),
        onTabChange: () => order.push('change')
      }
    });
    const second = wrapper.get('[data-tabs-tab="1"]');
    await second.trigger('click');
    await second.trigger('click');
    await flushPromises();
    expect(wrapper.get('[aria-selected="true"]').text()).toBe('A');
    expect(order).toEqual(['click', 'click']);

    await second.trigger('click');
    expect(wrapper.get('[aria-selected="true"]').text()).toBe('A');
    expect(order).toEqual(['click', 'click', 'click']);
    expect(beforeLeave).toHaveBeenLastCalledWith(1, 0);
    decide?.(undefined);
    await flushPromises();
    expect(wrapper.get('[aria-selected="true"]').text()).toBe('B');
    expect(order).toEqual(['click', 'click', 'click', 'update', 'change']);
  });

  test.each([false, 'reject'] as const)('外部 modelValue 更新经过守卫，%s 时保留当前页', async (result) => {
    const beforeLeave = vi.fn(() => result === 'reject' ? Promise.reject(new Error('blocked')) : false);
    const wrapper = mount(Tabs, { props: {
      modelValue: 'a', panes: [{ name: 'a', label: 'A' }, { name: 'b', label: 'B' }], beforeLeave
    } });
    await wrapper.setProps({ modelValue: 'b' });
    await flushPromises();
    expect(beforeLeave).toHaveBeenCalledWith('b', 'a');
    expect(wrapper.get('[aria-selected="true"]').text()).toBe('A');
    expect(wrapper.emitted('tab-click')).toBeUndefined();
    expect(wrapper.emitted('tab-change')).toBeUndefined();
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    wrapper.unmount();
  });

  test('外部异步切换等待允许且父组件回写不重复执行守卫', async () => {
    let allow!: (value: boolean) => void;
    const beforeLeave = vi.fn(() => new Promise<boolean>((resolve) => { allow = resolve; }));
    const wrapper = mount(Tabs, { props: {
      modelValue: 'a', panes: [{ name: 'a', label: 'A' }, { name: 'b', label: 'B' }], beforeLeave
    } });
    await wrapper.setProps({ modelValue: 'b' });
    expect(wrapper.get('[aria-selected="true"]').text()).toBe('A');
    allow(true);
    await flushPromises();
    expect(wrapper.get('[aria-selected="true"]').text()).toBe('B');
    expect(wrapper.emitted('tab-change')).toBeUndefined();
    await wrapper.setProps({ beforeLeave: () => true });
    await wrapper.get('[data-tabs-tab="a"]').trigger('click');
    expect(wrapper.get('[aria-selected="true"]').text()).toBe('A');
    await wrapper.setProps({ modelValue: 'a' });
    expect(wrapper.emitted('tab-change')).toEqual([['a']]);
    wrapper.unmount();
  });

  test.each([false, true])('真实父级同步回写时守卫只调用一次，异步允许 %s', async (asyncGuard) => {
    const model = ref('a');
    const instance = ref<InstanceType<typeof Tabs>>();
    const observed: (string | number | undefined)[] = [];
    const beforeLeave = vi.fn(() => asyncGuard ? Promise.resolve(true) : true);
    const wrapper = mount({ render: () => h(Tabs, {
      ref: instance, modelValue: model.value, beforeLeave,
      panes: [{ name: 'a', label: 'A' }, { name: 'b', label: 'B' }],
      'onUpdate:modelValue': (value: string | number) => {
        observed.push(instance.value?.currentName);
        model.value = String(value);
      }
    }) });
    await wrapper.get('[data-tabs-tab="b"]').trigger('click');
    await flushPromises();
    const tabs = wrapper.getComponent(Tabs);
    expect(beforeLeave).toHaveBeenCalledTimes(1);
    expect(beforeLeave).toHaveBeenCalledWith('b', 'a');
    expect(observed).toEqual(['b']);
    expect(model.value).toBe('b');
    expect(tabs.emitted('update:modelValue')).toEqual([['b']]);
    expect(tabs.emitted('tab-change')).toEqual([['b']]);
    wrapper.unmount();
  });

  test('tab-click 提供兼容 pane.props 的响应式上下文', async () => {
    const wrapper = mount(Tabs, { props: {
      modelValue: 'a', panes: [{ name: 'a', label: 'A' }, { name: 'b', label: 'B', closable: true }]
    } });
    await wrapper.get('[data-tabs-tab="b"]').trigger('click');
    const pane = wrapper.emitted('tab-click')?.[0][0] as {
      props: { name: string; label: string }; paneName: string; active: boolean; isClosable: boolean; index: string
    };
    expect(pane.props).toMatchObject({ name: 'b', label: 'B' });
    expect(pane.paneName).toBe('b');
    expect(pane.active).toBe(true);
    expect(pane.isClosable).toBe(true);
    expect(pane.index).toBe('1');
    const label = computed(() => pane.props.label);
    const index = computed(() => pane.index);
    const closable = computed(() => pane.isClosable);
    expect([label.value, index.value, closable.value]).toEqual(['B', '1', true]);
    await wrapper.setProps({ modelValue: 'b' });
    await wrapper.setProps({ modelValue: 'a', panes: [{ name: 'a', label: 'A' }, { name: 'b', label: '更新B', closable: false }] });
    expect(pane.props.label).toBe('更新B');
    expect(pane.active).toBe(false);
    expect(pane.isClosable).toBe(false);
    expect([label.value, closable.value]).toEqual(['更新B', false]);
    await wrapper.setProps({ panes: [{ name: 'b', label: '更新B' }, { name: 'a', label: 'A' }] });
    expect(index.value).toBe('0');
    await wrapper.setProps({ panes: [{ name: 'a', label: 'A' }] });
    expect(index.value).toBe('-1');
    wrapper.unmount();
  });

  test('声明式稳定 key 的点击上下文随名称、排序和删除响应更新', async () => {
    const renamed = ref(false);
    const reversed = ref(false);
    const removed = ref(false);
    const wrapper = mount({ render: () => h(Tabs, { defaultValue: 'a' }, {
      default: () => {
        const a = h(TabPane, { key: 'a', name: 'a', label: 'A' });
        const b = h(TabPane, { key: 'b', name: renamed.value ? 'c' : 'b', label: renamed.value ? 'C' : 'B' });
        return removed.value ? [a] : reversed.value ? [b, a] : [a, b];
      }
    }) });
    await wrapper.get('[data-tabs-tab="b"]').trigger('click');
    const pane = wrapper.getComponent(Tabs).emitted('tab-click')![0][0] as {
      paneName: string; index: string; props: { label: string }
    };
    const state = computed(() => [pane.paneName, pane.props.label, pane.index]);
    expect(state.value).toEqual(['b', 'B', '1']);
    renamed.value = true;
    reversed.value = true;
    await nextTick();
    expect(state.value).toEqual(['c', 'C', '0']);
    removed.value = true;
    await nextTick();
    expect(pane.index).toBe('-1');
    wrapper.unmount();
  });

  test('父级渲染点击上下文和内联 panes 时不会递归更新', async () => {
    const selected = ref<{ props: { label: string } }>();
    let renders = 0;
    const wrapper = mount({ render: () => {
      renders++;
      return h('div', [
        h('output', selected.value?.props.label),
        h(Tabs, { panes: [{ name: 'a', label: 'A' }, { name: 'b', label: 'B' }],
          onTabClick: pane => { selected.value = pane; } })
      ]);
    } });
    await wrapper.get('[data-tabs-tab="b"]').trigger('click');
    await flushPromises();
    expect(wrapper.get('output').text()).toBe('B');
    expect(renders).toBeLessThan(10);
    wrapper.unmount();
  });

  test('外部切回当前页后旧异步守卫不能覆盖最新模型', async () => {
    let allow!: (value: boolean) => void;
    const wrapper = mount(Tabs, { props: {
      modelValue: 'a', panes: [{ name: 'a', label: 'A' }, { name: 'b', label: 'B' }],
      beforeLeave: () => new Promise<boolean>(resolve => { allow = resolve; })
    } });
    await wrapper.setProps({ modelValue: 'b' });
    await wrapper.setProps({ modelValue: 'a' });
    allow(true);
    await flushPromises();
    expect(wrapper.get('[aria-selected="true"]').text()).toBe('A');
    wrapper.unmount();
  });

  test('等待跨窗口 Promise 守卫并遵守拒绝切换结果', async () => {
    const iframe = document.createElement('iframe');
    document.body.appendChild(iframe);
    const ForeignPromise = (iframe.contentWindow as unknown as { Promise: PromiseConstructor }).Promise;
    const wrapper = mount(Tabs, { props: {
      modelValue: 'a', panes: [{ name: 'a', label: 'A' }, { name: 'b', label: 'B' }],
      beforeLeave: () => ForeignPromise.resolve(false)
    } });
    await wrapper.get('[data-tabs-tab="b"]').trigger('click');
    await flushPromises();
    expect(wrapper.get('[aria-selected="true"]').text()).toBe('A');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    wrapper.unmount();
    iframe.remove();
  });

  test.each(['remove', 'disable'])('异步守卫等待期间目标 %s 后不激活失效页签', async (action) => {
    let allow!: (value: boolean) => void;
    const wrapper = mount(Tabs, { props: {
      modelValue: 'a', panes: [{ name: 'a', label: 'A' }, { name: 'b', label: 'B' }],
      beforeLeave: () => new Promise<boolean>(resolve => { allow = resolve; })
    } });
    await wrapper.get('[data-tabs-tab="b"]').trigger('click');
    await wrapper.setProps({ panes: action === 'remove' ? [{ name: 'a', label: 'A' }]
      : [{ name: 'a', label: 'A' }, { name: 'b', label: 'B', disabled: true }] });
    allow(true);
    await flushPromises();
    expect(wrapper.get('[aria-selected="true"]').text()).toBe('A');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    wrapper.unmount();
  });

  test('可调用 thenable 守卫返回 false 时阻止切换', async () => {
    let resolve!: (value: boolean) => void;
    const promise = new Promise<boolean>(done => { resolve = done; });
    const callable = Object.assign(() => {}, {
      then: promise.then.bind(promise), catch: promise.catch.bind(promise),
      finally: promise.finally.bind(promise), [Symbol.toStringTag]: 'Promise'
    });
    const wrapper = mount(Tabs, { props: {
      modelValue: 'a', panes: [{ name: 'a', label: 'A' }, { name: 'b', label: 'B' }], beforeLeave: () => callable
    } });
    await wrapper.get('[data-tabs-tab="b"]').trigger('click');
    resolve(false);
    await flushPromises();
    expect(wrapper.get('[aria-selected="true"]').text()).toBe('A');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    wrapper.unmount();
  });

  test('受控切换触发事件', async () => {
    const wrapper = mount(Tabs, {
      props: { modelValue: 'first', panes: [{ name: 'first', label: '一' }, { name: 'second', label: '二' }] }
    });
    const items = wrapper.findAll('[role="tab"]');
    expect(items[0].attributes('aria-selected')).toBe('true');
    await items[1].trigger('click');
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['second']);
    expect(wrapper.emitted('tab-click')?.[0]?.[0]).toMatchObject({ name: 'second' });
    expect(wrapper.emitted('tab-change')?.[0]).toEqual(['second']);
    expect(items[0].attributes('aria-selected')).toBe('false');
    expect(items[1].attributes('aria-selected')).toBe('true');
    await wrapper.setProps({ modelValue: 'second' });
    expect(items[1].attributes('aria-selected')).toBe('true');
    expect(wrapper.emitted('tab-change')).toHaveLength(1);
  });

  test('保留 panes 的默认插槽参数与初始值优先级', async () => {
    const wrapper = mount(Tabs, {
      props: { modelValue: 0, defaultValue: 'b', panes: [{ name: 0, label: 'A' }, { name: 'b', label: 'B' }] },
      slots: { default: ({ name }: { name: string | number }) => `面板 ${name}` }
    });
    expect(wrapper.get('[role="tabpanel"]').text()).toBe('面板 0');
    await wrapper.setProps({ modelValue: 'b' });
    expect(wrapper.get('[role="tabpanel"]').text()).toBe('面板 b');
    await wrapper.setProps({ panes: [] });
    expect(wrapper.get('[role="tabpanel"]').text()).toBe('面板 b');
  });

  test('禁用页签不可切换', async () => {
    const wrapper = mount(Tabs, {
      props: { modelValue: 'first', panes: [{ name: 'first', label: '一' }, { name: 'second', label: '二', disabled: true }] }
    });
    await wrapper.findAll('[role="tab"]')[1].trigger('click');
    expect(wrapper.emitted('update:modelValue')).toBeFalsy();
  });

  test('beforeLeave 异步拦截', async () => {
    const beforeLeave = vi.fn(async () => false);
    const wrapper = mount(Tabs, {
      props: {
        modelValue: 'first',
        panes: [{ name: 'first', label: '一' }, { name: 'second', label: '二' }],
        beforeLeave
      }
    });
    await wrapper.findAll('[role="tab"]')[1].trigger('click');
    // 等待异步 beforeLeave
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(beforeLeave).toHaveBeenCalledWith('second', 'first');
    expect(wrapper.emitted('update:modelValue')).toBeFalsy();
  });

  test('插槽 TabPane 支持懒渲染与关闭', async () => {
    const wrapper = mount(Tabs, {
      props: { modelValue: 'a', closable: true },
      slots: {
        default: () => [
          h(TabPane, { name: 'a', label: 'A' }, () => '内容A'),
          h(TabPane, { name: 'b', label: 'B', lazy: true }, () => '内容B')
        ]
      }
    });
    // 懒加载未访问时不渲染
    expect(wrapper.text()).toContain('内容A');
    expect(wrapper.text()).not.toContain('内容B');
    await wrapper.findAll('.i-tabs__close')[0].trigger('click');
    expect(wrapper.emitted('tab-remove')?.[0]).toEqual(['a']);
    expect(wrapper.emitted('edit')?.[0]).toEqual(['a', 'remove']);
  });

  test('新增时先发 edit(undefined, add) 再发 tab-add', async () => {
    const order: unknown[][] = [];
    const wrapper = mount(Tabs, { props: {
      addable: true, panes: [{ name: 'a', label: 'A' }],
      onEdit: (name, action) => { order.push(['edit', name, action]); },
      onTabAdd: () => { order.push(['add']); }
    } });
    await wrapper.get('.i-tabs__add').trigger('click');
    expect(order).toEqual([['edit', undefined, 'add'], ['add']]);
    wrapper.unmount();
  });

  test('addable 触发新增', async () => {
    const wrapper = mount(Tabs, {
      props: { modelValue: 'a', panes: [{ name: 'a', label: 'A' }], addable: true }
    });
    await wrapper.find('.i-tabs__add').trigger('click');
    expect(wrapper.emitted('tab-add')).toHaveLength(1);
    expect(wrapper.emitted('edit')?.[0]).toEqual([undefined, 'add']);
  });

  test('未提供 modelValue 时默认首个可用', () => {
    const wrapper = mount(Tabs, {
      props: { panes: [{ name: 'x', label: 'X', disabled: true }, { name: 'y', label: 'Y' }] }
    });
    expect(wrapper.findAll('[role="tab"]')[1].attributes('aria-selected')).toBe('true');
  });

  test('tabPosition 为 bottom/right 时内容在 DOM 前面', () => {
    const order = (position: 'top' | 'right' | 'bottom' | 'left') => {
      const wrapper = mount(Tabs, {
        props: {
          panes: [{ name: 'first', label: '一' }, { name: 'second', label: '二' }],
          tabPosition: position
        }
      });
      const children = wrapper.element.children;
      const firstClass = children[0]?.className ?? '';
      return firstClass.includes('i-tabs__header') ? 'header' : 'content';
    };
    expect(order('top')).toBe('header');
    expect(order('left')).toBe('header');
    expect(order('bottom')).toBe('content');
    expect(order('right')).toBe('content');
  });

  test('键盘导航只在当前 Tabs 实例内聚焦页签', async () => {
    const makePanes = () => [{ name: 'first', label: '一' }, { name: 'second', label: '二' }];
    const wrapper = mount(
      {
        components: { Tabs },
        template: `<div>
          <Tabs id="tabs-a" ref="a" :panes="panes" modelValue="first" />
          <Tabs id="tabs-b" ref="b" :panes="panes" modelValue="first" />
        </div>`,
        setup: () => ({ panes: makePanes() })
      },
      { attachTo: document.body }
    );
    const tab = wrapper.findAll('#tabs-b [role="tab"]')[0];
    await tab.trigger('keydown', { key: 'ArrowRight' });
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(document.activeElement).toBe(wrapper.findAll('#tabs-b [role="tab"]')[1].element);
    // tabs-a 的页签没有被聚焦或切换
    expect(wrapper.findAll('#tabs-a [role="tab"]')[1].attributes('aria-selected')).not.toBe('true');
    wrapper.unmount();
  });

  test('add-icon 插槽自定义新增按钮', async () => {
    const wrapper = mount(Tabs, {
      props: { modelValue: 'a', addable: true, panes: [{ name: 'a', label: 'A' }] },
      slots: { 'add-icon': () => '加个页签' }
    });
    expect(wrapper.get('.i-tabs__add').text()).toBe('加个页签');
    await wrapper.get('.i-tabs__add').trigger('click');
    expect(wrapper.emitted('tab-add')).toHaveLength(1);
    expect(wrapper.emitted('edit')?.[0]).toEqual([undefined, 'add']);
  });

  test('页签溢出时显示滚动箭头并随边界禁用', async () => {
    const wrapper = mount(Tabs, {
      props: {
        modelValue: '0',
        panes: Array.from({ length: 6 }, (_, index) => ({ name: String(index), label: `页签${index}` }))
      }
    });
    expect(wrapper.find('.i-tabs__nav-prev').exists()).toBe(false);
    const scroll = wrapper.get('.i-tabs__nav-scroll').element as HTMLElement;

    // 模拟溢出：内容宽 400、视口宽 200。
    Object.defineProperty(scroll, 'scrollWidth', { configurable: true, value: 400 });
    Object.defineProperty(scroll, 'clientWidth', { configurable: true, value: 200 });
    Object.defineProperty(scroll, 'scrollLeft', { configurable: true, writable: true, value: 0 });
    scroll.dispatchEvent(new Event('scroll'));
    await nextTick();
    const prev = wrapper.get('.i-tabs__nav-prev');
    const next = wrapper.get('.i-tabs__nav-next');
    expect(prev.attributes('disabled')).toBeDefined();
    expect(next.attributes('disabled')).toBeUndefined();

    await next.trigger('click');
    // 每次滚动视口的 60%。
    expect(scroll.scrollLeft).toBe(120);
    expect(prev.attributes('disabled')).toBeUndefined();

    scroll.scrollLeft = 200;
    scroll.dispatchEvent(new Event('scroll'));
    await nextTick();
    expect(wrapper.get('.i-tabs__nav-next').attributes('disabled')).toBeDefined();
  });
});
