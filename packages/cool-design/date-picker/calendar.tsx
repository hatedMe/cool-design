import { computed, defineComponent, ref, watch, type PropType } from 'vue';
import { useNamespace } from '../../hooks/use-namespace';
import { useLocale } from '../config-provider/context';
import { createBEM } from '../../../src/utils/create';
import { formatDate, pad, sameDay, toDate, type DateValue } from './date';

export type CalendarSelectDateType = 'prev-month' | 'next-month' | 'prev-year' | 'next-year' | 'today';
export type CalendarControllerType = 'button' | 'select';
export type CalendarCellType = 'prev-month' | 'current-month' | 'next-month';
export type CalendarFormatter = (type: 'year' | 'month', value: number) => string;
export interface CalendarCellData {
  day: string;
  date: Date;
  isSelected: boolean;
  type: CalendarCellType;
}
export interface CalendarHeaderSlotParams {
  date: string;
}
export interface CalendarDateCellSlotParams {
  data: CalendarCellData;
  date: Date;
}

const WEEK_NAMES = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

const startOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);

export default defineComponent({
  name: 'i-calendar',
  props: {
    modelValue: { type: [String, Number, Date] as PropType<DateValue | null>, default: null },
    range: Array as PropType<DateValue[]>,
    firstDayOfWeek: { type: Number, default: 0 },
    disabledDate: Function as PropType<(date: Date) => boolean>,
    highlightCurrent: { type: Boolean, default: true },
    controllerType: { type: String as PropType<CalendarControllerType>, default: 'button' },
    formatter: { type: Function as PropType<CalendarFormatter>, default: undefined }
  },
  emits: ['update:modelValue', 'input', 'select', 'change', 'panel-change'],
  setup(props, { emit, slots, expose }) {
    const { t } = useLocale();
    const monthLabel = (date: Date) => `${date.getFullYear()}${t('el.datepicker.year', '')} ${t(`el.datepicker.month${date.getMonth() + 1}`)}`;
    const ns = useNamespace('calendar');
    const bem = createBEM(ns.b);
    const firstDow = computed(() => {
      const value = Math.floor(props.firstDayOfWeek);
      return value >= 0 && value <= 6 ? value : 0;
    });
    const weekNames = computed(() => [
      ...WEEK_NAMES.slice(firstDow.value).map((day) => t(`el.datepicker.weeks.${day}`)),
      ...WEEK_NAMES.slice(0, firstDow.value).map((day) => t(`el.datepicker.weeks.${day}`))
    ]);

    const initialSelected = toDate(props.modelValue);
    const selected = ref<Date | null>(initialSelected);
    const cursor = ref<Date>(startOfMonth(initialSelected || new Date()));

    const calculateValidatedDateRange = (
      start: DateValue | null | undefined,
      end: DateValue | null | undefined
    ): Date[] => {
      const startDate = toDate(start);
      const endDate = toDate(end);
      if (!startDate || !endDate) {
        if (props.range?.length) console.warn('[i-calendar] range 需要包含开始和结束日期');
        return [];
      }
      if (startDate.getTime() > endDate.getTime()) {
        console.warn('[i-calendar] range 开始日期不应晚于结束日期');
        return [];
      }
      const monthDiff =
        (endDate.getFullYear() - startDate.getFullYear()) * 12 + (endDate.getMonth() - startDate.getMonth());
      if (monthDiff < 0 || monthDiff > 1) {
        console.warn('[i-calendar] range 跨度不应超过两个月');
        return [];
      }
      const first = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
      first.setDate(first.getDate() - (first.getDay() - firstDow.value + 7) % 7);
      const last = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
      last.setDate(last.getDate() + (firstDow.value + 6 - last.getDay() + 7) % 7);
      return [first, last];
    };

    const validatedRange = computed<Date[]>(() => {
      if (props.range?.length !== 2) return [];
      return calculateValidatedDateRange(props.range[0], props.range[1]);
    });

    watch(
      () => props.modelValue,
      (value) => {
        const date = toDate(value);
        selected.value = date;
        if (date && validatedRange.value.length !== 2) {
          const next = startOfMonth(date);
          if (next.getTime() !== cursor.value.getTime()) cursor.value = next;
        }
      }
    );

    const isRangeMode = computed(() => validatedRange.value.length === 2);

    const cellTypeForMonth = (date: Date, year: number, month: number): CalendarCellType => {
      if (date.getFullYear() < year || (date.getFullYear() === year && date.getMonth() < month)) return 'prev-month';
      if (date.getFullYear() > year || (date.getFullYear() === year && date.getMonth() > month)) return 'next-month';
      return 'current-month';
    };

    // 单月网格：含前后补位日期，行对齐周起始。
    const monthGrid = (year: number, month: number): { date: Date; type: CalendarCellType }[] => {
      const first = new Date(year, month, 1);
      const offset = (first.getDay() - firstDow.value + 7) % 7;
      const count = new Date(year, month + 1, 0).getDate();
      const total = Math.ceil((offset + count) / 7) * 7;
      return Array.from({ length: total }, (_, i) => {
        const date = new Date(year, month, i - offset + 1);
        return { date, type: cellTypeForMonth(date, year, month) };
      });
    };

    const days = computed<{ date: Date; type: CalendarCellType }[]>(() => {
      if (isRangeMode.value) return [];
      return monthGrid(cursor.value.getFullYear(), cursor.value.getMonth());
    });

    // 单月网格：含前后补位日期，行对齐周起始。
    const monthPanels = computed<{ anchor: Date; days: { date: Date; type: CalendarCellType }[] }[]>(() => {
      if (!isRangeMode.value) return [];
      const [start, end] = validatedRange.value;
      const panels: { anchor: Date; days: { date: Date; type: CalendarCellType }[] }[] = [];
      for (let date = new Date(start); date <= end; date.setDate(date.getDate() + 7)) {
        const anchor = startOfMonth(date);
        let panel = panels[panels.length - 1];
        if (!panel || panel.anchor.getTime() !== anchor.getTime()) {
          panel = { anchor, days: [] };
          panels.push(panel);
        }
        for (let offset = 0; offset < 7; offset++) {
          const day = new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset);
          panel.days.push({ date: day, type: cellTypeForMonth(day, anchor.getFullYear(), anchor.getMonth()) });
        }
      }
      return panels;
    });

    const headerDate = computed(() => {
      if (isRangeMode.value) {
        const [start, end] = validatedRange.value;
        return `${formatDate(start, 'YYYY-MM-DD')} ~ ${formatDate(end, 'YYYY-MM-DD')}`;
      }
      return `${cursor.value.getFullYear()}-${pad(cursor.value.getMonth() + 1)}`;
    });

    const headerLabel = computed(() => {
      if (isRangeMode.value) {
        const [start, end] = validatedRange.value;
        if (start.getFullYear() === end.getFullYear() && start.getMonth() === end.getMonth()) {
          return monthLabel(start);
        }
        return `${monthLabel(start)} ~ ${monthLabel(end)}`;
      }
      return monthLabel(cursor.value);
    });

    const selectedDay = computed(() => selected.value);

    const emitSelect = (date: Date) => {
      emit('update:modelValue', date);
      emit('input', date);
      emit('select', date);
      emit('change', date);
    };

    const pickDay = (day: Date | DateValue) => {
      const date = day instanceof Date ? new Date(day) : toDate(day);
      if (!date || props.disabledDate?.(date)) return;
      selected.value = date;
      if (!isRangeMode.value) {
        const next = startOfMonth(date);
        if (next.getTime() !== cursor.value.getTime()) {
          cursor.value = next;
          emit('panel-change', new Date(next));
        }
      }
      emitSelect(date);
    };

    const selectDate = (type: CalendarSelectDateType) => {
      if (isRangeMode.value) return;
      const year = cursor.value.getFullYear();
      const month = cursor.value.getMonth();
      if (type === 'today') {
        pickDay(new Date());
        return;
      }
      const next =
        type === 'prev-month'
          ? new Date(year, month - 1, 1)
          : type === 'next-month'
            ? new Date(year, month + 1, 1)
            : type === 'prev-year'
              ? new Date(year - 1, month, 1)
              : new Date(year + 1, month, 1);
      cursor.value = next;
      emit('panel-change', new Date(next));
    };

    expose({ selectedDay, pickDay, selectDate, calculateValidatedDateRange });

    const yearOptions = computed(() => {
      const year = cursor.value.getFullYear();
      return Array.from({ length: 21 }, (_, i) => year - 10 + i);
    });
    const monthOptions = Array.from({ length: 12 }, (_, i) => i + 1);
    const formatLabel = (type: 'year' | 'month', value: number) => {
      if (props.formatter) {
        try {
          return props.formatter(type, value);
        } catch {
          // Formatter 异常时回退到默认文案。
        }
      }
      return type === 'year' ? `${value}${t('el.datepicker.year', '')}` : t(`el.datepicker.month${value}`);
    };
    const onYearChange = (event: Event) => {
      const year = Number((event.target as HTMLSelectElement).value);
      cursor.value = new Date(year, cursor.value.getMonth(), 1);
      emit('panel-change', new Date(cursor.value));
    };
    const onMonthChange = (event: Event) => {
      const month = Number((event.target as HTMLSelectElement).value) - 1;
      cursor.value = new Date(cursor.value.getFullYear(), month, 1);
      emit('panel-change', new Date(cursor.value));
    };

    return () => {
      const renderHeader = () => {
        if (slots.header) {
          return <div class={bem('header')}>{slots.header({ date: headerDate.value })}</div>;
        }
        if (isRangeMode.value) {
          return (
            <div class={bem('header')}>
              <strong class={bem('title')}>{headerLabel.value}</strong>
            </div>
          );
        }
        if (props.controllerType === 'select') {
          return (
            <div class={bem('header')}>
              <strong class={bem('title')}>{headerLabel.value}</strong>
              <div class={bem('controls')}>
                <select aria-label={t('el.datepicker.yearTablePrompt', 'Select year')} value={cursor.value.getFullYear()} onChange={onYearChange}>
                  {yearOptions.value.map((year) => (
                    <option key={year} value={year}>
                      {formatLabel('year', year)}
                    </option>
                  ))}
                </select>
                <select aria-label={t('el.datepicker.monthTablePrompt', 'Select month')} value={cursor.value.getMonth() + 1} onChange={onMonthChange}>
                  {monthOptions.map((month) => (
                    <option key={month} value={month}>
                      {formatLabel('month', month)}
                    </option>
                  ))}
                </select>
                <button type='button' onClick={() => selectDate('today')}>
                  {t('el.datepicker.today', 'Today')}
                </button>
              </div>
            </div>
          );
        }
        return (
          <div class={bem('header')}>
            <strong class={bem('title')}>{headerLabel.value}</strong>
            <div class={bem('controls')}>
              <button type='button' aria-label={t('el.datepicker.prevYear', 'Previous Year')} onClick={() => selectDate('prev-year')}>
                «
              </button>
              <button type='button' aria-label={t('el.datepicker.prevMonth', 'Previous Month')} onClick={() => selectDate('prev-month')}>
                ‹
              </button>
              <button type='button' onClick={() => selectDate('today')}>
                {t('el.datepicker.today', 'Today')}
              </button>
              <button type='button' aria-label={t('el.datepicker.nextMonth', 'Next Month')} onClick={() => selectDate('next-month')}>
                ›
              </button>
              <button type='button' aria-label={t('el.datepicker.nextYear', 'Next Year')} onClick={() => selectDate('next-year')}>
                »
              </button>
            </div>
          </div>
        );
      };
      const cellSlot = slots['date-cell'] ?? slots.date;
      const renderCell = ({ date, type }: { date: Date; type: CalendarCellType }) => {
        const data: CalendarCellData = {
          day: formatDate(date, 'YYYY-MM-DD'),
          date,
          isSelected: !!selected.value && sameDay(date, selected.value),
          type
        };
        const disabled = props.disabledDate?.(date) ?? false;
        return (
          <button
            type='button'
            key={data.day}
            role='gridcell'
            aria-label={data.day}
            aria-pressed={data.isSelected ? 'true' : undefined}
            aria-disabled={disabled ? 'true' : undefined}
            class={{
              'is-other-month': type !== 'current-month',
              'is-selected': data.isSelected,
              'is-today': props.highlightCurrent && sameDay(date, new Date()),
              [`is-${type}`]: true
            }}
            disabled={disabled}
            onClick={() => pickDay(date)}>
            {cellSlot?.({ data, date }) ?? date.getDate()}
          </button>
        );
      };
      const renderWeekRow = () => (
        <div class={bem('week')} role='row'>
          {weekNames.value.map((day, index) => (
            <span key={`${day}-${index}`} role='columnheader'>
              {day}
            </span>
          ))}
        </div>
      );
      if (isRangeMode.value) {
        // 范围模式：按连续完整周分段渲染。
        return (
          <div class={[bem(), { 'is-range': isRangeMode.value }]}>
            {renderHeader()}
            <div class={bem('range-panels')}>
              {monthPanels.value.map((panel) => (
                <div class={bem('panel')} key={formatDate(panel.anchor, 'YYYY-MM')}>
                  {renderWeekRow()}
                  <div class={bem('grid')} role='grid'>
                    {panel.days.map(renderCell)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      }
      return (
        <div class={[bem(), { 'is-range': isRangeMode.value }]}>
          {renderHeader()}
          {renderWeekRow()}
          <div class={bem('grid')} role='grid'>
            {days.value.map(renderCell)}
          </div>
        </div>
      );
    };
  }
});
