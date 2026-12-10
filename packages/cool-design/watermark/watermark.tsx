import { computed, defineComponent, onBeforeUnmount, onMounted, ref, watch, type PropType } from 'vue';
import { useNamespace } from '../../hooks/use-namespace';
export interface WatermarkFont {
  color?: string;
  fontSize?: string | number;
  fontFamily?: string;
  fontWeight?: string | number;
  fontStyle?: string;
}
const escapeXml = (value: unknown) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/'/g, '&apos;')
    .replace(/"/g, '&quot;');
/** data URI 编码：encodeURIComponent 之外补码括号等保留字符，避免 CSS url() 解析失败 */
const encodeSvg = (svg: string) =>
  encodeURIComponent(svg).replace(/[()'*!]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
export default defineComponent({
  name: 'i-watermark',
  props: {
    content: { type: [String, Array] as PropType<string | string[]>, default: '' },
    image: String,
    font: Object as PropType<WatermarkFont>,
    color: { type: String, default: 'rgba(0,0,0,.15)' },
    rotate: { type: Number, default: -22 },
    gap: { type: Array as unknown as PropType<[number, number]>, default: () => [100, 100] },
    offset: Array as unknown as PropType<[number, number]>,
    width: { type: Number, default: undefined },
    height: { type: Number, default: undefined },
    zIndex: { type: Number, default: 9 }
  },
  setup(props, { slots }) {
    const ns = useNamespace('watermark');
    const rootRef = ref<HTMLElement>();
    const layerRef = ref<HTMLElement>();
    const imageData = ref('');
    watch(() => [props.image, props.width, props.height] as const, ([source, width = 120, height = 64], _, onCleanup) => {
      imageData.value = '';
      if (!source || typeof Image === 'undefined') return;
      const image = new Image();
      let active = true;
      onCleanup(() => {
        active = false;
        image.onload = image.onerror = null;
      });
      image.onload = () => {
        if (!active) return;
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d');
        if (!context) return;
        try {
          context.drawImage(image, 0, 0, width, height);
          imageData.value = canvas.toDataURL();
        } catch {
          imageData.value = '';
        }
      };
      image.onerror = () => { if (active) imageData.value = ''; };
      image.crossOrigin = 'anonymous';
      image.referrerPolicy = 'no-referrer';
      image.src = source;
    }, { immediate: true });
    // 数组内容逐行绘制，不再拼接成单行。
    const lines = computed(() => (Array.isArray(props.content) ? props.content : [props.content]));
    const tileSize = computed(() => {
      if (imageData.value) return {
        width: (props.width ?? 120) + props.gap[0],
        height: (props.height ?? 64) + props.gap[1],
        lineStep: 0
      };
      const fontSize = Number(props.font?.fontSize ?? 16);
      const lineStep = Math.max(18, Math.round(fontSize * 1.6));
      const autoHeight =
        props.gap[1] + Math.max(80, fontSize * 3) + (Math.max(1, lines.value.length) - 1) * lineStep;
      return {
        width: (props.width ?? 160) + props.gap[0],
        height: props.height === undefined ? autoHeight : props.height + props.gap[1],
        lineStep
      };
    });
    const backgroundImage = computed(() => `url("data:image/svg+xml;charset=utf-8,${encodeSvg(svg.value)}")`);
    const layerStyle = computed(() => {
      const left = (props.offset?.[0] ?? props.gap[0] / 2) - props.gap[0] / 2;
      const top = (props.offset?.[1] ?? props.gap[1] / 2) - props.gap[1] / 2;
      return {
        zIndex: props.zIndex,
        backgroundImage: backgroundImage.value,
        backgroundPosition: `${Math.min(0, left)}px ${Math.min(0, top)}px`,
        left: `${Math.max(0, left)}px`,
        top: `${Math.max(0, top)}px`,
        width: left > 0 ? `calc(100% - ${left}px)` : '100%',
        height: top > 0 ? `calc(100% - ${top}px)` : '100%'
      };
    });
    const svg = computed(() => {
      if (imageData.value) {
        const width = props.width ?? 120;
        const height = props.height ?? 64;
        return `<svg xmlns='http://www.w3.org/2000/svg' width='${tileSize.value.width}' height='${tileSize.value.height}'>` +
          `<image href='${escapeXml(imageData.value)}' x='${props.gap[0] / 2}' y='${props.gap[1] / 2}' width='${width}' height='${height}' ` +
          `transform='rotate(${props.rotate} ${tileSize.value.width / 2} ${tileSize.value.height / 2})'/></svg>`;
      }
      const font = props.font ?? {};
      const fontSize = Number(font.fontSize ?? 16);
      const size = tileSize.value;
      const common =
        `fill='${escapeXml(font.color ?? props.color)}' ` +
        `transform='rotate(${props.rotate} ${size.width / 2} ${size.height / 2})' font-size='${fontSize}' ` +
        `font-family='${escapeXml(font.fontFamily ?? 'sans-serif')}' ` +
        `font-weight='${escapeXml(font.fontWeight ?? 'normal')}' ` +
        `font-style='${escapeXml(font.fontStyle ?? 'normal')}'`;
      const texts = lines.value
        .map((line, index) => {
          const baseline = props.gap[1] / 2 + fontSize + index * size.lineStep;
          return `<text x='${props.gap[0] / 2}' y='${baseline}' ${common}>${escapeXml(line)}</text>`;
        })
        .join('');
      return (
        `<svg xmlns='http://www.w3.org/2000/svg' width='${size.width}' height='${size.height}'>` +
        `${texts}</svg>`
      );
    });
    // 防篡改：水印层样式或类名被外部改动、节点被移除时，恢复到期望状态。
    // 部分环境的 CSSOM 会重排 url() 引号等序列化细节，直接与期望值比较会形成回写循环，
    // 记录当前期望值及写回后的序列化值，两者都匹配时才跳过写回。
    let lastBackgroundImage: { expected: string; serialized: string } | undefined;
    const restore = () => {
      const layer = layerRef.value;
      const root = rootRef.value;
      if (!layer || !root) return;
      if (layer.parentElement !== root) root.appendChild(layer);
      const layerClass = ns.e('layer');
      if (!layer.classList.contains(layerClass)) layer.classList.add(layerClass);
      const expectedBackgroundImage = layerStyle.value.backgroundImage;
      if (
        lastBackgroundImage?.expected !== expectedBackgroundImage ||
        layer.style.backgroundImage !== lastBackgroundImage.serialized
      ) {
        layer.style.backgroundImage = expectedBackgroundImage;
        lastBackgroundImage = { expected: expectedBackgroundImage, serialized: layer.style.backgroundImage };
      }
      if (layer.style.backgroundPosition !== layerStyle.value.backgroundPosition)
        layer.style.backgroundPosition = layerStyle.value.backgroundPosition;
      for (const key of ['left', 'top', 'width', 'height'] as const) {
        if (layer.style[key] !== layerStyle.value[key]) layer.style[key] = layerStyle.value[key];
      }
      if (layer.style.zIndex !== String(props.zIndex)) layer.style.zIndex = String(props.zIndex);
    };
    let observer: MutationObserver | undefined;
    onMounted(() => {
      if (typeof MutationObserver === 'undefined') return;
      observer = new MutationObserver(restore);
      if (layerRef.value) observer.observe(layerRef.value, { attributes: true, attributeFilter: ['class', 'style'] });
      if (rootRef.value) observer.observe(rootRef.value, { childList: true });
    });
    onBeforeUnmount(() => observer?.disconnect());
    return () => (
      <div class={ns.b()} ref={rootRef}>
        <div class={ns.e('content')}>{slots.default?.()}</div>
        <div class={ns.e('layer')} ref={layerRef} style={layerStyle.value} />
      </div>
    );
  }
});
