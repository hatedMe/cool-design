import { useNamespace } from '../../hooks/use-namespace';
import { computed, defineComponent, inject, nextTick, ref, watch, type PropType, type StyleValue } from 'vue';
import { createBEM, createNamespace } from '../../../src/utils/create';
import { fieldDescription, formKey, useFieldControl } from '../form/context';
import { useConfig, useLocale } from '../config-provider/context';
import './index.scss';

const [componentName] = createNamespace('input-number');

type Size = 'large' | 'default' | 'small';
type ControlsPosition = '' | 'right';

const decimalPlaces = (value: number) => {
  const text = String(value);
  return text.includes('e-') ? Number(text.split('e-')[1]) : (text.split('.')[1] || '').length;
};

const round = (value: number, precision?: number) => {
  if (precision === undefined) return value;
  const factor = 10 ** precision;
  return Math.round((value + Number.EPSILON) * factor) / factor;
};

export default defineComponent({
  name: componentName,
  inheritAttrs: false,
  props: {
    modelValue: { type: [Number, null] as PropType<number | null>, default: 0 },
    value: { type: [Number, null] as PropType<number | null>, default: undefined },
    min: { type: Number, default: Number.MIN_SAFE_INTEGER },
    max: { type: Number, default: Number.MAX_SAFE_INTEGER },
    step: { type: Number, default: 1 },
    stepStrictly: Boolean,
    strictly: Boolean,
    precision: Number,
    controls: { type: Boolean, default: true },
    controlsPosition: { type: String as PropType<ControlsPosition>, default: '' },
    align: { type: String as PropType<'left' | 'center' | 'right'>, default: 'center' },
    disabled: Boolean,
    readonly: Boolean,
    size: String as PropType<Size>,
    placeholder: String,
    name: String,
    id: String,
    inputmode: String as PropType<'text' | 'search' | 'none' | 'email' | 'tel' | 'url' | 'numeric' | 'decimal'>,
    tabindex: [String, Number],
    ariaLabel: String,
    formatter: Function as PropType<(value: number | null) => string>,
    disabledScientific: Boolean,
    parser: Function as PropType<(value: string) => number | null>,
    valueOnClear: [Number, String, null] as PropType<number | null | 'min' | 'max'>,
    validateEvent: { type: Boolean, default: true }
  },
  emits: ['update:modelValue', 'input', 'change', 'focus', 'blur'],
  setup(props, { attrs, emit, expose, slots }) {
    const ns = useNamespace('input-number');
    const controlNs = useNamespace('control');
    const bem = createBEM(ns.b);
    const field = useFieldControl((fallback) => props.id || fallback);
    const form = inject(formKey, undefined);
    const config = useConfig();
    const { t } = useLocale();
    const input = ref<HTMLInputElement>();
    const editing = ref(false);
    const draft = ref('');
    let userDraft = false;
    const isStrict = computed(() => props.stepStrictly || props.strictly);
    const sourceValue = computed(() => (props.value !== undefined ? props.value : props.modelValue));
    const currentValue = ref(sourceValue.value);
    const precision = computed(() => props.precision ?? Math.max(decimalPlaces(props.step), decimalPlaces(currentValue.value ?? 0)));
    const displayValue = computed(() => {
      if (editing.value) return draft.value;
      return props.formatter ? props.formatter(currentValue.value) : currentValue.value == null ? '' : String(currentValue.value);
    });

    const clamp = (value: number) => Math.min(props.max, Math.max(props.min, value));
    // 上一次提交的值：change 以它为基线去重，打字过程中的实时同步不算提交。
    const lastCommitted = ref<number | null>(currentValue.value);
    watch(sourceValue, (value) => {
      const bounded = value == null ? value : clamp(value);
      currentValue.value = bounded;
      if (bounded !== value) lastCommitted.value = bounded;
      if (bounded !== value) emit('update:modelValue', bounded);
    }, { immediate: true });
    const alignStep = (value: number) => {
      if (!isStrict.value || !props.step) return value;
      return round(Math.round(round(value / props.step, precision.value)) * props.step, precision.value);
    };
    const normalize = (value: number) => clamp(round(alignStep(value), props.precision));
    const isDisabled = () => props.disabled || !!(field?.disabled?.() ?? form?.disabled?.());
    const emitValue = (value: number | null) => {
      emit('update:modelValue', value);
      // 提交值未变化时不触发 change，避免 blur/按钮重复通知。
      if (value !== lastCommitted.value) {
        const previous = lastCommitted.value;
        lastCommitted.value = value;
        emit('change', value, previous);
        if (props.validateEvent) nextTick(() => field?.validate('change'));
      }
    };
    const isScientific = (text: string) => {
      if (!props.disabledScientific) return false;
      return props.parser
        ? /^\s*[+-]?(?:\d+\.?\d*|\.\d+)[eE][+-]?\d+\s*$/.test(text)
        : /^\s*[+-]?(?:\d+\.?\d*|\.\d+)[eE]/.test(text);
    };
    const parse = (text: string): number | null => {
      if (isScientific(text)) return null;
      if (props.parser) return props.parser(text);
      if (text.trim() === '') return null;
      const value = Number(text);
      return Number.isFinite(value) ? value : null;
    };
    const updateBy = (amount: number) => {
      if (isDisabled() || props.readonly) return;
      const base = currentValue.value ?? 0;
      if (currentValue.value !== null && ((amount > 0 && base >= props.max) || (amount < 0 && base <= props.min))) return;
      const value = normalize(round(base + amount, precision.value));
      draft.value = String(value);
      userDraft = false;
      emitValue(value);
      emit('input', value);
    };
    const clearValue = () => {
      if (isDisabled() || props.readonly) return;
      const value = props.valueOnClear === 'min' ? props.min : props.valueOnClear === 'max' ? props.max : props.valueOnClear ?? null;
      emitValue(value);
    };
    const handleInput = (event: Event) => {
      if (isDisabled() || props.readonly) return;
      const target = event.target as HTMLInputElement;
      const text = target.value;
      if (isScientific(text)) {
        target.value = displayValue.value;
        return;
      }
      draft.value = text;
      userDraft = true;
      const value = parse(text);
      emit('input', value);
      if (value !== null) emit('update:modelValue', normalize(value));
      else if (text.trim() === '') emit('update:modelValue', null);
    };
    const handleBlur = (event: FocusEvent) => {
      editing.value = false;
      if (!isDisabled() && !props.readonly) {
        const value = userDraft ? parse(draft.value) : draft.value.trim() === '' ? null : Number(draft.value);
        if (value === null) {
          if (draft.value.trim() === '') clearValue();
        } else {
          emitValue(normalize(value));
        }
      }
      emit('blur', event);
      if (props.validateEvent && event.type === 'blur') field?.validate('blur');
    };
    const focus = () => input.value?.focus();
    const blur = () => input.value?.blur();
    expose({ focus, blur });

    return () => {
      const disabled = isDisabled();
      const buttonClass = (type: 'increase' | 'decrease') => bem(type, { disabled: disabled || (type === 'increase' ? currentValue.value! >= props.max : currentValue.value! <= props.min) });
      const inputAttrs = {
        ...attrs,
        id: props.id || field?.id || props.id,
        name: props.name,
        inputmode: props.inputmode,
        tabindex: props.tabindex,
        'aria-label': props.ariaLabel ?? (attrs['aria-label'] as string | undefined),
        'aria-describedby': fieldDescription(field, attrs['aria-describedby']),
        placeholder: props.placeholder,
        disabled,
        readonly: props.readonly,
        value: displayValue.value
      };
      const inputNode = (
        <input
          {...inputAttrs}
          style={[attrs.style as StyleValue, { textAlign: props.align }]}
          ref={input}
          type='text'
          onFocus={(event) => {
            editing.value = true;
            userDraft = false;
            draft.value = currentValue.value == null ? '' : String(currentValue.value);
            emit('focus', event);
          }}
          onInput={handleInput}
          onBlur={handleBlur}
          onKeydown={(event: KeyboardEvent) => {
            if (props.disabledScientific && !props.parser && /^[eE]$/.test(event.key) && !event.ctrlKey && !event.metaKey && !event.altKey && !event.isComposing) {
              event.preventDefault();
            } else if (event.key === 'ArrowUp') {
              event.preventDefault();
              updateBy(props.step);
            } else if (event.key === 'ArrowDown') {
              event.preventDefault();
              updateBy(-props.step);
            } else if (event.key === 'Enter') {
              handleBlur(event as unknown as FocusEvent);
            }
          }}
        />
      );
      return (
        <div class={[bem({ disabled }), controlNs.m(props.size ?? field?.size?.() ?? form?.size?.() ?? config.value.size), props.controlsPosition === 'right' && 'is-controls-right']}>
          {slots.prefix?.()}
          {props.controls && props.controlsPosition !== 'right' && (
            <button type='button' class={buttonClass('decrease')} aria-label={t('el.inputNumber.decrease', 'decrease number')} disabled={disabled || currentValue.value! <= props.min} onClick={() => updateBy(-props.step)}>
              {slots['decrease-icon']?.() ?? '-'}
            </button>
          )}
          {inputNode}
          {props.controls && props.controlsPosition !== 'right' && (
            <button type='button' class={buttonClass('increase')} aria-label={t('el.inputNumber.increase', 'increase number')} disabled={disabled || currentValue.value! >= props.max} onClick={() => updateBy(props.step)}>
              {slots['increase-icon']?.() ?? '+'}
            </button>
          )}
          {props.controls && props.controlsPosition === 'right' && (
            <span class={bem('controls')}>
              <button type='button' class={buttonClass('increase')} aria-label={t('el.inputNumber.increase', 'increase number')} disabled={disabled || currentValue.value! >= props.max} onClick={() => updateBy(props.step)}>{slots['increase-icon']?.() ?? '+'}</button>
              <button type='button' class={buttonClass('decrease')} aria-label={t('el.inputNumber.decrease', 'decrease number')} disabled={disabled || currentValue.value! <= props.min} onClick={() => updateBy(-props.step)}>{slots['decrease-icon']?.() ?? '-'}</button>
            </span>
          )}
          {slots.suffix?.()}
        </div>
      );
    };
  }
});
