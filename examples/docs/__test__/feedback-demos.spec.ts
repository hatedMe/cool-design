import { afterEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { nextTick, type Component } from 'vue';
import DialogDemo from '../../../packages/cool-design/dialog/demo/advanced.vue';
import MessageBoxDemo from '../../../packages/cool-design/message-box/demo/service.vue';
import MessageDemo from '../../../packages/cool-design/message/demo/advanced.vue';
import NotificationDemo from '../../../packages/cool-design/notification/demo/advanced.vue';
import LoadingDemo from '../../../packages/cool-design/loading/demo/directive.vue';
import InfiniteDemo from '../../../packages/cool-design/loading/demo/infinite.vue';
import DraggerDemo from '../../../packages/cool-design/upload/demo/dragger.vue';
import LimitDemo from '../../../packages/cool-design/upload/demo/limit.vue';
import PictureDemo from '../../../packages/cool-design/upload/demo/picture-card.vue';
import AlertDemo from '../../../packages/cool-design/alert/demo/advanced.vue';
import DrawerDemo from '../../../packages/cool-design/drawer/demo/advanced.vue';
import PopoverDemo from '../../../packages/cool-design/popover/demo/advanced.vue';
import PopconfirmDemo from '../../../packages/cool-design/popconfirm/demo/advanced.vue';
import TooltipDemo from '../../../packages/cool-design/tooltip/demo/advanced.vue';
import TourDemo from '../../../packages/cool-design/tour/demo/advanced.vue';
import ScrollbarDemo from '../../../packages/cool-design/scrollbar/demo/advanced.vue';

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

const demos: [string, Component][] = [
  ['Dialog', DialogDemo],
  ['MessageBox', MessageBoxDemo],
  ['Message', MessageDemo],
  ['Notification', NotificationDemo],
  ['Loading', LoadingDemo],
  ['InfiniteScroll', InfiniteDemo],
  ['UploadDragger', DraggerDemo],
  ['PictureCard', PictureDemo],
  ['Alert', AlertDemo],
  ['Drawer', DrawerDemo],
  ['Popover', PopoverDemo],
  ['Popconfirm', PopconfirmDemo],
  ['Tooltip', TooltipDemo],
  ['Tour', TourDemo],
  ['Scrollbar', ScrollbarDemo]
];

describe('反馈与服务补齐演示', () => {
  it('上传限量演示的按钮打开文件选择器', async () => {
    const wrapper = mount(LimitDemo);
    const input = wrapper.get<HTMLInputElement>('input[type="file"]').element;
    const click = vi.spyOn(input, 'click');
    try {
      await wrapper.get('button').trigger('click');
      expect(click).toHaveBeenCalledOnce();
    } finally {
      click.mockRestore();
      wrapper.unmount();
    }
  });
  it.each(demos)('%s 可挂载和卸载', (_name, component) => {
    const wrapper = mount(component);
    try {
      expect(wrapper.html()).not.toBe('');
    } finally {
      wrapper.unmount();
    }
  });

  it('真实 v-loading 切换区域遮罩，卸载后移除', async () => {
    const wrapper = mount(LoadingDemo);
    try {
      expect(wrapper.find('[aria-busy="true"]').exists()).toBe(false);
      await wrapper.findAll('button')[0].trigger('click');
      expect(wrapper.find('[aria-busy="true"]').exists()).toBe(true);
      expect(wrapper.find('svg').exists()).toBe(true);
      await wrapper.findAll('button')[0].trigger('click');
      expect(wrapper.find('[aria-busy="true"]').exists()).toBe(false);
    } finally {
      wrapper.unmount();
    }
  });

  it('滚动实际追加，暂停后不追加，到达上限显示无更多数据', async () => {
    vi.useFakeTimers();
    const wrapper = mount(InfiniteDemo, { attachTo: document.body });
    try {
      const list = wrapper.get('ul');
      const container = list.element.parentElement!;
      Object.defineProperties(container, {
        scrollTop: { value: 400, writable: true },
        clientHeight: { value: 220 },
        scrollHeight: { value: 600 }
      });
      expect(wrapper.findAll('li')).toHaveLength(12);
      for (const expected of [18, 24, 30, 36]) {
        container.dispatchEvent(new Event('scroll'));
        await nextTick();
        expect(wrapper.text()).toContain('加载中');
        await vi.advanceTimersByTimeAsync(600);
        expect(wrapper.findAll('li')).toHaveLength(expected);
        if (expected === 18) {
          await wrapper.get('input[type="checkbox"]').setValue(true);
          container.dispatchEvent(new Event('scroll'));
          await vi.advanceTimersByTimeAsync(600);
          expect(wrapper.findAll('li')).toHaveLength(18);
          await wrapper.get('input[type="checkbox"]').setValue(false);
        }
      }
      expect(wrapper.text()).toContain('没有更多数据');
      container.dispatchEvent(new Event('scroll'));
      await vi.advanceTimersByTimeAsync(600);
      expect(wrapper.findAll('li')).toHaveLength(36);
    } finally {
      wrapper.unmount();
    }
  });

  it('prompt 拒绝无效邮箱并接受有效输入', async () => {
    const wrapper = mount(MessageBoxDemo, { attachTo: document.body });
    try {
      await wrapper.findAll('button')[2].trigger('click');
      const input = document.body.querySelector<HTMLInputElement>('.i-message-box input')!;
      input.value = 'invalid';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await nextTick();
      const confirm = document.body.querySelector<HTMLButtonElement>('[data-message-box-confirm]')!;
      confirm.click();
      await flushPromises();
      expect(document.body.textContent).toContain('请输入有效邮箱');
      input.value = 'demo@example.com';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await nextTick();
      confirm.click();
      await flushPromises();
      expect(wrapper.text()).toContain('confirm：demo@example.com');
    } finally {
      wrapper.unmount();
    }
  });

  it('confirm 区分取消按钮与关闭按钮', async () => {
    const wrapper = mount(MessageBoxDemo, { attachTo: document.body });
    try {
      await wrapper.findAll('button')[1].trigger('click');
      document.body.querySelector<HTMLButtonElement>('[data-message-box-cancel]')!.click();
      await flushPromises();
      expect(wrapper.text()).toContain('操作结果：cancel');
      await wrapper.findAll('button')[1].trigger('click');
      document.body.querySelector<HTMLButtonElement>('.i-dialog__close')!.click();
      await flushPromises();
      expect(wrapper.text()).toContain('操作结果：close');
    } finally {
      wrapper.unmount();
    }
  });

  it('全屏加载服务在卸载时关闭并取消计时器', async () => {
    vi.useFakeTimers();
    const wrapper = mount(LoadingDemo);
    await wrapper.findAll('button')[1].trigger('click');
    expect(document.body.textContent).toContain('全屏加载，1.5 秒后关闭');
    wrapper.unmount();
    expect(document.body.textContent).not.toContain('全屏加载，1.5 秒后关闭');
    await vi.runAllTimersAsync();
  });

  it('照片墙预览展示图片，移除按钮更新列表', async () => {
    const wrapper = mount(PictureDemo);
    try {
      const preview = wrapper.findAll('button').find((button) => button.text() === '预览')!;
      await preview.trigger('click');
      expect(wrapper.text()).toContain('示例图片.svg');
      const remove = wrapper.findAll('button').find((button) => button.text() === '移除')!;
      await remove.trigger('click');
      expect(wrapper.findAll('button').some((button) => button.text() === '移除')).toBe(false);
    } finally {
      wrapper.unmount();
    }
  });
});
