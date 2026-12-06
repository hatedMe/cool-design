import { mount } from '@vue/test-utils';
import { expect, test } from 'vitest';
import Calendar from '..';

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
