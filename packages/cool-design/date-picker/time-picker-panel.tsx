import { computed, defineComponent, type PropType } from 'vue';
import { useLocale } from '../config-provider/context';
import { useNamespace } from '../../hooks/use-namespace';
import { createBEM } from '../../../src/utils/create';
import type { TimeParts } from './date';

export type TimeUnit = 'hour' | 'minute' | 'second';
export type DisabledHours = (role: string) => number[];
export type DisabledMinutes = (hour: number, role: string) => number[];
export type DisabledSeconds = (hour: number, minute: number, role: string) => number[];

export default defineComponent({
  name: 'i-time-picker-panel',
  props: {
    value: { type: Object as PropType<TimeParts>, required: true },
    format: { type: String, default: 'HH:mm:ss' },
    disabled: Boolean,
    arrowControl: Boolean,
    role: { type: String, default: 'start' },
    disabledHours: Function as PropType<DisabledHours>,
    disabledMinutes: Function as PropType<DisabledMinutes>,
    disabledSeconds: Function as PropType<DisabledSeconds>
  },
  emits: ['select'],
  setup(props, { emit }) {
    const { t } = useLocale();
    const ns = useNamespace('time-picker');
    const bem = createBEM(ns.b);
    const units = computed<TimeUnit[]>(() => {
      // 列粒度跟随 format：无 mm 不渲染分列，无 ss 不渲染秒列。
      const result: TimeUnit[] = ['hour'];
      if (props.format.includes('mm')) result.push('minute');
      if (props.format.includes('ss')) result.push('second');
      return result;
    });
    const values = (unit: TimeUnit) => unit === 'hour' && (props.format.includes('hh') || props.format.includes('h')) ? Array.from({ length: 12 }, (_, index) => index + 1) : Array.from({ length: unit === 'hour' ? 24 : 60 }, (_, index) => index);
    const disabled = (unit: TimeUnit, value: number) => {
      if (props.disabled) return true;
      if (unit === 'hour') return props.disabledHours?.(props.role)?.includes(value) || false;
      if (unit === 'minute') return props.disabledMinutes?.(props.value.hour, props.role)?.includes(value) || false;
      return props.disabledSeconds?.(props.value.hour, props.value.minute, props.role)?.includes(value) || false;
    };
    const selected = (unit: TimeUnit) => unit === 'hour' && (props.format.includes('hh') || props.format.includes('h')) ? ((props.value.hour % 12) || 12) : props.value[unit];
    const label = (action: 'increase' | 'decrease', unit: TimeUnit) => t(`el.timepicker.${action}${unit[0].toUpperCase()}${unit.slice(1)}`, `${action === 'increase' ? 'Increase' : 'Decrease'} ${unit}`);
    return () => (
      <div class={bem('panel')} role='dialog'>
        {props.arrowControl && units.value.map((unit) => {
          const options = values(unit);
          const previous = options.filter((value) => value < selected(unit) && !disabled(unit, value)).pop();
          const next = options.find((value) => value > selected(unit) && !disabled(unit, value));
          return <div key={unit} class={bem('column')}>
            <button type='button' aria-label={label('increase', unit)} disabled={next == null} onClick={() => next != null && emit('select', unit, next)}>↑</button>
            <span>{String(selected(unit)).padStart(2, '0')}</span>
            <button type='button' aria-label={label('decrease', unit)} disabled={previous == null} onClick={() => previous != null && emit('select', unit, previous)}>↓</button>
          </div>;
        })}
        {!props.arrowControl && units.value.map((unit) => (
          <div class={bem('column')} role='listbox' data-unit={unit} aria-label={unit} key={unit}>
            {values(unit).map((value) => {
              const isDisabled = disabled(unit, value);
              return (
                <button
                  type='button'
                  role='option'
                  class={[bem('option'), { 'is-selected': selected(unit) === value, 'is-disabled': isDisabled }]}
                  data-unit={unit}
                  data-value={String(value).padStart(2, '0')}
                  aria-selected={selected(unit) === value}
                  aria-disabled={isDisabled || undefined}
                  disabled={isDisabled}
                  onClick={() => !isDisabled && emit('select', unit, value)}>
                  {String(value).padStart(2, '0')}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    );
  }
});
