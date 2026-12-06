import { useLocale } from '../config-provider/context';
import {
  computed,
  defineComponent,
  inject,
  watch,
  h,
  nextTick,
  ref,
  type CSSProperties,
  type PropType
} from 'vue';
import { normalizeClass } from 'vue';
import Tooltip, { type TooltipInstance } from '../tooltip';
import type { FloatingOptions, Placement } from '../../../src/utils/use-floating';
import { formKey, useField } from '../form/context';
import { useConfig, type Size } from '../config-provider/context';
import { useNamespace } from '../../hooks/use-namespace';
import { useComposition } from '../../hooks/index.ts';

export interface MentionOption {
  value?: string;
  label?: string;
  disabled?: boolean;
  [key: string]: unknown;
}
export interface MentionOptionProps {
  value?: string;
  label?: string;
  disabled?: string;
}
export type MentionFilterOption = boolean | ((pattern: string, option: MentionOption) => boolean);

export default defineComponent({
  name: 'i-mention',
  props: {
    modelValue: { type: String, default: '' },
    options: { type: Array as PropType<MentionOption[]>, default: () => [] },
    props: Object as PropType<MentionOptionProps>,
    prefix: { type: [String, Array] as PropType<string | string[]>, default: '@' },
    split: { type: String, default: ' ' },
    filterOption: { type: [Boolean, Function] as PropType<MentionFilterOption>, default: true },
    placement: { type: String as PropType<Placement>, default: 'bottom' },
    showArrow: Boolean,
    offset: { type: Number, default: 0 },
    teleported: { type: Boolean, default: true },
    persistent: Boolean,
    fallbackPlacements: { type: Array as PropType<Placement[]>, default: () => ['top', 'bottom'] },
    popperOptions: { type: Object as PropType<FloatingOptions>, default: undefined },
    whole: Boolean,
    checkIsWhole: Function as PropType<(pattern: string, prefix: string) => boolean>,
    loading: Boolean,
    popperClass: [String, Array, Object],
    popperStyle: [String, Object] as PropType<string | CSSProperties>,
    effect: { type: String as PropType<'light' | 'dark'>, default: 'light' },
    type: { type: String as PropType<'text' | 'textarea'>, default: 'text' },
    rows: { type: Number, default: 3 },
    placeholder: String,
    disabled: Boolean,
    clearable: Boolean,
    size: String as PropType<Size>,
    validateEvent: { type: Boolean, default: true }
  },
  emits: ['update:modelValue', 'change', 'input', 'search', 'select', 'whole-remove', 'focus', 'blur', 'clear'],
  setup(props, { emit, slots, expose }) {
    const { t } = useLocale();
    const field = useField();
    const form = inject(formKey, undefined);
    const config = useConfig();
    const ns = useNamespace('mention');
    const controlNs = useNamespace('control');
    const { isComposing, handleCompositionStart, handleCompositionEnd } = useComposition();
    const inputRef = ref<HTMLInputElement | HTMLTextAreaElement>();
    const tooltip = ref<TooltipInstance>();
    const open = ref(false);
    const pattern = ref('');
    const activePrefix = ref('@');
    const highlighted = ref(-1);
    const isDisabled = () => props.disabled || !!(field?.disabled?.() ?? form?.disabled?.());

    const labelKey = computed(() => props.props?.label || 'label');
    const valueKey = computed(() => props.props?.value || 'value');
    const disabledKey = computed(() => props.props?.disabled || 'disabled');
    const prefixes = computed(() => (Array.isArray(props.prefix) ? props.prefix : [props.prefix]));

    const filtered = computed<MentionOption[]>(() => {
      const list = props.options;
      if (props.filterOption === false) return list;
      const filter = typeof props.filterOption === 'function' ? props.filterOption : null;
      return list.filter((option) => {
        const label = String(option[labelKey.value] ?? option[valueKey.value] ?? '');
        return filter ? filter(pattern.value, option) : label.toLowerCase().includes(pattern.value.toLowerCase());
      });
    });

    const setOpen = (value: boolean) => {
      if (open.value === value || (value && isDisabled())) return;
      open.value = value;
      if (value) highlighted.value = -1;
    };

    watch(isDisabled, (disabled) => { if (disabled) setOpen(false); });

    const detectToken = (value: string, caret: number) => {
      const before = value.slice(0, caret);
      for (const prefix of prefixes.value) {
        const matched = before.match(new RegExp(`(?:^|\\s)(${escapeRegExp(prefix)})([^\\s${prefixsToString()}]*)$`));
        if (matched) return { prefix, pattern: matched[2] };
      }
      return null;
    };
    // `-` 不转义时可能在字符类中形成范围，一并纳入转义集合。
    const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&');
    const prefixsToString = () => prefixes.value.map(escapeRegExp).join('');

    const syncToken = () => {
      const element = inputRef.value;
      if (!element) return null;
      const caret = element.selectionStart ?? element.value.length;
      return detectToken(element.value, caret);
    };

    const handleInput = (event: Event) => {
      if (isDisabled()) return;
      const element = event.target as HTMLInputElement | HTMLTextAreaElement;
      const value = element.value;
      emit('input', value);
      emit('update:modelValue', value);
      const token = detectToken(value, element.selectionStart ?? value.length);
      if (token) {
        pattern.value = token.pattern;
        activePrefix.value = token.prefix;
        setOpen(true);
        emit('search', token.pattern, token.prefix);
      } else {
        setOpen(false);
      }
    };

    const commitValue = (value: string) => {
      emit('update:modelValue', value);
      emit('change', value);
      if (props.validateEvent) nextTick(() => field?.validate('change'));
    };

    const selectOption = (option: MentionOption) => {
      if (isDisabled() || option[disabledKey.value]) return;
      const element = inputRef.value;
      const value = String(option[valueKey.value] ?? '');
      if (element) {
        const token = syncToken();
        const caret = element.selectionStart ?? element.value.length;
        const text = element.value;
        if (token) {
          const beforeToken = text.slice(0, caret - token.pattern.length - token.prefix.length);
          const after = text.slice(caret);
          const next = `${beforeToken}${token.prefix}${value}${props.split}${after}`;
          commitValue(next);
          nextTick(() => {
            const caretPos = beforeToken.length + token.prefix.length + value.length + props.split.length;
            element.setSelectionRange(caretPos, caretPos);
          });
        } else {
          commitValue(text);
        }
      }
      emit('select', option, activePrefix.value);
      setOpen(false);
    };
    const onChange = (event: Event) => {
      if (isDisabled()) return;
      emit('change', (event.target as HTMLInputElement | HTMLTextAreaElement).value);
    };

    const onKeydown = (event: KeyboardEvent) => {
      if (isDisabled()) return;
      if (isComposing.value || event.isComposing) return;
      const element = inputRef.value;
      if (event.key === 'Escape') {
        setOpen(false);
        return;
      }
      if (open.value && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
        event.preventDefault();
        const list = filtered.value;
        if (!list.length) return;
        const step = event.key === 'ArrowDown' ? 1 : -1;
        highlighted.value = (highlighted.value + step + list.length) % list.length;
        return;
      }
      if (open.value && (event.key === 'Enter' || event.key === 'Tab')) {
        const option = filtered.value[highlighted.value];
        if (option) {
          event.preventDefault();
          selectOption(option);
        }
        return;
      }
      if (event.key === 'Backspace' && props.whole && element) {
        if (element.selectionStart !== element.selectionEnd) return;
        const caret = element.selectionStart ?? element.value.length;
        const splitLength = props.split.length;
        if (!splitLength || element.value.slice(caret - splitLength, caret) !== props.split) return;
        const tokenEnd = caret - splitLength;
        const token = detectToken(element.value, tokenEnd);
        if (token) {
          const isWhole = props.checkIsWhole ? props.checkIsWhole(token.pattern, token.prefix) : props.options.some(option => String(option[valueKey.value] ?? '') === token.pattern);
          if (isWhole) {
            event.preventDefault();
            const text = element.value;
            const position = tokenEnd - token.pattern.length - token.prefix.length;
            const next = text.slice(0, position) + text.slice(caret);
            commitValue(next);
            emit('whole-remove', token.pattern, token.prefix);
            nextTick(() => {
              element.setSelectionRange(position, position);
            });
          }
        }
      }
    };

    const clear = () => {
      if (isDisabled()) return;
      commitValue('');
      emit('clear');
    };

    expose({
      input: inputRef,
      tooltip,
      dropdownVisible: computed(() => open.value)
    });

    return () => {
      const list = filtered.value;
      const shared: Record<string, unknown> = {
        ref: inputRef,
        class: ns.e('input'),
        type: props.type === 'textarea' ? undefined : 'text',
        value: props.modelValue,
        placeholder: props.placeholder,
        disabled: isDisabled(),
        rows: props.type === 'textarea' ? props.rows : undefined,
        onInput: (event: Event) => {
          // IME 组合期间跳过触发符探测，组合结束后再统一处理。
          if (!isComposing.value && !(event as InputEvent).isComposing) handleInput(event);
        },
        onCompositionstart: handleCompositionStart,
        onCompositionend: (event: CompositionEvent) => {
          handleCompositionEnd();
          handleInput(event);
        },
        onChange,
        onKeydown,
        onFocus: (event: FocusEvent) => {
          emit('focus', event);
        },
        onBlur: (event: FocusEvent) => {
          emit('blur', event);
          if (props.validateEvent) nextTick(() => field?.validate('blur'));
        }
      };
      return (
        <div
          class={[
            ns.b(),
            controlNs.m(props.size ?? field?.size?.() ?? form?.size?.() ?? config.value.size),
            { 'is-disabled': isDisabled() }
          ]}>
          {h(props.type === 'textarea' ? 'textarea' : 'input', shared)}
          {props.clearable && props.modelValue && !isDisabled() && (
            <button type='button' class={ns.e('clear')} aria-label={t('el.common.clear')} onClick={clear}>
              ×
            </button>
          )}
          <Tooltip ref={tooltip} virtualTriggering virtualRef={inputRef.value} visible={open.value}
            trigger={[]} hideAfter={0} closeOnOutside persistent={props.persistent} eager contentRole='listbox' teleported={props.teleported}
            placement={props.popperOptions?.placement ?? props.placement} fallbackPlacements={props.fallbackPlacements}
            effect={props.effect} offset={props.popperOptions?.offset ?? props.offset}
            popperClass={normalizeClass([ns.e('dropdown'), ns.em('dropdown', props.effect), props.popperClass])}
            popperStyle={props.popperStyle} showArrow={props.showArrow} arrowClass={ns.e('arrow')}
            onUpdate:visible={(value: boolean) => { if (!value) setOpen(false); }}>
            {{ content: () => (
              <div class={ns.e('list')}>
                {slots.header?.()}
                {props.loading && (
                  <div class={ns.e('loading')}>{slots.loading?.() ?? t('el.common.loading')}</div>
                )}
                {!props.loading && !list.length && <div class={ns.e('empty')}>{t('el.common.noData')}</div>}
                {!props.loading &&
                  list.map((option, index) => (
                    <div
                      key={String(option[valueKey.value])}
                      role='option'
                      aria-selected={index === highlighted.value}
                      aria-disabled={Boolean(option[disabledKey.value]) || undefined}
                      class={[
                        ns.e('option'),
                        {
                          'is-highlighted': index === highlighted.value,
                          'is-disabled': Boolean(option[disabledKey.value])
                        }
                      ]}
                      onMousedown={(event: MouseEvent) => {
                        event.preventDefault();
                        selectOption(option);
                      }}>
                      {slots.label?.({ item: option }) ?? String(option[labelKey.value] ?? option[valueKey.value] ?? '')}
                    </div>
                  ))}
                {slots.footer?.()}
              </div>
            ) }}
          </Tooltip>
        </div>
      );
    };
  }
});
