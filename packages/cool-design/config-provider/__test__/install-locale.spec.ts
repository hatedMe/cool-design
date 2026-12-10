import { mount } from '@vue/test-utils';
import { createApp, defineComponent, h } from 'vue';
import { expect, test } from 'vitest';
import CoolDesign, { Button, ConfigProvider, Rate, Transfer, Upload } from '../../index';
import { getAppConfig, useLocale, zhCn } from '../context';

test('官方结构语言包缺少扩展词条时回退同名内置语言，保留自定义覆盖', async () => {
  const wrapper = mount(ConfigProvider, {
    props: { locale: { name: 'zh-cn', el: { transfer: { titles: ['业务一', '业务二'] } } } },
    slots: { default: () => [h(Upload), h(Rate, { modelValue: 3, showText: true }), h(Transfer)] }
  });
  expect(wrapper.text()).toContain('选择文件');
  expect(wrapper.text()).toContain('一般');
  expect(wrapper.text()).toContain('业务一');
  expect(wrapper.find('[aria-label="移到右侧"]').exists()).toBe(true);
  expect(wrapper.text()).not.toContain('el.');
  await wrapper.setProps({ locale: { name: 'zh-cn', el: {
    common: { selectFile: '业务上传' }, rate: ['一', '二', '业务三'], transfer: { titles: ['业务一', '业务二'] }
  } } });
  expect(wrapper.text()).toContain('业务上传');
  expect(wrapper.text()).toContain('业务三');
  wrapper.unmount();
});

test('其他语言缺失词条回退英文并插值，未知词条保留显式后备', () => {
  const Probe = defineComponent({ setup() {
    const { t } = useLocale();
    return () => h('span', [t('el.pagination.total', { total: 8 }), '|',
      t('el.common.remove', { label: 'tag' }), '|', t('missing', 'fallback'), '|', t('el.common.clear')]);
  } });
  const wrapper = mount(ConfigProvider, {
    props: { locale: { name: 'fr', el: { pagination: { total: 'Total français {total}' }, common: { clear: '' } } } },
    slots: { default: () => h(Probe) }
  });
  expect(wrapper.text()).toBe('Total français 8|Remove tag|fallback|');
  wrapper.unmount();
});

test('全局安装配置按应用隔离且 Provider 继承安装配置', () => {
  const Probe = defineComponent({ setup() { const { t } = useLocale(); return () => h('span', t('el.pagination.total', { total: 12 })); } });
  const first = mount({ render: () => h(ConfigProvider, null, () => [h(Button), h(Probe)]) }, { global: { plugins: [[CoolDesign, { namespace: 'acme', size: 'small', zIndex: 4321, locale: zhCn, message: { duration: 0 } }]] } });
  const second = mount(Probe, { global: { plugins: [CoolDesign] } });
  expect(first.find('button').classes()).toContain('acme-button--small');
  expect(first.get('span').text()).toBe('共 12 条');
  expect(second.text()).toBe('Total 12');
  const app = createApp({ render: () => null });
  app.use(CoolDesign, { zIndex: 5432, size: 'large' });
  expect(getAppConfig(app._context)?.zIndex).toBe(5432);
  first.unmount(); second.unmount();
});

test('翻译替换占位符并保留未知参数，默认英文', () => {
  const Probe = { setup() { const { t } = useLocale(); return () => h('span', [t('el.pagination.total', { total: 8 }), '|', t('el.colorpicker.description', { color: 'red' }), '|', t('missing', 'fallback')]); } };
  const wrapper = mount(Probe);
  expect(wrapper.text()).toContain('Total 8');
  expect(wrapper.text()).toContain('current color is red');
  expect(wrapper.text()).toContain('fallback');
  wrapper.unmount();
});

test('组件文案响应语言更新，显式属性和插槽优先', async () => {
  const { Empty, Pagination, Transfer, Upload, TimeSelect, Table } = await import('../../index');
  const wrapper = mount(ConfigProvider, {
    slots: { default: () => [h(Empty), h(Empty, { description: 'custom' }), h(Pagination, { total: 12 }), h(Transfer), h(Upload), h(TimeSelect), h(Table)] }
  });
  expect(wrapper.text()).toContain('Total 12');
  expect(wrapper.text()).toContain('List 1');
  expect(wrapper.text()).toContain('Select file');
  expect(wrapper.findAll('.i-empty__description').map((item) => item.text())).toEqual(['No Data', 'custom', 'No Data']);
  await wrapper.setProps({ locale: zhCn });
  expect(wrapper.text()).toContain('共 12 条');
  expect(wrapper.text()).toContain('列表 1');
  expect(wrapper.text()).toContain('选择文件');
  expect(wrapper.findAll('.i-empty__description').map((item) => item.text())).toEqual(['暂无数据', 'custom', '暂无数据']);
  wrapper.unmount();
});

test('应用服务读取安装配置，根 Provider 卸载后恢复且应用互相隔离', async () => {
  const { ref, nextTick } = await import('vue');
  const shown = ref(true);
  const first = createApp({ render: () => shown.value ? h(ConfigProvider, { namespace: 'local', message: { plain: false } }) : null });
  const second = createApp({ render: () => null });
  first.use(CoolDesign, { namespace: 'first', message: { plain: true, duration: 0 } });
  second.use(CoolDesign, { namespace: 'second', message: { duration: 0 } });
  const host = document.createElement('div');
  first.mount(host);
  const local = first.config.globalProperties.$message('local');
  expect(document.querySelector('.local-message')).not.toBeNull();
  expect(document.querySelector('.local-message')?.classList.contains('is-plain')).toBe(false);
  local.close();
  shown.value = false;
  await nextTick();
  const installed = first.config.globalProperties.$message('installed');
  const other = second.config.globalProperties.$message('other');
  expect(document.querySelector('.first-message')?.classList.contains('is-plain')).toBe(true);
  expect(document.querySelector('.second-message')?.classList.contains('is-plain')).toBe(false);
  installed.close(); other.close(); first.unmount();
});
