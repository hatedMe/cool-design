import { mount } from '@vue/test-utils';
import { describe, expect, test, vi } from 'vitest';
import { defineComponent, h, ref, watch } from 'vue';

import Watermark from '..';

const layerSvg = (wrapper: ReturnType<typeof mount>) => {
  const element = wrapper.find('.i-watermark__layer').element as HTMLElement;
  const raw = element.style.backgroundImage;
  expect(raw).toContain('charset=utf-8,');
  return decodeURIComponent(raw.replace(/^url\(["']?/, '').replace(/["']?\)$/, ''));
};

describe('test `Watermark` component', () => {
  test('图片优先于文字，加载失败和移除地址后回退文字', async () => {
    const images: HTMLImageElement[] = [];
    vi.spyOn(window, 'Image').mockImplementation(() => {
      const image = document.createElement('img');
      images.push(image);
      return image;
    });
    const drawImage = vi.fn();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,aW1hZ2U=');
    const wrapper = mount(Watermark, { props: { image: '/logo.png', content: '回退文字' } });
    expect(images).toHaveLength(1);
    images[0].dispatchEvent(new Event('load'));
    await wrapper.vm.$nextTick();
    expect(drawImage).toHaveBeenCalledWith(images[0], 0, 0, 120, 64);
    expect(layerSvg(wrapper)).toContain('data:image/png;base64,aW1hZ2U=');
    expect(layerSvg(wrapper)).not.toContain('<text');
    await wrapper.setProps({ image: '/missing.png' });
    images[1].dispatchEvent(new Event('error'));
    await wrapper.vm.$nextTick();
    expect(layerSvg(wrapper)).toContain('>回退文字<');
    await wrapper.setProps({ image: '' });
    expect(layerSvg(wrapper)).toContain('>回退文字<');
    wrapper.unmount();
  });
  test('图片切换忽略旧请求，并使用自定义图片尺寸', async () => {
    const images: HTMLImageElement[] = [];
    vi.spyOn(window, 'Image').mockImplementation(() => {
      const image = document.createElement('img');
      images.push(image);
      return image;
    });
    const drawImage = vi.fn();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,bmV3');
    const wrapper = mount(Watermark, { props: { image: '/old.png', width: 80, height: 40 } });
    expect(images).toHaveLength(1);
    const oldLoad = images[0].onload;
    await wrapper.setProps({ image: '/new.png' });
    oldLoad?.call(images[0], new Event('load'));
    expect(drawImage).not.toHaveBeenCalled();
    images[1].dispatchEvent(new Event('load'));
    await wrapper.vm.$nextTick();
    expect(drawImage).toHaveBeenCalledWith(images[1], 0, 0, 80, 40);
    expect(layerSvg(wrapper)).toContain("width='80' height='40'");
    wrapper.unmount();
    expect(images[1].onload).toBeNull();
    expect(images[1].onerror).toBeNull();
  });
  test('默认字体渲染 font-size 16 与默认颜色', () => {
    const wrapper = mount(Watermark, { props: { content: '水印' } });
    const svg = layerSvg(wrapper);
    expect(svg).toContain(`font-size='16'`);
    expect(svg).toContain(`font-family='sans-serif'`);
    expect(svg).toContain(`fill='rgba(0,0,0,.15)'`);
    expect(svg).toContain('>水印<');
  });
  test('font 属性覆盖字号、字体、字重、样式与颜色', () => {
    const wrapper = mount(Watermark, {
      props: {
        content: ['多行', '水印'],
        font: { fontSize: 24, fontFamily: 'serif', fontWeight: 600, fontStyle: 'italic', color: '#f00' }
      }
    });
    const svg = layerSvg(wrapper);
    expect(svg).toContain(`font-size='24'`);
    expect(svg).toContain(`font-family='serif'`);
    expect(svg).toContain(`font-weight='600'`);
    expect(svg).toContain(`font-style='italic'`);
    expect(svg).toContain(`fill='#f00'`);
    // 数组内容逐行绘制，不再拼接为单行。
    expect(svg).toContain('>多行<');
    expect(svg).toContain('>水印<');
    expect(svg).not.toContain('多行 水印');
    expect(svg.match(/<text/g)?.length).toBe(2);
  });
  test('width、height 为内容尺寸，gap 独立控制平铺间距', () => {
    const wrapper = mount(Watermark, {
      props: { content: '水印', width: 300, height: 200, offset: [40, 30] }
    });
    const svg = layerSvg(wrapper);
    expect(svg).toContain(`width='400'`);
    expect(svg).toContain(`height='300'`);
    const layer = wrapper.find('.i-watermark__layer').element as HTMLElement;
    expect(layer.style.backgroundPosition).toBe('-10px -20px');
  });
  test('默认 offset 随 gap 的一半变化，显式正偏移缩小图层避免回卷', async () => {
    const wrapper = mount(Watermark, { props: { content: '水印', gap: [80, 60], width: 120, height: 64 } });
    const layer = wrapper.get<HTMLElement>('.i-watermark__layer').element;
    expect(layer.style.backgroundPosition).toBe('0px 0px');
    expect(layerSvg(wrapper)).toContain("width='200' height='124'");
    expect(layerSvg(wrapper)).toContain("x='40' y='46'");
    expect(layerSvg(wrapper)).toContain('rotate(-22 100 62)');
    await wrapper.setProps({ offset: [100, 80] });
    expect(layer.style.left).toBe('60px');
    expect(layer.style.top).toBe('50px');
    expect(layer.style.width).toBe('calc(100% - 60px)');
    expect(layer.style.height).toBe('calc(100% - 50px)');
    await wrapper.setProps({ gap: [200, 160] });
    expect(layer.style.left).toBe('0px');
    expect(layer.style.top).toBe('0px');
    expect(layer.style.width).toBe('100%');
    wrapper.unmount();
  });
  test('首次删除水印层背景属性时恢复原图层的背景', async () => {
    const wrapper = mount(Watermark, { props: { content: '水印' }, attachTo: document.body });
    const layer = wrapper.get<HTMLElement>('.i-watermark__layer').element;
    try {
      const before = layer.style.backgroundImage;
      expect(before).toContain('data:image/svg+xml');
      layer.style.removeProperty('background-image');
      expect(layer.style.backgroundImage).toBe('');
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(layer.style.backgroundImage).toBe(before);
    } finally {
      wrapper.unmount();
    }
  });
  test('首次更新内容时恢复同批次被改回的旧背景', async () => {
    const content = ref('INITIAL');
    let layer: HTMLElement;
    let initialBackground: string;
    let patchedBackground = '';
    const Harness = defineComponent({
      setup() {
        watch(content, () => {
          patchedBackground = layer.style.backgroundImage;
          layer.style.backgroundImage = initialBackground;
        }, { flush: 'post' });
        return () => h(Watermark, { content: content.value });
      }
    });
    const wrapper = mount(Harness, { attachTo: document.body });
    try {
      layer = wrapper.get<HTMLElement>('.i-watermark__layer').element;
      initialBackground = layer.style.backgroundImage;
      expect(initialBackground).toContain('INITIAL');
      content.value = 'UPDATED';
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(patchedBackground).toContain('UPDATED');
      expect(layer.style.backgroundImage).toBe(patchedBackground);
    } finally {
      wrapper.unmount();
    }
  });
  test('背景曾恢复后，连续更新内容仍恢复同批次被改回的旧背景', async () => {
    const content = ref('INITIAL');
    let layer: HTMLElement;
    let previousBackground: string;
    let patchedBackground = '';
    const Harness = defineComponent({
      setup() {
        watch(
          content,
          () => {
            patchedBackground = layer.style.backgroundImage;
            layer.style.backgroundImage = previousBackground;
          },
          { flush: 'post' }
        );
        return () => h(Watermark, { content: content.value });
      }
    });
    const wrapper = mount(Harness, { attachTo: document.body });
    try {
      layer = wrapper.get<HTMLElement>('.i-watermark__layer').element;
      const initialBackground = layer.style.backgroundImage;
      layer.style.backgroundImage = 'none';
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(layer.style.backgroundImage).toBe(initialBackground);

      for (const nextContent of ['UPDATED', 'FINAL']) {
        previousBackground = layer.style.backgroundImage;
        content.value = nextContent;
        await new Promise((resolve) => setTimeout(resolve, 0));
        expect(decodeURIComponent(patchedBackground)).toContain(`>${nextContent}<`);
        expect(layer.style.backgroundImage).toBe(patchedBackground);
        expect(wrapper.get('.i-watermark__layer').element).toBe(layer);
      }
    } finally {
      wrapper.unmount();
    }
  });
  test('水印层被篡改或移除时自动恢复', async () => {
    const wrapper = mount(Watermark, { props: { content: '水印' }, attachTo: document.body });
    const layer = wrapper.find('.i-watermark__layer').element as HTMLElement;
    const before = layer.style.backgroundImage;
    layer.style.backgroundImage = 'none';
    layer.classList.remove('i-watermark__layer');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(layer.style.backgroundImage).toBe(before);
    expect(layer.classList.contains('i-watermark__layer')).toBe(true);

    layer.remove();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(layer.parentElement).not.toBeNull();
    expect(layer.isConnected).toBe(true);
    wrapper.unmount();
  });
  test('水印内容与字体值中的特殊字符被转义', () => {
    const wrapper = mount(Watermark, {
      props: { content: '<b>&</b>', font: { fontFamily: `it's` } }
    });
    const svg = layerSvg(wrapper);
    expect(svg).toContain('&lt;b&gt;&amp;&lt;/b&gt;');
    expect(svg).not.toContain('<b>');
  });
});
