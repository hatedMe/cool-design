import { useNamespace } from '../../hooks/use-namespace';
import { defineComponent, getCurrentInstance, inject, ref, type PropType } from 'vue';
import { fieldDescription, formKey, useFieldControl } from '../form/context';
import { useConfig } from '../config-provider/context';
import { checkboxGroupKey, checkboxValueEqual, type CheckboxValue } from './group';

export default defineComponent({
  name: 'i-checkbox-button',
  inheritAttrs: false,
  props: {
    modelValue: { type: [String, Number, Boolean] as PropType<string | number | boolean>, default: undefined },
    value: { type: [String, Number, Boolean, Object] as PropType<CheckboxValue>, default: undefined },
    label: { type: [String, Number, Boolean] as PropType<string | number | boolean>, default: undefined },
    trueLabel: { type: [String, Number, Boolean] as PropType<string | number | boolean>, default: undefined },
    falseLabel: { type: [String, Number, Boolean] as PropType<string | number | boolean>, default: undefined },
    trueValue: { type: [String, Number, Boolean] as PropType<string | number | boolean>, default: undefined },
    falseValue: { type: [String, Number, Boolean] as PropType<string | number | boolean>, default: undefined },
    checked: Boolean,
    disabled: Boolean,
    size: { type: String as PropType<'small' | 'default' | 'large'>, default: undefined }
  },
  emits: ['update:modelValue', 'change'],
  setup(props, { attrs, emit, slots }) {
    const ns = useNamespace('checkbox-button');
    const field = useFieldControl((fallback) => group ? undefined : (attrs.id as string) || fallback);
    const form = inject(formKey, undefined);
    const config = useConfig();
    const group = inject(checkboxGroupKey, undefined);
    const instance = getCurrentInstance()!;
    const localValue = ref<string | number | boolean>(false);
    if (props.checked) {
      if (group) {
        const value = (props.value ?? props.label) as CheckboxValue;
        if (!group.modelValue.some((item) => checkboxValueEqual(item, value))) group.modelValue.push(value);
      } else {
        localValue.value = props.trueValue ?? props.trueLabel ?? true;
        emit('update:modelValue', localValue.value);
      }
    }
    return () => {
      const optionValue = props.value ?? props.label;
      const trueValue = props.trueValue ?? props.trueLabel ?? true;
      const falseValue = props.falseValue ?? props.falseLabel ?? false;
      const rawProps = instance.vnode.props ?? {};
      const model = 'modelValue' in rawProps || 'model-value' in rawProps ? props.modelValue : localValue.value;
      const isModelChecked = model === trueValue ||
        (props.trueLabel !== undefined && model !== falseValue && model === props.trueLabel);
      const groupChecked = group?.modelValue.some((item) => checkboxValueEqual(item, optionValue as CheckboxValue));
      const checked = group
        ? groupChecked
        : isModelChecked;
      const disabled =
        props.disabled ||
        (field?.disabled?.() ?? form?.disabled?.()) ||
        group?.disabled ||
        (group && (groupChecked
          ? group.min !== undefined && group.modelValue.length <= group.min
          : group.max !== undefined && group.modelValue.length >= group.max));
      const size = props.size ?? group?.size ?? field?.size?.() ?? form?.size?.() ?? config.value.size;
      return (
        <button
          type='button'
          id={(attrs.id as string) || field?.id}
          class={[
            ns.b(),
            checked && 'is-checked',
            disabled && 'is-disabled',
            size !== 'default' && size ? `is-${size}` : undefined
          ]}
          disabled={disabled}
          style={checked && !disabled && group ? { backgroundColor: group.fill, borderColor: group.fill, color: group.textColor } : undefined}
          onClick={() => {
            if (disabled) return;
            if (group) {
              group.update(optionValue as CheckboxValue, !checked);
              return;
            }
            const value = checked ? falseValue : trueValue;
            localValue.value = value;
            emit('update:modelValue', value);
            emit('change', value);
          }}
          {...attrs}
          aria-describedby={fieldDescription(field, attrs['aria-describedby'])}
        >
          {slots.default?.() ?? (props.label === undefined ? undefined : String(props.label))}
        </button>
      );
    };
  }
});
