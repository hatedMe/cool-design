import { describe, expect, it } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import TableFeatures from '../../../packages/cool-design/table/demo/features.vue';
import TableTree from '../../../packages/cool-design/table/demo/merge-tree.vue';
import VirtualInteraction from '../../../packages/cool-design/table-v2/demo/interaction.vue';
import VirtualDetail from '../../../packages/cool-design/table-v2/demo/merge-detail.vue';
import CollapseAdvanced from '../../../packages/cool-design/collapse/demo/advanced.vue';
import TabsAdvanced from '../../../packages/cool-design/tabs/demo/advanced.vue';
import TreeFilter from '../../../packages/cool-design/tree-v2/demo/advanced.vue';
import TagsAdvanced from '../../../packages/cool-design/tag/demo/advanced.vue';

const demos = import.meta.glob(
  '../../../packages/cool-design/{carousel,collapse,tabs,splitter,space,anchor,segmented,watermark,tree,tree-v2,tag,skeleton,image,descriptions}/demo/advanced.vue'
);

describe('数据与布局高级演示', () => {
  it.each(Object.entries(demos))('%s 可以挂载', async (_path, load) => {
    const module = (await load()) as { default: Parameters<typeof mount>[0] };
    const wrapper = mount(module.default);
    try {
      expect(wrapper.html()).not.toBe('');
    } finally {
      wrapper.unmount();
    }
  });

  it('表格点击行显示当前状态，筛选确实减少结果，清空当前行', async () => {
    const wrapper = mount(TableFeatures);
    try {
      expect(wrapper.get('tfoot').text()).toContain('540');
      await wrapper.get('tbody tr td').trigger('click');
      expect(wrapper.get('[role="status"]').text()).toContain('陈晨');
      await wrapper.get('.i-table__filter-trigger').trigger('click');
      await wrapper.get('.i-table__filter-panel input[type="checkbox"]').setValue(true);
      await wrapper.get('.i-table__filter-actions .is-primary').trigger('click');
      expect(wrapper.findAll('tbody tr')).toHaveLength(2);
      expect(wrapper.get('tbody').text()).not.toContain('林沐');
      await wrapper.get('button').trigger('click');
      expect(wrapper.get('[role="status"]').text()).toContain('未选择');
    } finally {
      wrapper.unmount();
    }
  });

  it('树表格展开加载，合并单元格包含真实 rowspan', async () => {
    const wrapper = mount(TableTree);
    try {
      expect(wrapper.get('td[rowspan="2"]').text()).toContain('研发');
      const toggles = wrapper.findAll('.i-table__expand-toggle');
      await toggles[toggles.length - 1].trigger('click');
      await flushPromises();
      expect(wrapper.text()).toContain('前端组');
      expect(wrapper.text()).toContain('后端组');
    } finally {
      wrapper.unmount();
    }
  });

  it('虚拟表格勾选、编辑、过滤空态与遮罩可操作', async () => {
    const wrapper = mount(VirtualInteraction);
    try {
      expect(wrapper.find('.i-table-v2__overlay').exists()).toBe(false);
      await wrapper.get('input[aria-label="选择1"]').setValue(true);
      expect(wrapper.text()).toContain('已勾选 1 项');
      await wrapper.get('input[aria-label="编辑姓名1"]').setValue('新姓名');
      await wrapper.get('input[placeholder]').setValue('新姓名');
      expect(wrapper.text()).toContain('当前显示 1 / 3');
      await wrapper.get('input[placeholder]').setValue('不存在');
      expect(wrapper.text()).toContain('没有匹配的用户');
      await wrapper.get('button').trigger('click');
      expect(wrapper.get('.demo-overlay').text()).toContain('正在加载用户');
      await wrapper.get('button').trigger('click');
      expect(wrapper.find('.i-table-v2__overlay').exists()).toBe(false);
    } finally {
      wrapper.unmount();
    }
  });

  it('虚拟表格合并与展开详情', async () => {
    const wrapper = mount(VirtualDetail);
    try {
      expect(wrapper.find('[aria-rowspan="2"]').exists()).toBe(true);
      expect(wrapper.find('[aria-colspan="3"]').exists()).toBe(true);
      await wrapper.get('button').trigger('click');
      expect(wrapper.text()).toContain('负责产品体验设计');
      await wrapper.get('button').trigger('click');
      expect(wrapper.text()).not.toContain('负责产品体验设计');
    } finally {
      wrapper.unmount();
    }
  });

  it('折叠保护开关阻止切换', async () => {
    const wrapper = mount(CollapseAdvanced);
    try {
      await wrapper.get('input[type="checkbox"]').setValue(true);
      await wrapper.findAll('.i-collapse-item__header')[1].trigger('click');
      await flushPromises();
      expect(wrapper.text()).toContain('已阻止面板切换');
    } finally {
      wrapper.unmount();
    }
  });

  it('动态新增页签并切换', async () => {
    const wrapper = mount(TabsAdvanced);
    try {
      const add = wrapper.findAll('button').find((button) => button.text().includes('新增项目'))!;
      await add.trigger('click');
      expect(wrapper.text()).toContain('项目 3 的内容');
    } finally {
      wrapper.unmount();
    }
  });

  it('虚拟树输入过滤显示匹配节点', async () => {
    const wrapper = mount(TreeFilter);
    try {
      await wrapper.get('input').setValue('前端');
      expect(wrapper.text()).toContain('前端组');
      expect(wrapper.text()).not.toContain('后端组');
    } finally {
      wrapper.unmount();
    }
  });

  it('动态标签新增和移除', async () => {
    const wrapper = mount(TagsAdvanced);
    try {
      await wrapper.get('input').setValue('运营');
      await wrapper.get('input').trigger('keyup.enter');
      expect(wrapper.text()).toContain('共 3 个标签');
      await wrapper.get('.i-tag button').trigger('click');
      expect(wrapper.text()).toContain('共 2 个标签');
    } finally {
      wrapper.unmount();
    }
  });
});
