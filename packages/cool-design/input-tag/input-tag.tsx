import Tooltip from '../tooltip';
import { computed, defineComponent, inject, nextTick, ref, watch, type PropType } from 'vue';
import { fieldDescription, formKey, useFieldControl } from '../form/context';
import { useConfig, useLocale, type Size } from '../config-provider/context';
import { useNamespace } from '../../hooks/use-namespace';
import Icon from '../icon';

export type InputTagTrigger = 'Enter' | 'Space';
export type InputTagTagType = 'primary' | 'success' | 'info' | 'warning' | 'danger';
export type InputTagTagEffect = 'light' | 'dark' | 'plain';

export default defineComponent({
  name: 'i-input-tag',
  inheritAttrs: false,
  props: {
    modelValue: Array as PropType<string[]>,
    max: Number,
    tagType: { type: String as PropType<InputTagTagType>, default: 'info' },
    effect: { type: String, default: 'light' },
    tagEffect: { type: String as PropType<InputTagTagEffect>, default: 'light' },
    trigger: { type: String as PropType<InputTagTrigger>, default: 'Enter' },
    draggable: Boolean,
    delimiter: [String, RegExp] as PropType<string | RegExp>,
    size: String as PropType<Size>,
    collapseTags: Boolean,
    collapseTagsTooltip: Boolean,
    maxCollapseTags: { type: Number, default: 1 },
    saveOnBlur: { type: Boolean, default: true },
    clearable: Boolean,
    clearIcon: [String, Object],
    disabled: Boolean,
    validateEvent: { type: Boolean, default: true },
    readonly: Boolean,
    autofocus: Boolean,
    id: String,
    tabindex: [String, Number],
    maxlength: [String, Number],
    minlength: [String, Number],
    placeholder: String,
    autocomplete: { type: String, default: 'off' }
  },
  emits: ['update:modelValue', 'change', 'input', 'add-tag', 'remove-tag', 'drag-tag', 'focus', 'blur', 'clear'],
  setup(props, { attrs, emit, slots, expose }) {
    const field = useFieldControl();
    const form = inject(formKey, undefined);
    const config = useConfig();
    const { t } = useLocale();
    const ns = useNamespace('input-tag');
    const controlNs = useNamespace('control');
    const input = ref<HTMLInputElement>();
    const isComposing = ref(false);
    let compositionValue: string | undefined;
    const draft = ref('');
    const dragIndex = ref<number>();
    const innerValue = ref<string[]>(props.modelValue ?? []);

    watch(
      () => props.modelValue,
      (value) => {
        innerValue.value = value ?? [];
      }
    );
    const tags = computed(() => innerValue.value);
    const isDisabled = () => props.disabled || !!(field?.disabled?.() ?? form?.disabled?.());
    const isReadonly = () => props.readonly;

    const commit = (next: string[]) => {
      innerValue.value = next;
      emit('update:modelValue', next);
      emit('change', next);
      if (props.validateEvent) nextTick(() => field?.validate('change'));
    };
    const addTag = (value: string) => {
      if (isDisabled() || isReadonly()) return;
      const text = value.trim();
      if (!text) return false;
      if (props.max !== undefined && tags.value.length >= props.max) return false;
      emit('add-tag', text);
      commit([...tags.value, text]);
      return true;
    };
    const removeTag = (index: number) => {
      if (isDisabled() || isReadonly()) return;
      const value = tags.value[index];
      emit('remove-tag', value);
      commit(tags.value.filter((_, itemIndex) => itemIndex !== index));
    };
    const clear = () => {
      if (isDisabled() || isReadonly()) return;
      draft.value = '';
      if (input.value) input.value.value = '';
      commit([]);
      emit('clear');
    };

    const addDelimited = (value: string) => {
      if (!props.delimiter) return false;
      const parts = value.split(props.delimiter);
      if (parts.length < 2) return false;
      const values = parts.map(part => part.trim()).filter(Boolean)
        .slice(0, props.max === undefined ? undefined : Math.max(0, props.max - tags.value.length));
      if (!values.length) return false;
      commit([...tags.value, ...values]);
      emit('add-tag', values.length === 1 ? values[0] : values);
      draft.value = '';
      if (input.value) input.value.value = '';
      return true;
    };
    const onInput = (event: Event) => {
      if (isDisabled() || isReadonly()) return;
      const value = (event.target as HTMLInputElement).value;
      if (isComposing.value) { draft.value = value; return; }
      if (event.type === 'input' && compositionValue !== undefined) {
        const repeated = compositionValue === value;
        compositionValue = undefined;
        if (repeated) return;
      }
      emit('input', value);
      if (addDelimited(value)) return;
      draft.value = value;
    };
    const onKeydown = (event: KeyboardEvent) => {
      if (isDisabled() || isReadonly() || isComposing.value || event.isComposing) return;
      if (event.key === 'Backspace' && !draft.value && tags.value.length) {
        event.preventDefault();
        removeTag(tags.value.length - 1);
        return;
      }
      const isTrigger =
        (props.trigger === 'Enter' && event.key === 'Enter') ||
        (props.trigger === 'Space' && (event.key === ' ' || event.code === 'Space'));
      if (isTrigger) {
        event.preventDefault();
        if (addTag(draft.value)) {
          draft.value = '';
          if (input.value) input.value.value = '';
        }
      }
    };
    const onBlur = (event: FocusEvent) => {
      if (props.saveOnBlur && !isDisabled() && !isReadonly() && addTag(draft.value)) {
        draft.value = '';
        if (input.value) input.value.value = '';
      }
      emit('blur', event);
      if (props.validateEvent) nextTick(() => field?.validate('blur'));
    };

    const onDragStart = (index: number) => (event: DragEvent) => {
      if (isDisabled() || isReadonly()) return;
      dragIndex.value = index;
      event.dataTransfer?.setData('text/plain', String(index));
    };
    const onDrop = (index: number) => (event: DragEvent) => {
      event.preventDefault();
      const from = dragIndex.value;
      dragIndex.value = undefined;
      if (isDisabled() || isReadonly() || from === undefined || from === index) return;
      const next = [...tags.value];
      const [moved] = next.splice(from, 1);
      next.splice(index, 0, moved);
      emit('drag-tag', moved);
      commit(next);
    };

    expose({
      focus: () => input.value?.focus(),
      blur: () => input.value?.blur()
    });

    return () => {
      const shown = props.collapseTags ? tags.value.slice(0, Math.max(0, props.maxCollapseTags)) : tags.value;
      const rest = tags.value.length - shown.length;
      return (
        <div
          {...attrs}
          class={[
            ns.b(),
            controlNs.m(props.size ?? field?.size?.() ?? form?.size?.() ?? config.value.size),
            { 'is-disabled': isDisabled(), 'is-readonly': isReadonly() }
          ]}
          id={props.id || field?.id || props.id}
          aria-invalid={(attrs['aria-invalid'] as 'true' | 'false' | undefined) ?? (field?.invalid() ? 'true' : undefined)}
          aria-describedby={fieldDescription(field, attrs['aria-describedby'])}>
          {slots.prefix?.()}
          {shown.map((value, index) => (
            <span
              key={`${value}-${index}`}
              class={[ns.e('tag'), `is-${props.tagType}`, `is-${props.tagEffect}`]}
              draggable={props.draggable && !isDisabled() && !isReadonly()}
              onDragstart={onDragStart(index)}
              onDragover={(event: DragEvent) => event.preventDefault()}
              onDrop={onDrop(index)}>
              {slots.tag?.({ value, index }) ?? value}
              {!isDisabled() && !isReadonly() && (
                <button
                  type='button'
                  class={ns.e('remove')}
                  aria-label={t('el.common.remove', { label: value })}
                  onClick={() => removeTag(index)}>
                  ×
                </button>
              )}
            </span>
          ))}
          {rest > 0 && (props.collapseTagsTooltip ? (
            <Tooltip effect={props.effect}>
              {{
                default: () => <span class={ns.e('more')}>+{rest}</span>,
                content: () => tags.value.slice(shown.length).map((value, offset) => {
                  const index = shown.length + offset;
                  return <span key={index} class={[ns.e('tag'), `is-${props.tagType}`, `is-${props.tagEffect}`]}>
                    {slots.tag?.({ value, index }) ?? value}
                    {!isDisabled() && !isReadonly() && (
                      <button type='button' class={ns.e('remove')} aria-label={t('el.common.remove', { label: value })}
                        onClick={() => removeTag(index)}>×</button>
                    )}
                  </span>;
                })
              }}
            </Tooltip>
          ) : <span class={ns.e('more')}>+{rest}</span>)}
          <input
            ref={input}
            class={ns.e('input')}
            value={draft.value}
            placeholder={props.placeholder}
            disabled={isDisabled()}
            readonly={isReadonly()}
            autofocus={props.autofocus}
            tabindex={props.tabindex}
            maxlength={props.maxlength}
            minlength={props.minlength}
            autocomplete={props.autocomplete}
            onInput={onInput}
            onPaste={(event: ClipboardEvent) => {
              if (isDisabled() || isReadonly() || isComposing.value) return;
              const text = event.clipboardData?.getData('text');
              if (!text) return;
              const target = event.target as HTMLInputElement;
              const value = target.value.slice(0, target.selectionStart ?? 0) + text + target.value.slice(target.selectionEnd ?? 0);
              if (addDelimited(value)) {
                emit('input', value);
                event.preventDefault();
              }
            }}
            onCompositionstart={() => { isComposing.value = true; compositionValue = undefined; }}
            onCompositionend={event => {
              isComposing.value = false;
              onInput(event);
              compositionValue = (event.target as HTMLInputElement).value;
              nextTick(() => { compositionValue = undefined; });
            }}
            onKeydown={onKeydown}
            onFocus={(event: FocusEvent) => emit('focus', event)}
            onBlur={onBlur}
          />
          {slots.suffix?.()}
          {props.clearable && tags.value.length > 0 && !isDisabled() && !isReadonly() && (
            <button type='button' class={ns.e('clear')} aria-label={t('el.common.clear', 'Clear')} onClick={clear}>
              {props.clearIcon ? <Icon icon={props.clearIcon} aria-hidden='true' /> : '×'}
            </button>
          )}
        </div>
      );
    };
  }
});
