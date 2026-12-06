import { flushPromises, mount } from '@vue/test-utils';
import { h } from 'vue';
import { expect, test } from 'vitest';
import { Carousel, CarouselItem } from '..';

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
