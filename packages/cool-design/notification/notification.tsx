import { useLocale } from '../config-provider/context';
import { defineComponent, onBeforeUnmount, onMounted, type PropType, type Component } from 'vue';
import Icon from '../icon';
import { useNamespace } from '../../hooks/use-namespace';
import { useSize } from '../../hooks/use-size';
import type { NotificationType } from './types';

export default defineComponent({
  name: 'i-notification',
  props: {
    title: String,
    icon: [String, Object, Function] as PropType<string | Component>,
    message: String,
    size: { type: String as PropType<'large' | 'normal' | 'small'>, default: undefined },
    type: { type: String as PropType<NotificationType>, default: 'warning' },
    duration: { type: Number, default: 4500 },
    showClose: { type: Boolean, default: true },
    dangerouslyUseHTMLString: Boolean,
    customClass: { type: String, default: '' }
  },
  emits: ['click', 'close'],
  setup(props, { emit, slots }) {
    const { t } = useLocale();
    const ns = useNamespace('notification');
    const size = useSize();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let startAt = 0;
    let remaining = props.duration;
    const clear = () => {
      if (timer) clearTimeout(timer);
      timer = undefined;
    };
    const start = (ms: number) => {
      clear();
      if (ms <= 0) return;
      remaining = ms;
      startAt = Date.now();
      timer = setTimeout(() => emit('close'), ms);
    };
    const pause = () => {
      if (!timer) return;
      clear();
      remaining = Math.max(0, remaining - (Date.now() - startAt));
    };
    const resume = () => {
      if (props.duration <= 0 || timer) return;
      start(remaining);
    };
    const onKeydown = (event: KeyboardEvent) => { if (event.key === 'Escape') emit('close'); };
    onMounted(() => {
      start(props.duration);
      document.addEventListener('keydown', onKeydown);
    });
    onBeforeUnmount(() => {
      clear();
      document.removeEventListener('keydown', onKeydown);
    });
    const normalizedType = () => (props.type === 'error' ? 'danger' : props.type);
    return () => (
      <section
        class={[ns.b(), ns.m(normalizedType()), ns.m(props.size ?? (size.value === 'default' ? 'normal' : size.value)), props.customClass]}
        role='status'
        onClick={(event: MouseEvent) => emit('click', event)}
        onMouseenter={pause}
        onMouseleave={resume}>
        {props.icon && <Icon class={ns.e('icon')} icon={props.icon} aria-hidden='true' />}
        <div class={ns.e('content')}>
          {props.title && <h3 class={ns.e('title')}>{props.title}</h3>}
          <div class={ns.e('message')}>
            {slots.default?.() ??
              (props.dangerouslyUseHTMLString ? (
                <span innerHTML={props.message ?? ''} />
              ) : (
                props.message
              ))}
          </div>
        </div>
        {props.showClose && (
          <button
            type='button'
            aria-label={t('el.common.closeNotification')}
            onClick={(event: MouseEvent) => {
              event.stopPropagation();
              emit('close');
            }}>
            ×
          </button>
        )}
      </section>
    );
  }
});
