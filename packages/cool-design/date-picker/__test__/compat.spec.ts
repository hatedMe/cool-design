import { mount } from '@vue/test-utils';
import { expect, test } from 'vitest';
import DatePicker from '../date-picker';
import { h, ref } from 'vue';
import ConfigProvider from '../../config-provider';
import { en, zhCn } from '../../config-provider/context';
import type { DatePickerPanelCell } from '../date-picker-panel';
import Calendar from '../calendar';

test('普通弹层默认插槽提供完整 cell', async () => {
  const cells: DatePickerPanelCell[] = [];
  const wrapper = mount(DatePicker, { props: { teleported: false, defaultValue: new Date(2026, 10, 4) }, slots: { default: (cell: DatePickerPanelCell) => { cells.push(cell); return String(cell.text); } } });
  await wrapper.get('input').trigger('click');
  expect(cells[0].dayjs.format('YYYY-MM-DD')).toBe('2026-11-01');
  expect(cells[0]).toMatchObject({ text: 1, isCurrent: false, disabled: false, row: 0, column: 0 });
});

test.each(['dates', 'months', 'years', 'datetime'] as const)('%s 默认显示确认按钮，选值先更新模型，关闭时触发 change', async (type) => {
  const wrapper = mount(DatePicker, { props: { type, teleported: false, defaultValue: new Date(2026, 10, 4) } });
  await wrapper.get('input').trigger('click');
  const value = type === 'months' ? '11' : type === 'years' ? '2026' : '2026-11-04';
  await wrapper.get(`[data-value="${value}"]`).trigger('click');
  expect(wrapper.emitted('update:modelValue')).toHaveLength(1);
  expect(wrapper.emitted('change')).toBeUndefined();
  await wrapper.get('button[aria-label="OK"]').trigger('click');
  expect(wrapper.emitted('change')).toHaveLength(1);
  expect(wrapper.emitted('update:modelValue')).toHaveLength(1);
});

test.each(['date', 'week', 'month', 'year', 'daterange', 'monthrange', 'yearrange'] as const)('%s 不渲染确认按钮', async (type) => {
  const wrapper = mount(DatePicker, { props: { type, teleported: false } });
  await wrapper.get('input').trigger('click');
  expect(wrapper.find('button[aria-label="OK"]').exists()).toBe(false);
});

test('日期语言随 ConfigProvider 响应更新，格式化不修改全局 dayjs 语言', async () => {
  const language = ref(en);
  const wrapper = mount(ConfigProvider, { props: { locale: language.value }, slots: { default: () => h(DatePicker, { teleported: false, modelValue: new Date(2026, 10, 4), format: 'MMMM D, YYYY' }) } });
  expect(wrapper.get('input').element.value).toBe('November 4, 2026');
  await wrapper.get('input').trigger('click');
  expect(wrapper.get('[data-view-switch="month"]').text()).toBe('November');
  expect(wrapper.get('.i-date-picker__week').text()).toBe('SunMonTueWedThuFriSat');
  await wrapper.setProps({ locale: zhCn });
  expect(wrapper.get('input').element.value).toBe('十一月 4, 2026');
  expect(wrapper.get('.i-date-picker__week').text()).toBe('日一二三四五六');
});

test('automaticDropdown 仅控制聚焦，关闭后仍允许点击', async () => {
  const wrapper = mount(DatePicker, { props: { teleported: false } });
  await wrapper.get('input').trigger('focus');
  expect(wrapper.find('.i-date-picker__dropdown').exists()).toBe(true);
  wrapper.unmount();
  const manual = mount(DatePicker, { props: { teleported: false, automaticDropdown: false } });
  await manual.get('input').trigger('focus');
  expect(manual.find('.i-date-picker__dropdown').exists()).toBe(false);
  await manual.get('input').trigger('click');
  expect(manual.find('.i-date-picker__dropdown').exists()).toBe(true);
});

test('默认确认开关不阻止普通日期即时提交', async () => {
  const wrapper = mount(DatePicker, { props: { teleported: false, defaultValue: new Date(2026, 10, 4), valueFormat: 'YYYY-MM-DD' } });
  expect(wrapper.props('showConfirm')).toBe(true);
  await wrapper.get('input').trigger('click');
  await wrapper.get('[data-value="2026-11-04"]').trigger('click');
  expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['2026-11-04']);
  expect(wrapper.find('.i-date-picker__dropdown').exists()).toBe(false);
});

test('标题年份月份切换视图后返回日期视图再提交', async () => {
  const wrapper = mount(DatePicker, { props: { teleported: false, defaultValue: new Date(2026, 10, 4) } });
  await wrapper.get('input').trigger('click');
  await wrapper.get('[data-view-switch="year"]').trigger('click');
  await wrapper.get('[data-value="2027"]').trigger('click');
  expect(wrapper.find('[data-view="month"]').exists()).toBe(true);
  await wrapper.get('[data-value="02"]').trigger('click');
  expect(wrapper.find('[data-value="2027-02-04"]').exists()).toBe(true);
  expect(wrapper.emitted('change')).toBeUndefined();
});

test('日期键盘导航支持方向 Home End PageUp PageDown，禁用目标不移动', async () => {
  const wrapper = mount(DatePicker, { props: { teleported: false, defaultValue: new Date(2026, 10, 4), disabledDate: (date: Date) => date.getDate() === 5 }, attachTo: document.body });
  await wrapper.get('input').trigger('click');
  const grid = wrapper.get('[role="grid"]');
  await grid.trigger('keydown', { key: 'Home' });
  expect((document.activeElement as HTMLElement).dataset.value).toBe('2026-11-01');
  await grid.trigger('keydown', { key: 'End' });
  expect((document.activeElement as HTMLElement).dataset.value).toBe('2026-11-07');
  await grid.trigger('keydown', { key: 'PageDown' });
  expect((document.activeElement as HTMLElement).dataset.value).toBe('2026-12-07');
  await grid.trigger('keydown', { key: 'PageUp' });
  expect((document.activeElement as HTMLElement).dataset.value).toBe('2026-11-07');
  await grid.trigger('keydown', { key: 'ArrowLeft' });
  await grid.trigger('keydown', { key: 'ArrowLeft' });
  expect((document.activeElement as HTMLElement).dataset.value).toBe('2026-11-06');
  await grid.trigger('keydown', { key: 'Enter' });
  expect(wrapper.emitted('change')?.length).toBe(1);
  wrapper.unmount();
});

test('输入框下方向键进入日期网格，方向键更新模型并保持弹层', async () => {
  const wrapper = mount(DatePicker, { props: { teleported: false, defaultValue: new Date(2026, 10, 4), valueFormat: 'YYYY-MM-DD' }, attachTo: document.body });
  await wrapper.get('input').trigger('keydown', { key: 'ArrowDown' });
  expect((document.activeElement as HTMLElement).dataset.value).toBe('2026-11-04');
  await wrapper.get('[role="grid"]').trigger('keydown', { key: 'ArrowRight' });
  expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['2026-11-05']);
  expect(wrapper.find('.i-date-picker__dropdown').exists()).toBe(true);
  expect(wrapper.emitted('change')).toBeUndefined();
  await wrapper.get('[role="grid"]').trigger('keydown', { key: 'Enter' });
  expect(wrapper.emitted('change')).toHaveLength(1);
  wrapper.unmount();
});

test('日期时间范围完整后更新模型，确认只触发最终 change', async () => {
  const wrapper = mount(DatePicker, { props: { type: 'datetimerange', teleported: false, defaultValue: new Date(2026, 10, 4), valueFormat: 'YYYY-MM-DD HH:mm:ss' } });
  await wrapper.findAll('input')[0].trigger('click');
  expect(wrapper.get('button[aria-label="OK"]').attributes('disabled')).toBeDefined();
  await wrapper.get('[data-value="2026-11-04"]').trigger('click');
  await wrapper.findAll('input')[1].trigger('click');
  await wrapper.get('[data-value="2026-11-06"]').trigger('click');
  expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([['2026-11-04 00:00:00', '2026-11-06 00:00:00']]);
  await wrapper.get('button[aria-label="OK"]').trigger('click');
  expect(wrapper.emitted('change')).toHaveLength(1);
});

test('中文月份名称可从输入框按 format 解析', async () => {
  const wrapper = mount(ConfigProvider, { props: { locale: zhCn }, slots: { default: () => h(DatePicker, { format: 'MMMM D, YYYY', valueFormat: 'YYYY-MM-DD' }) } });
  await wrapper.get('input').setValue('十一月 4, 2026');
  expect(wrapper.getComponent(DatePicker).emitted('update:modelValue')?.[0]).toEqual(['2026-11-04']);
});

test('清空后关闭不会再次发出清空前的 change', async () => {
  const wrapper = mount(DatePicker, { props: { type: 'datetime', modelValue: new Date(2026, 10, 4), teleported: false } });
  await wrapper.get('input').trigger('click');
  await wrapper.get('[data-value="2026-11-06"]').trigger('click');
  await wrapper.get('.i-date-picker__clear').trigger('click');
  (wrapper.vm as unknown as { handleClose(): void }).handleClose();
  expect(wrapper.emitted('change')).toEqual([[null]]);
});

test('日期时间键盘移动保留已有时间', async () => {
  const wrapper = mount(DatePicker, { props: { type: 'datetime', modelValue: new Date(2026, 10, 4, 10, 20, 30), valueFormat: 'YYYY-MM-DD HH:mm:ss', teleported: false } });
  await wrapper.get('input').trigger('click');
  await wrapper.get('[role="grid"]').trigger('keydown', { key: 'ArrowRight' });
  expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['2026-11-05 10:20:30']);
});

test('Calendar 标题星期及控制按钮使用当前语言', async () => {
  const wrapper = mount(ConfigProvider, { props: { locale: en }, slots: { default: () => h(Calendar, { modelValue: new Date(2026, 10, 4) }) } });
  expect(wrapper.get('.i-calendar__title').text()).toBe('2026 November');
  expect(wrapper.get('.i-calendar__week').text()).toBe('SunMonTueWedThuFriSat');
  expect(wrapper.find('button[aria-label="Previous Year"]').exists()).toBe(true);
  await wrapper.setProps({ locale: zhCn });
  expect(wrapper.get('.i-calendar__week').text()).toBe('日一二三四五六');
});
