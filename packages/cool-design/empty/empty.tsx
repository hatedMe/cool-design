import { useLocale } from '../config-provider/context';
import { useNamespace } from '../../hooks/use-namespace';
import { computed, defineComponent, type PropType } from 'vue';
import { createNamespace } from '../../../src/utils/create';

const [name] = createNamespace('empty');

export default defineComponent({
  name,
  props: {
    description: String,
    image: String,
    imageSize: { type: [String, Number] as PropType<string | number>, default: undefined }
  },
  setup(props, { slots }) {
    const { t } = useLocale();
    const ns = useNamespace('empty');
    const imageStyle = computed(() => {
      const size = typeof props.imageSize === 'number' ? `${props.imageSize}px` : props.imageSize;
      return size ? { width: size, height: size } : undefined;
    });
    return () => (
      <div class={ns.b()}>
        <div class={ns.e('image')} aria-hidden='true'>
          {slots.image?.() ??
            (props.image ? (
              <img src={props.image} alt={(props.description ?? t('el.empty.description'))} style={imageStyle.value} />
            ) : (
              <svg
                viewBox='0 0 64 48'
                fill='none'
                role='img'
                aria-label={(props.description ?? t('el.empty.description'))}
                style={imageStyle.value}>
                <path d='M8 18 20 6h24l12 12v24H8Z' stroke='currentColor' stroke-width='2' />
                <path d='M8 22h15l4 7h10l4-7h15M20 6l3 16m21-16-3 16' stroke='currentColor' stroke-width='2' />
              </svg>
            ))}
        </div>
        <div class={ns.e('description')}>{slots.description?.() ?? (props.description ?? t('el.empty.description'))}</div>
        {slots.default && <div class={ns.e('action')}>{slots.default()}</div>}
      </div>
    );
  }
});
