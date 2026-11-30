import { computed, defineComponent, nextTick, ref, watch, type PropType } from 'vue';
import { useNamespace } from '../../hooks/use-namespace';
import { createBEM } from '../../../src/utils/create';
import dayjs, { type Dayjs } from 'dayjs';
import { getWeekNumber, getWeekStart, sameDay, toDate, type DateModelValue, type DateValue } from './date';
import { useLocale } from '../config-provider/context';

export type DatePanelType = 'date' | 'dates' | 'week' | 'month' | 'year' | 'quarter';
export interface DatePickerPanelCell {
  date: Date;
  dayjs: Dayjs;
  text: number;
  renderText?: string;
  type: 'normal' | 'today' | 'prev-month' | 'next-month';
  row: number;
  column: number;
  timestamp: number;
  disabled: boolean;
  customClass?: string;
  isCurrent: boolean;
  isSelected: boolean;
  selected?: Dayjs;
  inRange: boolean;
  start: boolean;
  end: boolean;
}

export default defineComponent({
  name: 'i-date-picker-calendar-panel',
  props: {
    modelValue: { type: [String, Number, Date, Array] as PropType<DateValue | Array<DateValue | null> | null>, default: null },
    type: { type: String as PropType<DatePanelType>, default: 'date' },
    standalone: Boolean,
    disabled: Boolean,
    rangeSelection: Boolean,
    disabledDate: Function as PropType<(date: Date) => boolean>,
    firstDayOfWeek: { type: Number, default: 0 },
    defaultValue: { type: [String, Number, Date, Array] as PropType<DateModelValue>, default: null },
    cellClassName: [String, Function] as PropType<string | ((date: Date) => string)>,
    showWeekNumber: Boolean,
    cursorValue: { type: [String, Number, Date] as PropType<DateValue | null>, default: null },
    hoverValue: { type: [String, Number, Date] as PropType<DateValue | null>, default: null }
  },
  emits: ['select', 'navigate', 'panel-change', 'hover'],
  setup(props, { emit, slots }) {
    const { locale, t } = useLocale();
    const view = ref<DatePanelType>(props.type);
    const grid = ref<HTMLElement>();
    watch(() => props.type, (type) => { view.value = type; });
    const ns = useNamespace('date-picker');
    const bem = createBEM(ns.b);
    const cursor = ref(toDate(props.cursorValue) || toDate(Array.isArray(props.modelValue) ? props.modelValue[0] : props.modelValue) || toDate(Array.isArray(props.defaultValue) ? props.defaultValue[0] : props.defaultValue) || new Date());
    watch(() => props.cursorValue, (value) => { if (value != null) cursor.value = toDate(value) || cursor.value; });
    const days = computed(() => {
      const first = new Date(cursor.value.getFullYear(), cursor.value.getMonth(), 1);
      const offset = (first.getDay() - props.firstDayOfWeek + 7) % 7;
      const count = new Date(cursor.value.getFullYear(), cursor.value.getMonth() + 1, 0).getDate();
      return Array.from({ length: Math.ceil((offset + count) / 7) * 7 }, (_, index) => new Date(cursor.value.getFullYear(), cursor.value.getMonth(), index - offset + 1));
    });
    const selectedValues = computed(() => (Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]).map(toDate).filter((date): date is Date => date != null));
    const isCalendar = computed(() => view.value === 'date' || view.value === 'dates' || view.value === 'week');
    const move = (amount: number, mode: 'month' | 'year') => {
      if (props.disabled) return;
      const next = dayjs(cursor.value).add(amount, mode);
      cursor.value = (props.standalone ? next : next.startOf('month')).toDate();
      emit('panel-change', cursor.value, mode, isCalendar.value ? 'date' : props.type);
    };
    const select = (date: Date) => {
      if (props.disabled || props.disabledDate?.(date)) return;
      if (!isCalendar.value && view.value !== props.type) {
        cursor.value = date;
        view.value = view.value === 'year' ? 'month' : props.type;
        emit('panel-change', date, view.value === 'month' ? 'year' : 'month', view.value);
        return;
      }
      emit('select', date);
    };
    const navigation = (slot: string, label: string, amount: number, mode: 'month' | 'year') =>
      <button type='button' aria-label={label} disabled={props.disabled} onClick={() => move(amount, mode)}>
        {slots[slot]?.() ?? (amount < 0 ? '‹' : '›')}
      </button>;
    const renderCalendarHeader = () => <header class={[bem('panel-header'), 'has-year-navigation']}>
      {navigation('prev-year', t('el.datepicker.prevYear', 'Previous Year'), -1, 'year')}
      {navigation('prev-month', t('el.datepicker.prevMonth', 'Previous Month'), -1, 'month')}
      <strong><button type='button' data-view-switch='year' disabled={props.disabled} onClick={() => (view.value = 'year')}>{cursor.value.getFullYear()}{t('el.datepicker.year', '')}</button><button type='button' data-view-switch='month' disabled={props.disabled} onClick={() => (view.value = 'month')}>{t(`el.datepicker.month${cursor.value.getMonth() + 1}`, dayjs(cursor.value).locale(locale.value.name).format('MMMM'))}</button></strong>
      {navigation('next-month', t('el.datepicker.nextMonth', 'Next Month'), 1, 'month')}
      {navigation('next-year', t('el.datepicker.nextYear', 'Next Year'), 1, 'year')}
    </header>;
    const unitView = computed(() => {
      const year = cursor.value.getFullYear();
      const month = cursor.value.getMonth();
      if (view.value === 'year') {
        const start = props.standalone ? year - year % 10 : year - 5;
        const length = props.standalone ? 10 : 12;
        return { label: start + ' - ' + (start + length - 1), step: 10,
          dates: Array.from({ length }, (_, index) => new Date(start + index, props.standalone ? 0 : month, 1)) };
      }
      const step = view.value === 'quarter' ? 3 : 1;
      return { label: year + t('el.datepicker.year', ''), step: 1,
        dates: Array.from({ length: 12 / step }, (_, index) => new Date(year, index * step, 1)) };
    });
    const renderUnit = (date: Date, index: number) => {
      const unit = view.value === 'year' ? 'year' : view.value === 'quarter' ? 'quarter' : 'month';
      const start = dayjs(date).locale(locale.value.name);
      const end = start.add(1, unit);
      const allowed = props.standalone && props.disabledDate
        ? Array.from({ length: end.diff(start, 'day') }, (_, index) => start.add(index, 'day').toDate()).find((day) => !props.disabledDate?.(day))
        : date;
      const blockedQuarter = !props.standalone && unit === 'quarter' && props.disabledDate
        && Array.from({ length: end.diff(start, 'day') }, (_, index) => start.add(index, 'day').toDate()).some(props.disabledDate);
      const disabled = props.disabled || !allowed || !!blockedQuarter;
      const value = unit === 'year' ? String(date.getFullYear()) : unit === 'quarter' ? String(start.quarter()) : start.format('MM');
      const label = unit === 'year' ? value : unit === 'quarter' ? 'Q' + value : t(`el.datepicker.months.${['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'][date.getMonth()]}`, start.locale(locale.value.name).format('MMM'));
      const selected = selectedValues.value.some((item) => dayjs(item).isSame(start, unit));
      let rangeStart: number | undefined;
      let rangeEnd: number | undefined;
      if (props.standalone && props.rangeSelection) {
        const [first, second] = selectedValues.value;
        const last = second ?? toDate(props.hoverValue);
        if (first) {
          rangeStart = dayjs(first).startOf(unit).valueOf();
          if (last) {
            rangeEnd = dayjs(last).startOf(unit).valueOf();
            if (rangeEnd < rangeStart) [rangeStart, rangeEnd] = [rangeEnd, rangeStart];
          }
        }
      }
      const timestamp = start.valueOf();
      const cell: DatePickerPanelCell = {
        date, dayjs: start, timestamp, text: unit === 'year' ? date.getFullYear() : index,
        renderText: unit === 'year' ? undefined : label, type: 'normal', row: Math.floor(index / 4), column: index % 4,
        disabled, isCurrent: false, isSelected: selected,
        inRange: rangeStart !== undefined && rangeEnd !== undefined && timestamp >= rangeStart && timestamp <= rangeEnd,
        start: timestamp === rangeStart, end: timestamp === rangeEnd
      };
      return <button key={value} type='button' role='gridcell' data-value={value} class={{ 'is-selected': selected }} disabled={disabled} aria-disabled={disabled || undefined} tabindex={dayjs(date).isSame(cursor.value, unit) ? 0 : -1} onFocus={() => (cursor.value = date)} onClick={() => allowed && !disabled && select(allowed)} onMouseenter={() => props.standalone && props.rangeSelection && emit('hover', date)}>
        {slots.date?.(cell) ?? label}
      </button>;
    };
    const renderDay = (date: Date, index: number) => {
      const matching = selectedValues.value.find((item) => sameDay(item, date));
      const rangeStart = selectedValues.value[0];
      const rangeEnd = selectedValues.value[1];
      const hasRange = !props.standalone || props.rangeSelection;
      const inRange = hasRange && !!rangeStart && !!rangeEnd && date >= rangeStart && date <= rangeEnd;
      const hoverEnd = toDate(props.hoverValue);
      const rawValue = Array.isArray(props.modelValue) ? props.modelValue : null;
      const pendingRange = hasRange && rawValue?.length === 2 && rawValue[0] != null && rawValue[1] == null;
      const hovered = pendingRange && hoverEnd && ((date >= rangeStart && date <= hoverEnd) || (date >= hoverEnd && date <= rangeStart));
      const weekStart = getWeekStart(date, props.firstDayOfWeek);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 6);
      const selectedWeek = props.type === 'week' && selectedValues.value.some((item) => item >= weekStart && item <= weekEnd);
      const start = hasRange && !!rangeStart && sameDay(rangeStart, date);
      const end = hasRange && !!rangeEnd && sameDay(rangeEnd, date);
      const today = sameDay(date, new Date());
      const otherMonth = date.getMonth() !== cursor.value.getMonth();
      const customClass = typeof props.cellClassName === 'function' ? props.cellClassName(date) : props.cellClassName;
      const disabled = props.disabled || Boolean(props.disabledDate?.(date));
      const value = dayjs(date).format('YYYY-MM-DD');
      const isCurrent = !!matching && !props.rangeSelection && props.type === 'date';
      const isSelected = !!matching && !props.rangeSelection && props.type === 'dates';
      const cell: DatePickerPanelCell = {
        date, dayjs: dayjs(date).locale(locale.value.name), text: date.getDate(), timestamp: date.getTime(),
        type: otherMonth ? (date < cursor.value ? 'prev-month' : 'next-month') : today ? 'today' : 'normal',
        row: Math.floor(index / 7), column: index % 7, disabled, customClass, isCurrent,
        isSelected, selected: matching && isSelected ? dayjs(matching) : undefined, inRange, start, end
      };
      return <>
        {props.showWeekNumber && index % 7 === 0 && <span class={bem('week-number-row')}>{getWeekNumber(date, props.firstDayOfWeek)}</span>}
        <button key={value} type='button' role='gridcell' data-value={value} class={[customClass, {
          'is-other-month': otherMonth, 'is-selected': matching, 'is-in-week': selectedWeek,
          'is-in-range': inRange || hovered, 'is-start-date': start, 'is-end-date': end, 'is-today': today
        }]} aria-selected={!!matching} disabled={disabled} tabindex={sameDay(date, cursor.value) ? 0 : -1} onFocus={() => (cursor.value = date)} onClick={() => select(date)} onMouseenter={() => emit('hover', date)}>
          {slots.date?.(cell) ?? date.getDate()}
        </button>
      </>;
    };
    const onKeydown = async (event: KeyboardEvent) => {
      if (props.disabled) return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        select(cursor.value);
        return;
      }
      const date = new Date(cursor.value);
      const calendar = isCalendar.value;
      const steps: Record<string, number> = calendar
        ? { ArrowUp: -7, ArrowDown: 7, ArrowLeft: -1, ArrowRight: 1, Home: -date.getDay(), End: 6 - date.getDay(), PageUp: -new Date(date.getFullYear(), date.getMonth(), 0).getDate(), PageDown: new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate() }
        : { ArrowUp: -4, ArrowDown: 4, ArrowLeft: -1, ArrowRight: 1 };
      if (!(event.key in steps)) return;
      event.preventDefault();
      event.stopPropagation();
      const step = props.type === 'week' ? Math.sign(steps[event.key]) * 7 : steps[event.key];
      if (calendar) date.setDate(date.getDate() + step);
      else if (view.value === 'year') date.setFullYear(date.getFullYear() + step);
      else date.setMonth(date.getMonth() + step * (view.value === 'quarter' ? 3 : 1));
      if (props.disabledDate?.(date)) return;
      cursor.value = date;
      if (!props.rangeSelection && props.type !== 'dates' && view.value === props.type) emit('navigate', date);
      await nextTick();
      const value = dayjs(date).format(calendar ? 'YYYY-MM-DD' : view.value === 'year' ? 'YYYY' : 'MM');
      grid.value?.querySelector<HTMLElement>(`[data-value="${value}"]`)?.focus();
    };
    return () => {
      if (!isCalendar.value) {
        const { label, step, dates } = unitView.value;
        return <>
          <header class={bem('panel-header')}>
            {navigation('prev-year', view.value === 'year' ? '上一组年份' : t('el.datepicker.prevYear', 'Previous Year'), -step, 'year')}
            <strong><button type='button' data-view-switch='year' disabled={props.disabled || view.value === 'year'} onClick={() => (view.value = 'year')}>{label}</button></strong>
            {navigation('next-year', view.value === 'year' ? '下一组年份' : t('el.datepicker.nextYear', 'Next Year'), step, 'year')}
          </header>
          <div ref={grid} onKeydown={onKeydown} class={bem('panel')} role='grid' data-view={view.value} onMouseleave={() => props.standalone && props.rangeSelection && emit('hover', null)}>{dates.map(renderUnit)}</div>
        </>;
      }
      return (
        <div class={bem('calendar-panel')} role='dialog'>
          {renderCalendarHeader()}
          <div class={bem('week')}>
            {props.showWeekNumber && <span class={bem('week-number')}>{t('el.datepicker.week', 'Week')}</span>}
            {Array.from({ length: 7 }, (_, index) => t(`el.datepicker.weeks.${['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][(index + props.firstDayOfWeek) % 7]}`)).map((day) => <span key={day}>{day}</span>)}
          </div>
          <div role='grid' ref={grid} onKeydown={onKeydown} class={[bem('grid'), props.showWeekNumber && 'has-week-number']} onMouseleave={() => emit('hover', null)}>{days.value.map(renderDay)}</div>
        </div>
      );
    };
  }
});
