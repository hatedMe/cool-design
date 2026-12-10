import { useNamespace } from '../../hooks/use-namespace';
import { computed, defineComponent, inject, nextTick, onBeforeUnmount, type CSSProperties, type PropType, ref } from 'vue';
import { fieldDescription, formKey, useFieldControl } from '../form/context';
import { useConfig, useLocale } from '../config-provider/context';
import InputNumber from '../input-number/input-number';

type SliderValue = number | number[];
type Mark = string | { style?: CSSProperties; label?: string };

type SliderProps = {
  modelValue: SliderValue;
  min: number;
  max: number;
  step: number | 'mark';
  disabled: boolean;
  range: boolean;
  vertical: boolean;
  showInput: boolean;
  showInputControls: boolean;
  showStops: boolean;
  showTooltip: boolean;
  persistent: boolean;
  formatTooltip?: (value: number) => string;
  formatValueText?: (value: number) => string;
  placement: 'top' | 'bottom' | 'left' | 'right';
  tooltipClass?: string;
  height?: string | number;
  inputSize?: 'large' | 'default' | 'small';
  debounce: number;
  validateEvent: boolean;
  label?: string;
  ariaLabel?: string;
  rangeStartLabel?: string;
  rangeEndLabel?: string;
  marks?: Record<number, Mark>;
  size?: 'large' | 'default' | 'small';
};

export default defineComponent({
  name: 'i-slider',
  inheritAttrs: false,
  props: {
    modelValue: { type: [Number, Array] as PropType<SliderValue>, default: 0 },
    min: { type: Number, default: 0 },
    max: { type: Number, default: 100 },
    step: { type: [Number, String] as PropType<number | 'mark'>, default: 1 },
    disabled: Boolean,
    range: Boolean,
    vertical: Boolean,
    showInput: Boolean,
    showInputControls: { type: Boolean, default: true },
    showStops: Boolean,
    showTooltip: { type: Boolean, default: true },
    persistent: { type: Boolean, default: true },
    formatTooltip: Function as PropType<SliderProps['formatTooltip']>,
    formatValueText: Function as PropType<SliderProps['formatValueText']>,
    placement: { type: String as PropType<SliderProps['placement']>, default: 'top' },
    tooltipClass: String,
    height: [String, Number] as PropType<string | number>,
    inputSize: String as PropType<SliderProps['inputSize']>,
    debounce: { type: Number, default: 0 },
    validateEvent: { type: Boolean, default: true },
    label: String,
    ariaLabel: String,
    rangeStartLabel: String,
    rangeEndLabel: String,
    marks: Object as PropType<Record<number, Mark>>,
    size: { type: String as PropType<SliderProps['size']>, default: undefined }
  },
  emits: ['update:modelValue', 'input', 'change'],
  setup(props, { emit, slots, attrs }) {
    const { t } = useLocale();
    const ns = useNamespace('slider');
    const activeHandle = ref(0);
    const focusedHandle = ref<number | null>(null);
    const field = useFieldControl();
    const form = inject(formKey, undefined);
    const config = useConfig();
    const isDisabled = computed(() => props.disabled || !!(field?.disabled?.() ?? form?.disabled?.()));
    const resolvedSize = computed(() => props.size ?? field?.size?.() ?? form?.size?.() ?? config.value.size);
    const bounds = computed(() => {
      const min = Number.isFinite(props.min) ? props.min : 0;
      const max = Number.isFinite(props.max) && props.max > min ? props.max : min + 100;
      const step = props.step === 'mark' ? 1 : Number.isFinite(props.step) && props.step > 0 ? props.step : 1;
      return { min, max, step };
    });

    const precision = (value: number) => {
      const stepText = String(bounds.value.step);
      const decimals = stepText.includes('.') ? stepText.split('.')[1].length : 0;
      return Number(value.toFixed(Math.min(decimals, 12)));
    };

    const normalizeNumber = (value: number) => {
      const { min, max, step } = bounds.value;
      const numeric = Number.isFinite(value) ? value : min;
      const byMark = props.step === 'mark';
      if (byMark) {
        const markValues = Object.keys(props.marks || {}).map(Number).filter((mark) => mark >= min && mark <= max);
        if (markValues.length) return markValues.reduce((nearest, mark) => Math.abs(mark - numeric) < Math.abs(nearest - numeric) ? mark : nearest);
      } else {
        if (numeric <= min) return min;
        if (numeric >= max) return max;
      }
      const stepped = min + Math.round((numeric - min) / step) * step;
      if (byMark) return precision(Math.min(max, Math.max(min, stepped)));
      if (stepped <= min) return min;
      if (stepped >= max) return max;
      return precision(stepped);
    };

    const values = computed(() => {
      if (!props.range) return [normalizeNumber(Array.isArray(props.modelValue) ? props.modelValue[0] : props.modelValue)];
      const source = Array.isArray(props.modelValue) && props.modelValue.length >= 2
        ? props.modelValue.slice(0, 2)
        : [bounds.value.min, bounds.value.max];
      return source.map(normalizeNumber).sort((a, b) => a - b);
    });

    const percentage = (value: number) => ((value - bounds.value.min) / (bounds.value.max - bounds.value.min)) * 100;
    const displayValue = (value: number) => (props.formatTooltip ? props.formatTooltip(value) : String(value));
    const cssHeight = computed(() => (typeof props.height === 'number' ? `${props.height}px` : props.height));
    const resolvedInputSize = computed(() => props.inputSize || resolvedSize.value);
    const output = (next: number[]) => (props.range ? next : next[0]);
    const commitValue = (result: SliderValue) => {
      emit('change', result);
      if (props.validateEvent) nextTick(() => field?.validate('change'));
    };
    const emitValue = (next: number[], commit: boolean) => {
      const result = output(next);
      emit('update:modelValue', result);
      emit('input', result);
      if (commit) commitValue(result);
    };

    const update = (value: number, handle = activeHandle.value, commit = true) => {
      if (isDisabled.value) return;
      const next = [...values.value];
      next[handle] = normalizeNumber(value);
      if (props.range) {
        if (next[0] > next[1]) {
          if (handle === 0) next[1] = next[0];
          else next[0] = next[1];
        }
      }
      emitValue(next, commit);
    };

    let dragging = false;
    let dragStartY = 0;
    let dragStartValue = 0;
    const handlePointerMove = (event: PointerEvent) => {
      if (!dragging || isDisabled.value) return;
      const target = event.currentTarget as HTMLElement;
      const rect = target.getBoundingClientRect();
      const { min, max } = bounds.value;
      const value = props.vertical
        ? dragStartValue + (dragStartY - event.clientY) / rect.height * (max - min)
        : min + (event.clientX - rect.left) / rect.width * (max - min);
      update(value, activeHandle.value, false);
    };
    const stopDragging = () => {
      const shouldCommit = dragging && !isDisabled.value;
      dragging = false;
      if (shouldCommit) commitValue(output(values.value));
    };
    const startDragging = (event: PointerEvent, handle: number) => {
      if (isDisabled.value) return;
      activeHandle.value = handle;
      focusedHandle.value = handle;
      dragging = true;
      dragStartY = event.clientY;
      dragStartValue = values.value[handle];
      (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    };

    const updateFromKeyboard = (event: KeyboardEvent, handle: number) => {
      if (isDisabled.value) return;
      const { min, max, step } = bounds.value;
      const current = values.value[handle];
      const byMark = props.step === 'mark';
      const pageStep = byMark ? (max - min) / 10 : step * 4;
      let target: number;
      switch (event.key) {
        case 'ArrowRight':
        case 'ArrowUp':
          target = current + step;
          break;
        case 'ArrowLeft':
        case 'ArrowDown':
          target = current - step;
          break;
        case 'PageUp':
          target = current + pageStep;
          break;
        case 'PageDown':
          target = current - pageStep;
          break;
        case 'Home':
          target = min;
          break;
        case 'End':
          target = max;
          break;
        default:
          return;
      }
      if (byMark && target === current) return;
      event.preventDefault();
      activeHandle.value = handle;
      if (byMark) {
        update(target, handle);
        return;
      }
      const value = normalizeNumber(target);
      const next = [...values.value];
      if (value === current) {
        commitValue(output(next));
        return;
      }
      next[handle] = value;
      if (props.range) next.sort((a, b) => a - b);
      emitValue(next, true);
    };

    const handleTrackClick = (event: MouseEvent) => {
      if (isDisabled.value) return;
      // Pointer capture can send the release click to the thumb even off the track.
      if (props.vertical && (event.target as Element).closest('[role="slider"]')?.parentElement === event.currentTarget) return;
      const target = event.currentTarget as HTMLElement;
      const rect = target.getBoundingClientRect();
      const ratio = props.vertical ? 1 - (event.clientY - rect.top) / rect.height : (event.clientX - rect.left) / rect.width;
      const value = bounds.value.min + ratio * (bounds.value.max - bounds.value.min);
      const handle = props.range && Math.abs(value - values.value[1]) < Math.abs(value - values.value[0]) ? 1 : 0;
      const nextValue = normalizeNumber(value);
      if (nextValue === values.value[handle]) return;
      activeHandle.value = handle;
      update(nextValue, handle);
    };

    let inputTimer: ReturnType<typeof setTimeout> | undefined;
    onBeforeUnmount(() => {
      if (inputTimer) clearTimeout(inputTimer);
    });
    const numberInput = (value: number | null, handle: number) => {
      if (value === null) return;
      if (inputTimer) clearTimeout(inputTimer);
      if (props.debounce > 0) inputTimer = setTimeout(() => update(value, handle, false), props.debounce);
      else update(value, handle, false);
    };
    const commitInput = (value: number | null, handle: number) => {
      if (value === null) return;
      if (inputTimer) clearTimeout(inputTimer);
      update(value, handle);
    };
    const stops = computed(() => {
      if (!props.showStops) return [];
      if (props.step === 'mark') return Object.keys(props.marks || {}).map(Number).filter((value) => value >= bounds.value.min && value <= bounds.value.max).sort((a, b) => a - b);
      const result: number[] = [];
      for (let value = bounds.value.min; value <= bounds.value.max; value += bounds.value.step) result.push(precision(value));
      return result;
    });
    const markEntries = computed(() => Object.entries(props.marks || {}).map(([value, mark]) => ({ value: Number(value), mark })).filter(({ value }) => value >= bounds.value.min && value <= bounds.value.max));

    return () => (
      <div {...attrs} class={{ [ns.b()]: true, 'is-vertical': props.vertical, 'is-disabled': isDisabled.value, [ns.m(props.vertical ? 'default' : resolvedSize.value)]: true }} style={props.vertical && cssHeight.value ? { ...(attrs.style as Record<string, string> || {}), height: cssHeight.value } : attrs.style as string | undefined}>
        {props.rangeStartLabel && <span class={ns.e('label')}>{props.rangeStartLabel}</span>}
        <div class={ns.e('body')}>
          <div class={ns.e('track')} onClick={handleTrackClick} onPointermove={handlePointerMove} onPointerup={stopDragging} onPointercancel={stopDragging}>
            <div class={ns.e('bar')} style={props.vertical
              ? (props.range
                ? { bottom: `${percentage(values.value[0])}%`, height: `${percentage(values.value[1]) - percentage(values.value[0])}%` }
                : { height: `${percentage(values.value[0])}%` })
              : (props.range
                ? { left: `${percentage(values.value[0])}%`, width: `${percentage(values.value[1]) - percentage(values.value[0])}%` }
                : { width: `${percentage(values.value[0])}%` })} />
            {stops.value.map((stop) => <span class={ns.e('stop')} style={props.vertical ? { bottom: `${percentage(stop)}%` } : { left: `${percentage(stop)}%` }} />)}
            {markEntries.value.map(({ value, mark }) => {
              const markValue = typeof mark === 'string' ? mark : mark.label;
              const style = typeof mark === 'string' ? {} : mark.style;
              return <span class={ns.e('mark')} style={{ ...(props.vertical ? { bottom: `${percentage(value)}%` } : { left: `${percentage(value)}%` }), ...style }}>{slots.mark ? slots.mark({ value, label: markValue }) : markValue}</span>;
            })}
            {values.value.map((value, index) => (
              <span
                class={ns.e('handle')}
                role='slider'
                aria-describedby={fieldDescription(field, attrs['aria-describedby'])}
                tabindex={isDisabled.value ? undefined : 0}
                aria-valuemin={bounds.value.min}
                aria-valuemax={bounds.value.max}
                aria-valuenow={value}
                aria-valuetext={props.formatValueText ? props.formatValueText(value) : undefined}
                aria-orientation={props.vertical ? 'vertical' : 'horizontal'}
                aria-disabled={isDisabled.value ? 'true' : undefined}
                aria-label={props.range
                  ? (index === 0 ? props.rangeStartLabel || t('el.common.rangeStart', { label: String(props.ariaLabel || props.label || attrs['aria-label'] || '') }) : props.rangeEndLabel || t('el.common.rangeEnd', { label: String(props.ariaLabel || props.label || attrs['aria-label'] || '') }))
                  : props.ariaLabel || props.label || String(attrs['aria-label'] || t('el.slider.defaultLabel', { min: bounds.value.min, max: bounds.value.max }))}
                style={props.vertical ? { bottom: `${percentage(value)}%` } : { left: `${percentage(value)}%` }}
                onFocus={() => { activeHandle.value = index; focusedHandle.value = index; }}
                onBlur={() => { focusedHandle.value = null; }}
                onPointerdown={(event: PointerEvent) => startDragging(event, index)}
                onPointerup={() => { focusedHandle.value = null; }}
                onKeydown={(event: KeyboardEvent) => updateFromKeyboard(event, index)}
              >
                {props.showTooltip && (props.persistent || focusedHandle.value === index || (dragging && activeHandle.value === index)) && <span class={{ [ns.e('tooltip')]: true, 'is-hidden': focusedHandle.value !== index && !dragging, [props.tooltipClass || '']: Boolean(props.tooltipClass), [`is-${props.placement}`]: true }}>{displayValue(value)}</span>}
              </span>
            ))}
          </div>
        </div>
        {props.rangeEndLabel && <span class={ns.e('label')}>{props.rangeEndLabel}</span>}
        {props.showInput && props.step !== 'mark' && (
          <div class={ns.e('inputs')}>
            {values.value.map((value, index) => (
              <span key={index} class={[ns.e('input-wrap'), ns.em('input-wrap', resolvedInputSize.value)]}>
                <InputNumber
                  modelValue={value}
                  min={props.range && index === 1 ? values.value[0] : bounds.value.min}
                  max={props.range && index === 0 ? values.value[1] : bounds.value.max}
                  step={bounds.value.step}
                  size={resolvedInputSize.value}
                  controls={props.showInputControls}
                  disabled={isDisabled.value}
                  validateEvent={false}
                  id={field?.availableId?.(`${field.id}-input-${index}`)}
                  ariaLabel={props.range
                    ? (index === 0 ? props.rangeStartLabel || t('el.slider.defaultRangeStartLabel') : props.rangeEndLabel || t('el.slider.defaultRangeEndLabel'))
                    : props.ariaLabel || props.label || t('el.slider.defaultLabel', { min: bounds.value.min, max: bounds.value.max })}
                  onUpdate:modelValue={(value: number | null) => numberInput(value, index)}
                  onChange={(value: number) => commitInput(value, index)}
                />
              </span>
            ))}
          </div>
        )}
      </div>
    );
  }
});
