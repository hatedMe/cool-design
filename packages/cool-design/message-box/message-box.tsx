import { useNamespace } from '../../hooks/use-namespace';
import { defineComponent, onBeforeUnmount, reactive, ref, watch, type PropType } from 'vue';
import Dialog from '../dialog';
import Button from '../button';
import type { ButtonType } from '../button/types';
import { useConfig, useLocale } from '../config-provider/context';
import type {
  MessageBoxAction,
  MessageBoxBeforeClose,
  MessageBoxOptions,
  MessageBoxType
} from './types';
const defaultTransition = { css: false };

export default defineComponent({
  name: 'i-message-box',
  props: {
    modelValue: Boolean,
    title: { type: String, default: '' },
    message: { type: String, default: '' },
    type: { type: String as PropType<MessageBoxType>, default: 'warning' },
    dangerouslyUseHTMLString: Boolean,
    center: Boolean,
    showConfirmButton: { type: Boolean, default: true },
    showCancelButton: { type: Boolean, default: true },
    confirmButtonText: String,
    cancelButtonText: String,
    confirmButtonType: { type: String as PropType<ButtonType>, default: 'primary' },
    cancelButtonType: { type: String as PropType<ButtonType>, default: 'default' },
    beforeClose: Function as PropType<MessageBoxBeforeClose>,
    beforeConfirm: Function as PropType<MessageBoxOptions['beforeConfirm']>,
    showInput: Boolean,
    inputValue: { type: String, default: '' },
    inputPlaceholder: { type: String, default: '' },
    inputType: { type: String as PropType<'text' | 'textarea' | 'password'>, default: 'text' },
    inputPattern: RegExp as PropType<RegExp>,
    inputValidator: Function as PropType<(value: string) => boolean | string>,
    inputErrorMessage: String,
    closeOnClickModal: { type: Boolean, default: true },
    closeOnPressEscape: { type: Boolean, default: true },
    distinguishCancelAndClose: Boolean,
    roundButton: Boolean,
    lockScroll: { type: Boolean, default: true },
    container: [String, Object] as PropType<string | HTMLElement>,
    customClass: String
  },
  emits: ['update:modelValue', 'update:inputValue', 'confirm', 'cancel', 'close'],
  setup(props, { slots, emit }) {
    const { t } = useLocale();
    const ns = useNamespace('message-box');
    const config = useConfig();
    const pending = ref(false),
      error = ref('');
    const input = ref(props.inputValue);
    const instance = reactive({
      get inputValue() { return input.value; },
      set inputValue(value: string) { input.value = value; },
      confirmButtonText: undefined as string | undefined,
      cancelButtonText: undefined as string | undefined,
      confirmButtonLoading: false,
      cancelButtonLoading: false
    });
    let version = 0,
      finished = false,
      alive = true;
    watch(
      () => props.modelValue,
      (open) => {
        version++;
        pending.value = false;
        instance.confirmButtonText = undefined;
        instance.cancelButtonText = undefined;
        instance.confirmButtonLoading = false;
        instance.cancelButtonLoading = false;
        error.value = '';
        finished = false;
        if (open) input.value = props.inputValue;
      }
    );
    watch(
      () => props.inputValue,
      (val) => {
        input.value = val;
      }
    );
    onBeforeUnmount(() => {
      alive = false;
      version++;
    });
    const validate = (): string => {
      if (!props.showInput) return '';
      const val = input.value;
      if (props.inputPattern && !props.inputPattern.test(val)) return props.inputErrorMessage ?? t('el.messagebox.error');
      if (props.inputValidator) {
        const result = props.inputValidator(val);
        if (result === false) return props.inputErrorMessage ?? t('el.messagebox.error');
        if (typeof result === 'string') return result;
      }
      return '';
    };
    const finish = (action: MessageBoxAction) => {
      if (finished) return;
      finished = true;
      if (action === 'confirm') {
        if (props.showInput) emit('confirm', input.value);
        else emit('confirm');
      } else if (action === 'cancel') emit('cancel');
      else emit('close');
      emit('update:modelValue', false);
    };
    const handleAction = async (action: MessageBoxAction) => {
      if (pending.value || finished || !props.modelValue) return;
      if (action === 'confirm' && props.showInput) {
        const msg = validate();
        if (msg) {
          error.value = msg;
          return;
        }
        error.value = '';
      }
      if (props.beforeClose) {
        pending.value = true;
        error.value = '';
        const current = ++version;
        try {
          await new Promise<void>((resolve) => {
            props.beforeClose!(action, instance, () => resolve());
          });
          if (!alive || current !== version || !props.modelValue) return;
          finish(action);
        } finally {
          if (alive && current === version) pending.value = false;
        }
        return;
      }
      if (action === 'confirm' && props.beforeConfirm) {
        pending.value = true;
        error.value = '';
        const current = ++version;
        try {
          const accepted = await (props.beforeConfirm as (v?: string) => unknown)(
            props.showInput ? input.value : undefined
          );
          if (!alive || current !== version || !props.modelValue || accepted === false) return;
          finish('confirm');
        } catch (reason) {
          if (alive && current === version)
            error.value = reason instanceof Error ? reason.message : t('el.common.operationFailed');
        } finally {
          if (alive && current === version) pending.value = false;
        }
        return;
      }
      finish(action);
    };
    const cancel = () => handleAction('cancel');
    const close = () => handleAction('close');
    const confirm = () => handleAction('confirm');
    const onInput = (e: Event) => {
      const val = (e.target as HTMLInputElement | HTMLTextAreaElement).value;
      input.value = val;
      emit('update:inputValue', val);
      if (error.value) error.value = '';
    };
    return () => (
      <Dialog
        modelValue={props.modelValue}
        title={props.title}
        closable={!pending.value}
        closeOnClickModal={props.closeOnClickModal && !pending.value}
        closeOnPressEscape={props.closeOnPressEscape && !pending.value}
        lockScroll={props.lockScroll}
        transition={config.value.dialog?.transition ?? defaultTransition}
        destroyOnClose
        beforeClose={close}>
        {{
          default: () => (
            <div class={[ns.b(), ns.m(props.type), { 'is-center': props.center }, props.customClass]}>
              <div class={ns.e('message')}>
                {slots.default?.() ??
                  (props.dangerouslyUseHTMLString ? (
                    <span innerHTML={props.message} />
                  ) : (
                    props.message
                  ))}
              </div>
              {props.showInput &&
                (props.inputType === 'textarea' ? (
                  <textarea
                    class={ns.e('input')}
                    placeholder={props.inputPlaceholder}
                    disabled={pending.value}
                    value={input.value}
                    onInput={onInput}
                  />
                ) : (
                  <input
                    class={ns.e('input')}
                    type={props.inputType}
                    placeholder={props.inputPlaceholder}
                    disabled={pending.value}
                    value={input.value}
                    onInput={onInput}
                  />
                ))}
              {error.value && (
                <p class={ns.e('error')} role='alert'>
                  {error.value}
                </p>
              )}
            </div>
          ),
          ...(props.showConfirmButton || props.showCancelButton
            ? {
                footer: () =>
                  props.center ? (
                    <div style='display:flex;justify-content:center;gap:10px;width:100%'>
                      {props.showCancelButton && (
                        <Button
                          type={props.cancelButtonType}
                          round={props.roundButton}
                          disabled={pending.value}
                          loading={instance.cancelButtonLoading}
                          data-message-box-cancel
                          onClick={cancel}>
                          {instance.cancelButtonText ?? props.cancelButtonText ?? t('el.messagebox.cancel')}
                        </Button>
                      )}
                      {props.showConfirmButton && (
                        <Button
                          type={props.confirmButtonType}
                          round={props.roundButton}
                          loading={pending.value || instance.confirmButtonLoading}
                          data-message-box-confirm
                          onClick={confirm}>
                          {instance.confirmButtonText ?? props.confirmButtonText ?? t('el.messagebox.confirm')}
                        </Button>
                      )}
                    </div>
                  ) : (
                    <>
                      {props.showCancelButton && (
                        <Button
                          type={props.cancelButtonType}
                          round={props.roundButton}
                          disabled={pending.value}
                          loading={instance.cancelButtonLoading}
                          data-message-box-cancel
                          onClick={cancel}>
                          {instance.cancelButtonText ?? props.cancelButtonText ?? t('el.messagebox.cancel')}
                        </Button>
                      )}
                      {props.showConfirmButton && (
                        <Button
                          type={props.confirmButtonType}
                          round={props.roundButton}
                          loading={pending.value || instance.confirmButtonLoading}
                          data-message-box-confirm
                          onClick={confirm}>
                          {instance.confirmButtonText ?? props.confirmButtonText ?? t('el.messagebox.confirm')}
                        </Button>
                      )}
                    </>
                  )
              }
            : {})
        }}
      </Dialog>
    );
  }
});
