import { flushPromises, mount } from '@vue/test-utils';
import { h } from 'vue';
import { expect, test, vi } from 'vitest';
import { nextTick } from 'vue';
import { Carousel, CarouselItem } from '..';

test('重复点击当前指示器及 hover 后点击同目标不重复 change', async () => {
  const wrapper = mount(Carousel, {
    props: { autoplay: false },
    slots: { default: () => [h(CarouselItem, () => 'First'), h(CarouselItem, () => 'Second')] }
  });
  try {
    await flushPromises();
    const indicators = wrapper.findAll('.i-carousel__indicator');
    await indicators[0].trigger('click');
    await indicators[0].trigger('click');
    expect(wrapper.emitted('change')).toBeUndefined();
    await indicators[1].trigger('mouseenter');
    expect(wrapper.get('.i-carousel__item.is-active').text()).toBe('Second');
    expect(wrapper.emitted('change')).toEqual([[1, 0]]);
    await indicators[1].trigger('click');
    await indicators[1].trigger('click');
    expect(wrapper.emitted('change')).toEqual([[1, 0]]);
  } finally {
    wrapper.unmount();
  }
});

test('同目标指示器点击不重启 autoplay 剩余计时', async () => {
  vi.useFakeTimers();
  const wrapper = mount(Carousel, {
    props: { autoplay: true, interval: 100, pauseOnHover: false },
    slots: { default: () => [h(CarouselItem, () => 'First'), h(CarouselItem, () => 'Second')] }
  });
  try {
    await nextTick();
    await nextTick();
    vi.advanceTimersByTime(60);
    await wrapper.findAll('.i-carousel__indicator')[0].trigger('click');
    expect(wrapper.emitted('change')).toBeUndefined();
    vi.advanceTimersByTime(39);
    await nextTick();
    expect(wrapper.get('.i-carousel__item.is-active').text()).toBe('First');
    vi.advanceTimersByTime(1);
    await nextTick();
    expect(wrapper.get('.i-carousel__item.is-active').text()).toBe('Second');
    expect(wrapper.emitted('change')).toEqual([[1, 0]]);
  } finally {
    wrapper.unmount();
    vi.useRealTimers();
  }
});

test('默认 hover 触发模式仍支持点击指示器切换', async () => {
  const wrapper = mount(Carousel, {
    props: { autoplay: false },
    slots: { default: () => [h(CarouselItem, () => 'First'), h(CarouselItem, () => 'Second')] }
  });
  try {
    await flushPromises();
    await wrapper.findAll('.i-carousel__indicator')[1].trigger('click');
    expect(wrapper.get('.i-carousel__item.is-active').text()).toBe('Second');
    expect(wrapper.emitted('change')?.at(-1)).toEqual([1, 0]);
  } finally { wrapper.unmount(); }
});
