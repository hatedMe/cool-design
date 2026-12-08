import { mount } from '@vue/test-utils';
import { expect, test, vi } from 'vitest';
import Calendar from '..';

test.each([
  { range: [new Date(2026, 11, 29), new Date(2027, 0, 3)], start: '2026-12-28', end: '2027-01-03', lengths: [7], months: ['2026-12'] },
  { range: [new Date(2026, 3, 1), new Date(2026, 4, 31)], start: '2026-03-30', end: '2026-05-31', lengths: [7, 28, 28], months: ['2026-03', '2026-04', '2026-05'] }
])('范围 $start 至 $end 按周起点月份分段且连续不重复', ({ range, start, end, lengths, months }) => {
  const wrapper = mount(Calendar, { props: { range, firstDayOfWeek: 1 } });
  try {
    const panels = wrapper.findAll('.i-calendar__panel');
    expect(panels.map(panel => panel.findAll('[role="gridcell"]').length)).toEqual(lengths);
    const days = panels.flatMap((panel, index) => {
      const values = panel.findAll('[role="gridcell"]').map(cell => {
        const label = cell.attributes('aria-label');
        if (label === undefined) throw new Error('日期格缺少 aria-label');
        return label;
      });
      expect(values.length % 7).toBe(0);
      for (let i = 0; i < values.length; i += 7) {
        expect(values[i].slice(0, 7)).toBe(months[index]);
        const [year, month, day] = values[i].split('-').map(Number);
        expect(new Date(year, month - 1, day).getDay()).toBe(1);
      }
      return values;
    });
    expect(days[0]).toBe(start);
    expect(days.at(-1)).toBe(end);
    expect(new Set(days).size).toBe(days.length);
    for (let i = 1; i < days.length; i++) {
      const [year, month, day] = days[i - 1].split('-').map(Number);
      const next = new Date(year, month - 1, day + 1);
      const [nextYear, nextMonth, nextDay] = days[i].split('-').map(Number);
      expect(next.getTime()).toBe(new Date(nextYear, nextMonth - 1, nextDay).getTime());
    }
  } finally {
    wrapper.unmount();
  }
});

test.each([
  { range: [new Date(2026, 10, 10), new Date(2026, 10, 3)] },
  { range: [new Date(2026, 9, 1), new Date(2026, 11, 1)] }
])('非法范围 $range 回退固定模型月份', ({ range }) => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const wrapper = mount(Calendar, { props: { range, modelValue: new Date(2026, 10, 15), firstDayOfWeek: 1 } });
  try {
    expect(wrapper.classes()).not.toContain('is-range');
    expect(wrapper.findAll('.i-calendar__panel')).toHaveLength(0);
    expect(wrapper.get('[aria-pressed="true"]').attributes('aria-label')).toBe('2026-11-15');
    expect(wrapper.findAll('[role="gridcell"]')).toHaveLength(42);
    expect(warn).toHaveBeenCalledTimes(1);
  } finally {
    wrapper.unmount();
    warn.mockRestore();
  }
});

test('范围接受非周边界并对齐、裁剪到覆盖周，不渲染范围外整月', () => {
  const wrapper = mount(Calendar, {
    props: { range: [new Date(2026, 10, 3), new Date(2026, 10, 10)], firstDayOfWeek: 1 }
  });
  try {
    expect(wrapper.classes()).toContain('is-range');
    const days = wrapper.findAll('[role="gridcell"]').map(cell => cell.attributes('aria-label'));
    expect(days).toHaveLength(14);
    expect(days[0]).toBe('2026-11-02');
    expect(days.at(-1)).toBe('2026-11-15');
    expect(wrapper.findAll('.i-calendar__panel')).toHaveLength(1);
  } finally {
    wrapper.unmount();
  }
});

test('跨月范围按周衔接且无重复日期', () => {
  const wrapper = mount(Calendar, {
    props: { range: [new Date(2026, 10, 28), new Date(2026, 11, 3)], firstDayOfWeek: 1 }
  });
  try {
    const days = wrapper.findAll('[role="gridcell"]').map(cell => cell.attributes('aria-label'));
    expect(days[0]).toBe('2026-11-23');
    expect(days.at(-1)).toBe('2026-12-06');
    expect(new Set(days).size).toBe(days.length);
    expect(days).toHaveLength(14);
  } finally {
    wrapper.unmount();
  }
});
