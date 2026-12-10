import type { Component } from 'vue';

export interface Demo {
  name: string;
  title: string;
  description: string;
  loadComponent: () => Promise<Component>;
  loadSource: () => Promise<string>;
}
export interface Page {
  imports?: string[];
  id: string;
  title: string;
  group: string;
  markdown: string;
  demos: Demo[];
}
const readmes = import.meta.glob<string>('../../packages/cool-design/*/README.md', { eager: true, as: 'raw' });
const guides = import.meta.glob<string>('../markdown/guide/*.md', { eager: true, as: 'raw' });
const sources = import.meta.glob<string>(['../../packages/cool-design/*/demo/*.vue', '../demos/*.vue'], {
  query: '?raw',
  import: 'default'
});
const components = import.meta.glob<Component>(
  ['../../packages/cool-design/*/demo/*.vue', '../demos/*.vue'],
  { import: 'default' }
);

function demo(path: string, name: string, title: string, description: string): Demo {
  const loadComponent = components[path];
  const loadSource = sources[path];
  if (!loadComponent || !loadSource) throw new Error(`缺少文档演示组件或源码：${path}`);

  return {
    name,
    title,
    description,
    loadComponent,
    loadSource: async () =>
      (await loadSource())
        .trim()
        .replace(/\bfrom (['"])\.\.\/(?:index|types)\1/g, (_, quote: string) => {
          const segments = path.split('/');
          const component = segments[segments.length - 3];
          return `from ${quote}cool-design/${component}${quote}`;
        })
        .replaceAll('from "../../index"', "from 'cool-design'")
        .replaceAll('from "../../packages/cool-design/index"', "from 'cool-design'")
        .replaceAll("from '../../index'", "from 'cool-design'")
        .replaceAll("from '../../packages/cool-design/index'", "from 'cool-design'")
  };
}

function component(
  id: string,
  title: string,
  group: string,
  demos: [string, string, string][],
  imports?: string[]
): Page {
  return {
    imports: imports ?? [title.split(' ')[0]],
    id: `components/${id}`,
    title,
    group,
    markdown: readmes[`../../packages/cool-design/${id}/README.md`].replace(
      /^(#{3,4} )(.*?)(属性|事件|插槽|Slots)([ \t]*)(\r?)$/gm,
      (_, heading, prefix, name: '属性' | '事件' | '插槽' | 'Slots', spacing, ending) =>
        `${heading}${prefix}${{ 属性: 'Attributes', 事件: 'Events', 插槽: 'Slot', Slots: 'Slot' }[name]}${spacing}${ending}`
    ),
    demos: demos.map(([name, title, description]) =>
      demo(`../../packages/cool-design/${id}/demo/${name}.vue`, name, title, description)
    )
  };
}

export const pages: Page[] = [
  component('popper', 'Popper 底层浮层', '其他组件', [['basic', '基础用法', '展示底层组件公共协议。']]),
  component('overlay', 'Overlay 遮罩', '其他组件', [['basic', '基础用法', '展示底层组件公共协议。']]),
  component('collapse-transition', 'CollapseTransition 折叠过渡', '其他组件', [['basic', '基础用法', '展示底层组件公共协议。']]),
  ...[
    { name: 'install', title: '安装', demos: [] },
    { name: 'quickstart', title: '快速上手', demos: [] },
    {
      name: 'theme',
      title: '自定义主题',
      demos: [
        demo(
          '../../packages/cool-design/config-provider/demo/basic.vue',
          'theme',
          '体验局部主题与尺寸',
          '切换局部深色主题，观察大尺寸按钮、标签和输入框；查看代码获取完整示例。'
        )
      ]
    },
    {
      name: 'transition',
      title: '过渡动画',
      demos: [
        demo(
          '../demos/motion.vue',
          'transition',
          '淡入淡出与滑动渐变',
          '选择一种动画后切换面板显示。示例使用 Vue 3 内置 Transition，并遵循系统减少动态效果偏好。'
        )
      ]
    },
    { name: 'typography', title: '排版规范', demos: [] }
  ].map(({ name, title, demos }) => ({
    id: `guide/${name}`,
    title,
    group: '开发指南',
    markdown: guides[`../markdown/guide/${name}.md`],
    demos
  })),
  component('button', 'Button 按钮', '基础组件', [
    ['basic', '按钮类型', '用不同类型区分主要操作、普通操作和风险操作。'],
    ['appearance', '朴素、文字、链接与形状', '组合 plain、text、link、round、circle 和 dashed 外观。'],
    ['icons', '图标按钮', '使用内置图标类名、图标插槽或仅图标按钮。'],
    ['group', '按钮组', '将相近操作组合为水平或垂直按钮组。'],
    ['loading', '加载状态与自定义内容', '加载期间阻止点击，也可以通过 loading 插槽替换提示内容。'],
    ['sizes', '按钮尺寸', 'PC 默认高度为 32px，也可使用小尺寸与大尺寸。'],
    ['states', '禁用状态', '禁用按钮不会触发点击事件。'],
    ['native', '原生标签与表单', '使用 nativeType 提交表单，也可以渲染为链接标签。'],
    ['colors', '自定义颜色', '使用 color 设置按钮颜色，并与 plain、text 和 disabled 组合。'],
    ['spacing', '自动排版', '切换文字，查看按钮实例的排版状态。'],
    ['events', '点击事件', '点击按钮，查看事件触发结果。']
  ]),
  component(
    'button-group',
    'ButtonGroup 按钮组',
    '基础组件',
    [['basic', '按钮组', '统一按钮类型并组合相近操作。']],
    ['Button', 'ButtonGroup']
  ),
  component('avatar', 'Avatar 头像', '数据展示', [
    ['basic', '基础用法', '使用 shape 和 size 设置头像的形状与大小。'],
    ['types', '展示类型', '展示图片、图标和文字三种头像内容。'],
    ['fallback', '回退行为', '图片加载失败后显示 fallback 内容并触发 error 事件。'],
    ['fit', '适应容器', '对照不同 fit 值下图片在头像容器中的展示方式。']
  ]),
  component('avatar-group', 'AvatarGroup 头像组', '数据展示', [
    ['basic', '折叠头像', '头像继承组的大小与形状，超出数量上限时可展开提示查看。']
  ]),
  component('badge', 'Badge 徽标', '数据展示', [
    ['basic', '数量与状态', '展示数量上限、状态颜色和圆点徽标。'],
    ['options', '隐藏、零值与偏移', '控制徽标隐藏、零值显示、自定义颜色和位置。'],
    ['content', '自定义内容', '使用 content 插槽替换徽标文本。']
  ]),
  component(
    'radio',
    'Radio 单选框',
    '表单组件',
    [['basic', '单选组', '使用 RadioGroup 管理受控值、名称和禁用选项。'],
    ['advanced', '边框、选项数据与按钮组', '可交互的边框单选、字段映射、按钮组以及尺寸对照。']
  ],
    ['Radio', 'RadioGroup']
  ),
  component(
    'radio-group',
    'RadioGroup 单选组',
    '表单组件',
    [['basic', '受控单选组', '统一管理 Radio 的值、名称和禁用状态。']],
    ['Radio', 'RadioGroup']
  ),
  component(
    'radio-button',
    'RadioButton 单选按钮',
    '表单组件',
    [['basic', '按钮单选组', '使用 RadioButton 构建按钮样式的受控单选组。']],
    ['RadioButton', 'RadioGroup']
  ),
  component(
    'color',
    'Color 色彩',
    '基础组件',
    [['basic', '语义色与主题色阶', '切换全局主题，或修改主色观察派生色同步变化。']],
    []
  ),
  component(
    'border',
    'Border 边框',
    '基础组件',
    [['basic', '边框、圆角与阴影', '对照线型、强弱层次、圆角和阴影；颜色随主题变化。']],
    []
  ),
  component('link', 'Link 文字链接', '基础组件', [
    ['basic', '导航与行内操作', '体验语义色、尺寸、下划线、图标和禁用行为。']
  ]),
  component('text', 'Text 文本', '基础组件', [
    ['basic', '基础用法', '语义色、尺寸与多行省略的行内文本。']
  ,
    ['types', '语义、尺寸与混合内容', '自定义文本标签并组合图标与不同语义的文本。']
  ]),
  component('scrollbar', 'Scrollbar 滚动条', '基础组件', [
    ['compatibility', '兼容接口演示', '展示本次补齐的组件参数与交互。'],
    ['basic', '基础用法', '自绘滚动条的滚动容器。']
  ,
    ['advanced', '滚动方法与横向滚动', '程序化滚动、滚动位置事件、最大高度、常显滚动条及横向滚动。']
  ]),
  component('splitter', 'Splitter 分割面板', '基础组件', [
    ['basic', '基础用法', '可拖拽调整大小的分割面板。'],
    ['collapsible', '折叠与尺寸约束', 'v-model:size、min/max 与折叠按钮。']
  ,
    ['advanced', '垂直、禁用拖拽与延迟调整', '切换拖拽开关，拖动垂直分隔条并在结束时更新尺寸。']
  ]),
  {
    imports: ['SplitterPanel'],
    id: 'components/splitter-panel',
    title: 'SplitterPanel 分割面板项',
    group: '基础组件',
    markdown:
      '# SplitterPanel 分割面板项\n\n### 介绍\n\nSplitter 的子组件，声明单个面板。\n\n## 用法\n\n在 `Splitter` 的默认插槽中声明面板：\n\n```vue\n<Splitter>\n  <SplitterPanel>左侧内容</SplitterPanel>\n  <SplitterPanel>右侧内容</SplitterPanel>\n</Splitter>\n```\n\n## API\n\n### Attributes\n\n| 参数 | 说明 | 类型 | 默认值 |\n| ---- | ---- | ---- | ------ |\n| `size` | 面板大小（数字为 px，字符串支持 `%` / `px`），支持 `v-model:size` | `string \\| number` | — |\n| `min` | 最小大小 | `string \\| number` | — |\n| `max` | 最大大小 | `string \\| number` | — |\n| `resizable` | 是否允许拖拽调整 | `boolean` | `true` |\n| `collapsible` | 是否显示折叠按钮 | `boolean` | `false` |\n\n### Events\n\n| 事件名 | 说明 | 回调参数 |\n| ------ | ---- | -------- |\n| `update:size` | 面板大小变化 | `size: number` |\n\n### Slots\n\n| 名称 | 说明 |\n| ---- | ---- |\n| `default` | 面板内容 |\n| `start-collapsible` | 起始侧折叠按钮内容 |\n| `end-collapsible` | 结束侧折叠按钮内容 |\n\n### 实例属性\n\n`splitterPanelRef` 是只读的面板根元素引用，类型为 `HTMLElement | null | undefined`。参见 [Splitter](#/components/splitter)。\n',
    demos: [
      demo(
        '../../packages/cool-design/splitter/demo/basic.vue',
        'basic',
        '与 Splitter 组合使用',
        '设置初始大小、最小大小与可折叠能力。'
      )
    ]
  },
  component('icon', 'Icon 图标', '基础组件', [
    ['basic', '图标与自定义 SVG', '装饰图标无需名称；表达独立含义时通过 label 提供可访问名称。'],
    ['catalog', '图标目录', '搜索全部内置图标，点击复制完整用法。']
  ]),
  component('space', 'Space 间距', '基础组件', [['basic', '工具栏间距', '使用水平或垂直间距组织桌面工具栏与操作组。'],
    ['advanced', '换行、分隔与填满容器', '限制容器宽度演示换行，使用文本和 VNode 分隔，并按比例填充。']
  ]),
  component('divider', 'Divider 分割线', '其他组件', [
    ['basic', '内容分隔', '横向分割章节，支持文字、虚线和竖向分隔行内操作。']
  ]),
  {
    ...component('layout', 'Layout 布局', '基础组件', [], ['Row', 'Col']),
    demos: [
      demo(
        '../../packages/cool-design/layout/demo/grid.vue',
        'grid',
        '基础布局',
        '通过 span 划分 24 栅格，列宽总和超出 24 时自动换行。'
      ),
      demo(
        '../../packages/cool-design/layout/demo/gutter.vue',
        'gutter',
        '分栏间隔',
        'gutter 以像素为单位设置相邻列间距。'
      ),
      demo(
        '../../packages/cool-design/layout/demo/mixed.vue',
        'mixed',
        '混合布局',
        '组合不同列宽，构建主次分明的页面区域。'
      ),
      demo(
        '../../packages/cool-design/layout/demo/offset.vue',
        'offset',
        '列偏移',
        'offset 在列左侧增加指定栅格数的留白。'
      ),
      demo(
        '../../packages/cool-design/layout/demo/basic.vue',
        'basic',
        '对齐方式',
        '调整水平排列、垂直对齐和列间距，观察布局变化。'
      ),
      demo(
        '../../packages/cool-design/col/demo/position.vue',
        'position',
        '列的视觉位移',
        'push/pull 改变视觉位置，不改变 DOM 和键盘阅读顺序。'
      ),
      demo(
        '../../packages/cool-design/col/demo/responsive.vue',
        'responsive',
        '响应式布局',
        '五个断点控制列宽，span 为 0 时隐藏整列。'
      ),
      demo(
        '../../packages/cool-design/layout/demo/hidden.vue',
        'hidden',
        '基于断点的隐藏类',
        'hidden-* 可用于任意 DOM 元素或组件，已包含在 cool-design/style.css 中。完整范围见下方 API。'
      )
    ]
  },
  component('row', 'Row 行布局', '布局组件', [
    ['basic', '24 栅格布局', '使用 gutter 设置列间距；内部配合 Col 划分宽度。']
  ]),
  component('col', 'Col 列布局', '布局组件', [
    ['basic', '列宽与偏移', 'span 与 offset 以 24 栅格为单位。'],
    ['responsive', '响应式布局与隐藏', '调整窗口宽度，观察断点列宽与小屏隐藏。'],
    ['position', '列的视觉位移', 'push/pull 改变视觉位置，offset 改变留白。']
  ]),
  component(
    'container',
    'Container 布局容器',
    '基础组件',
    [
      ['basic', '常见页面布局', '七种页面组合：通过嵌套 Container 控制页头、侧栏、主内容和页脚的位置。'],
      ['admin', '后台布局示例', '侧栏导航、页头工具栏、内容表格与页脚组合；点击按钮可折叠侧栏。'],
      ['size', '自定义区域尺寸', 'Header/Footer 的 height 和 Aside 的 width 同时支持数字与 CSS 长度。'],
      ['direction', '显式设置排列方向', '自动判断适合直接布局区域；自定义包装层可以使用 direction 明确指定方向。'],
      ['scroll', '主区域独立滚动', '限定外层高度后，主内容独立滚动，页头页脚保持可见。']
    ],
    ['Container', 'Header', 'Aside', 'Main', 'Footer']
  ),
  component('header', 'Header 页头', '布局组件', [
    ['basic', '自定义页头高度', '顶栏保持高度，主内容自动填充剩余区域。']
  ]),
  component('aside', 'Aside 侧栏', '布局组件', [
    ['basic', '自定义侧栏宽度', '横向布局内，侧栏固定宽度，主内容占据剩余区域。']
  ]),
  component('main', 'Main 主内容', '布局组件', [['basic', '滚动主区域', '主区域自动填充，超出内容在区域内部滚动。']]),
  component('footer', 'Footer 页脚', '布局组件', [['basic', '自定义页脚高度', '页脚区域支持数字与 CSS 长度。']]),
  component('config-provider', 'ConfigProvider 全局配置', '配置组件', [
    ['basic', '主题与尺寸', '局部配置作用于内部控件，切换主题也会作用于内部浮层。']
  ,
    ['locale', '动态切换语言', '切换中英文，观察选择器、分页和日期面板文案。'],
    ['options', '组件配置与空值策略', '全局链接、对话框、消息合并、表格提示和清空行为。']
  ]),
  component('input', 'Input 输入框', '表单组件', [
    ['basic', '基础用法', 'v-model 绑定字符串，支持占位文本。'],
    ['states', '禁用、只读与清空', '比较 disabled、readonly 和 clearable 的行为。'],
    ['password', '密码输入', '使用 show-password 切换密码可见性。'],
    ['textarea', '文本域与长度统计', '使用 textarea、rows 和 show-word-limit 输入多行内容。'],
    ['formatter', '格式化与自适应', '使用 formatter/parser 和 autosize 处理金额与多行文本。'],
    ['sizes', '尺寸与图标', '使用 small、default、large 和前后缀图标。']
  ,
    ['advanced', '复合输入与自定义字符统计', '前置选择器、后置按钮、自定义清空图标，以及按字素统计中文及组合表情。']
  ]),
  component('input-number', 'InputNumber 计数器', '表单组件', [['basic', '基础用法', '输入数值并使用步长控制。'],
    ['advanced', '严格步长、尺寸与自定义控制', '禁用、严格步长、尺寸、自定义加减按钮、前后缀及金额格式化。']
  ]),
  component('input-tag', 'InputTag 标签输入框', '表单组件', [
    ['basic', '基础用法', '输入后回车创建标签；拖拽排序见下方高级示例。']
  ,
    ['advanced', '触发方式、拖拽与自定义标签', '空格触发、数量上限、逗号分隔、标签折叠、拖拽排序、尺寸、禁用和清空。']
  ]),
  component('date-picker', 'DatePicker 日期选择器', '表单组件', [
    ['basic', '日期选择', '选择单日期，并对照时间、日期时间和日历组件。']
  ,
    ['range', '日期范围与快捷选项', '日期、月份、年份和季度范围，快捷选项与单面板范围。'],
    ['types', '按周、月、年与多选', '选择不同日期粒度，并观察实际绑定值。'],
    ['custom', '格式化、禁用与自定义内容', '显示与绑定格式、时间戳、默认月份、禁用日期和自定义图标。']
  ]),
  component('date-picker-panel', 'DatePickerPanel 日期选择面板', '表单组件', [
    ['basic', '独立日期面板', '直接选择日期或范围，并用插槽自定义日期单元格。']
  ,
    ['types', '面板类型、边框与禁用', '动态切换日期类型、边框与禁用状态。']
  ]),
  component('time-picker', 'TimePicker 时间选择器', '表单组件', [['basic', '时间选择', '选择时间或时间范围。']]),
  component('time-select', 'TimeSelect 时间选择', '表单组件', [
    ['basic', '基础用法', '在 start/step/end 生成的固定时间点中选择。']
  ,
    ['range', '联动范围与十二小时制', '开始与结束时间相互约束，自定义显示格式。']
  ]),
  component('date-time-picker', 'DateTimePicker 日期时间选择器', '表单组件', [
    ['basic', '日期时间选择', '在同一个控件中选择日期和时间。']
  ,
    ['range', '时间范围、默认时间与格式', '双面板与单面板范围、默认起止时间、快捷选项和面板格式。']
  ]),
  component('calendar', 'Calendar 日历', '数据展示', [
    ['basic', '日历选择', '按月浏览并选择日期，支持自定义单元格。'],
    ['range', '范围与选择器', '使用固定周范围或年月选择器切换面板。']
  ,
    ['header', '自定义日历头部', '通过日历实例切换上月、今天与下月。']
  ]),
  component(
    'menu',
    'Menu 菜单',
    '导航组件',
    [
      ['compatibility', '外部点击收起', '开启配置后点击菜单外部收起子菜单。'],
      ['basic', '页面导航', '使用菜单项切换页面区域。'],
      ['element', '子组件用法', '使用 MenuItem/SubMenu/MenuItemGroup 构建导航。']
    ,
    ['horizontal', '水平导航与溢出', '左右导航、自定义溢出图标、浮层间距和选中结果。']
  ],
    ['Menu', 'MenuItem', 'SubMenu', 'MenuItemGroup']
  ),
  {
    imports: ['MenuItem'],
    id: 'components/menu-item',
    title: 'MenuItem 菜单项',
    group: '导航组件',
    markdown:
      '# MenuItem 菜单项\n\n### 介绍\n\nMenu 的子组件，声明单个菜单项。完整属性、事件与插槽统一参考 [Menu 的 MenuItem API](#/components/menu)。鼠标点击通过 `click` 事件传出 `MouseEvent`；`title` 插槽作为默认插槽的回退内容。\n\n## 用法\n\n在 `Menu` 中声明菜单项，`index` 为唯一标识：\n\n```vue\n<Menu>\n  <MenuItem index="home">首页</MenuItem>\n</Menu>\n```\n\n## API\n\n### Attributes\n\n| 参数 | 说明 | 类型 | 默认值 |\n| ---- | ---- | ---- | ------ |\n| `index` | 唯一索引 | `string` | — |\n| `disabled` | 是否禁用 | `boolean` | `false` |\n| `route` | 路由透传值 | `string \\| Record` | — |\n| `to` | 链接透传值 | `string \\| Record` | — |\n\n### Slot\n\n| 名称 | 说明 |\n| ---- | ---- |\n| `default` | 菜单项内容 |\n',
    demos: [
      demo(
        '../../packages/cool-design/menu/demo/element.vue',
        'element',
        '子组件用法',
        '使用 MenuItem/SubMenu/MenuItemGroup 构建导航。'
      )
    ]
  },
  {
    imports: ['SubMenu'],
    id: 'components/sub-menu',
    title: 'SubMenu 子菜单',
    group: '导航组件',
    markdown:
      '# SubMenu 子菜单\n\n### 介绍\n\nMenu 的子组件，声明可展开的子菜单。属性、插槽和实例 API 统一参考 [Menu 的 SubMenu API](#/components/menu)，包括浮层样式、间距、延时、传送和展开折叠图标。\n\n## 用法\n\n在 `Menu` 中嵌套声明子菜单，`index` 为必填唯一索引，`title` 插槽为分组标题：\n\n```vue\n<Menu>\n  <SubMenu index="group">\n    <template #title>分组</template>\n    <MenuItem index="a">选项 A</MenuItem>\n  </SubMenu>\n</Menu>\n```\n\n## API\n\n### Attributes\n\n| 参数 | 说明 | 类型 | 默认值 |\n| ---- | ---- | ---- | ------ |\n| `index` | 唯一索引 | `string` | — |\n| `disabled` | 是否禁用 | `boolean` | `false` |\n\n### Slot\n\n| 名称 | 说明 |\n| ---- | ---- |\n| `title` | 子菜单标题 |\n| `default` | 子菜单项 |\n',
    demos: [
      demo(
        '../../packages/cool-design/menu/demo/element.vue',
        'element',
        '子组件用法',
        '使用 MenuItem/SubMenu/MenuItemGroup 构建导航。'
      )
    ]
  },
  {
    imports: ['MenuItemGroup'],
    id: 'components/menu-item-group',
    title: 'MenuItemGroup 菜单分组',
    group: '导航组件',
    markdown:
      '# MenuItemGroup 菜单分组\n\n### 介绍\n\nMenu 的子组件，声明菜单分组。\n\n## 用法\n\n在 `Menu` 中对菜单项分组：\n\n```vue\n<MenuItemGroup title="分组一">\n  <MenuItem index="a">选项 A</MenuItem>\n</MenuItemGroup>\n```\n\n## API\n\n### Attributes\n\n| 参数 | 说明 | 类型 | 默认值 |\n| ---- | ---- | ---- | ------ |\n| `title` | 分组标题 | `string` | `\'\'` |\n\n### Slot\n\n| 名称 | 说明 |\n| ---- | ---- |\n| `title` | 自定义标题 |\n| `default` | 分组内菜单项 |\n',
    demos: [
      demo(
        '../../packages/cool-design/menu/demo/element.vue',
        'element',
        '子组件用法',
        '使用 MenuItem/SubMenu/MenuItemGroup 构建导航。'
      )
    ]
  },
  component(
    'breadcrumb',
    'Breadcrumb 面包屑',
    '导航组件',
    [
      ['basic', '层级导航', '展示当前页面路径。'],
      ['element', '子组件用法', '使用 BreadcrumbItem 构建面包屑。']
    ],
    ['Breadcrumb', 'BreadcrumbItem']
  ),
  {
    imports: ['BreadcrumbItem'],
    id: 'components/breadcrumb-item',
    title: 'BreadcrumbItem 面包屑项',
    group: '导航组件',
    markdown:
      '# BreadcrumbItem 面包屑项\n\n### 介绍\n\nBreadcrumb 的子组件，声明单个层级。\n\n## 用法\n\n在 `Breadcrumb` 中声明层级，`to` 指定跳转目标：\n\n```vue\n<Breadcrumb>\n  <BreadcrumbItem to="/">首页</BreadcrumbItem>\n  <BreadcrumbItem>详情</BreadcrumbItem>\n</Breadcrumb>\n```\n\n## API\n\n### Attributes\n\n| 参数 | 说明 | 类型 | 默认值 |\n| ---- | ---- | ---- | ------ |\n| `to` | 跳转目标 | `string \\| Record` | — |\n| `replace` | 是否替换历史 | `boolean` | `false` |\n\n### Slot\n\n| 名称 | 说明 |\n| ---- | ---- |\n| `default` | 面包屑内容 |\n| `separator` | 单项自定义分隔符 |\n',
    demos: [
      demo(
        '../../packages/cool-design/breadcrumb/demo/element.vue',
        'element',
        '子组件用法',
        '使用 BreadcrumbItem 构建面包屑。'
      )
    ]
  },
  component(
    'tabs',
    'Tabs 标签页',
    '导航组件',
    [
      ['basic', '内容切换', '在多个面板之间切换。'],
      ['element', '子组件用法', '使用 TabPane 构建标签页。']
    ,
    ['advanced', '卡片、位置与动态页签', '对照边框卡片和左侧页签，动态新增、关闭以及自定义标题和新增按钮。']
  ],
    ['Tabs', 'TabPane']
  ),
  {
    imports: ['TabPane'],
    id: 'components/tab-pane',
    title: 'TabPane 标签面板',
    group: '导航组件',
    markdown:
      '# TabPane 标签面板\n\n### 介绍\n\nTabs 的子组件，声明单个页签与面板。\n\n## 用法\n\n在 `Tabs` 中声明页签，`name` 为唯一标识：\n\n```vue\n<Tabs v-model="active">\n  <TabPane label="详情" name="detail">内容</TabPane>\n</Tabs>\n```\n\n## API\n\n### Attributes\n\n| 参数 | 说明 | 类型 | 默认值 |\n| ---- | ---- | ---- | ------ |\n| `label` | 页签标题 | `string` | `\'\'` |\n| `name` | 唯一标识 | `string \\| number` | 当前顺序的字符串索引 |\n| `disabled` | 是否禁用 | `boolean` | `false` |\n| `closable` | 单项是否可关闭 | `boolean` | — |\n| `lazy` | 是否懒渲染 | `boolean` | `false` |\n\n### Slot\n\n| 名称 | 说明 |\n| ---- | ---- |\n| `default` | 面板内容 |\n| `label` | 自定义页签标题 |\n',
    demos: [
      demo(
        '../../packages/cool-design/tabs/demo/element.vue',
        'element',
        '子组件用法',
        '使用 TabPane 构建标签页。'
      )
    ]
  },
  component(
    'dropdown',
    'Dropdown 下拉菜单',
    '导航组件',
    [
      ['basic', '操作菜单', '收纳常用操作。'],
      ['element', '子组件用法', '使用 DropdownMenu/DropdownItem 构建菜单。']
    ,
    ['options', '位置、触发方式与菜单方法', '位置对照、右键触发、保留菜单、分裂按钮、尺寸与外部触发元素。']
  ],
    ['Dropdown', 'DropdownMenu', 'DropdownItem']
  ),
  {
    imports: ['DropdownMenu'],
    id: 'components/dropdown-menu',
    title: 'DropdownMenu 下拉菜单容器',
    group: '导航组件',
    markdown:
      '# DropdownMenu 下拉菜单容器\n\n### 介绍\n\nDropdown 的子组件，容纳下拉项列表。\n\n## 用法\n\n通过 `dropdown` 插槽声明菜单结构：\n\n```vue\n<Dropdown>\n  <template #dropdown>\n    <DropdownMenu>\n      <DropdownItem command="edit">编辑</DropdownItem>\n    </DropdownMenu>\n  </template>\n</Dropdown>\n```\n\n## API\n\n### Slot\n\n| 名称 | 说明 |\n| ---- | ---- |\n| `default` | DropdownItem 列表 |\n',
    demos: [
      demo(
        '../../packages/cool-design/dropdown/demo/element.vue',
        'element',
        '子组件用法',
        '使用 DropdownMenu/DropdownItem 构建菜单。'
      )
    ]
  },
  {
    imports: ['DropdownItem'],
    id: 'components/dropdown-item',
    title: 'DropdownItem 下拉项',
    group: '导航组件',
    markdown:
      '# DropdownItem 下拉项\n\n### 介绍\n\nDropdown 的子组件，声明单个操作项。完整 API 统一参考 [Dropdown 的 DropdownItem API](#/components/dropdown)。可用菜单项通过 `click` 事件传出 `MouseEvent | KeyboardEvent`，先于父组件的 `command` 事件。\n\n## 用法\n\n在 `DropdownMenu` 中声明操作项，`command` 随 `command` 事件抛出：\n\n```vue\n<DropdownMenu>\n  <DropdownItem command="edit">编辑</DropdownItem>\n</DropdownMenu>\n```\n\n## API\n\n### Attributes\n\n| 参数 | 说明 | 类型 | 默认值 |\n| ---- | ---- | ---- | ------ |\n| `command` | 命令值 | `string \\| number \\| object` | `\'\'` |\n| `disabled` | 是否禁用 | `boolean` | `false` |\n| `divided` | 是否显示分隔线 | `boolean` | `false` |\n| `icon` | 图标 | `string \\| Component` | `\'\'` |\n\n### Slot\n\n| 名称 | 说明 |\n| ---- | ---- |\n| `default` | 菜单项内容 |\n| `icon` | 自定义图标 |\n',
    demos: [
      demo(
        '../../packages/cool-design/dropdown/demo/element.vue',
        'element',
        '子组件用法',
        '使用 DropdownMenu/DropdownItem 构建菜单。'
      )
    ]
  },
  component(
    'steps',
    'Steps 步骤条',
    '导航组件',
    [
      ['basic', '流程步骤', '展示当前流程进度。'],
      ['element', '子组件用法', '使用 Step 构建步骤条。']
    ,
    ['styles', '状态、居中、纵向与简单步骤', '点击步骤或下一步按钮更新当前流程。']
  ],
    ['Steps', 'Step']
  ),
  {
    imports: ['Step'],
    id: 'components/step',
    title: 'Step 步骤',
    group: '导航组件',
    markdown:
      '# Step 步骤\n\n### 介绍\n\nSteps 的子组件，声明单个步骤。\n\n## 用法\n\n在 `Steps` 中按顺序声明步骤：\n\n```vue\n<Steps :active="1">\n  <Step title="提交" description="填写信息" />\n  <Step title="审核" description="等待确认" />\n</Steps>\n```\n\n## API\n\n### Attributes\n\n| 参数 | 说明 | 类型 | 默认值 |\n| ---- | ---- | ---- | ------ |\n| `title` | 标题 | `string` | `\'\'` |\n| `description` | 描述 | `string` | `\'\'` |\n| `icon` | 图标 | `string` / `Component` | `\'\'` |\n| `status` | 显式状态 | `StepStatus` | `\'\'` |\n\n### Slot\n\n| 名称 | 说明 |\n| ---- | ---- |\n| `icon` | 自定义图标 |\n| `title` | 自定义标题 |\n| `description` | 自定义描述 |\n',
    demos: [
      demo(
        '../../packages/cool-design/steps/demo/element.vue',
        'element',
        '子组件用法',
        '使用 Step 构建步骤条。'
      )
    ]
  },
  component('page-header', 'PageHeader 页头', '导航组件', [
    ['basic', '详情页头', '提供返回、标题和扩展操作。'],
    ['element', '插槽用法', '使用面包屑与默认插槽扩展页头。']
  ,
    ['custom', '自定义图标、标题与操作', '隐藏返回图标、复合标题和保存操作，并展示结果。']
  ]),
  component('affix', 'Affix 固钉', '导航组件', [
    ['basic', '基础用法', '滚动时将元素固定在视口顶部。']
  ,
    ['target', '指定边界与底部固定', '滚动页面，观察目标边界内的视口固定，并切换固定方向。']
  ]),
  component('anchor', 'Anchor 锚点', '导航组件', [
    ['basic', '基础用法', '滚动定位与自动高亮的锚点导航。']
  ,
    ['advanced', '水平锚点、容器与固钉', '在指定容器内滚动，使用下划线风格并展示当前锚点变化。']
  ]),
  {
    imports: ['AnchorLink'],
    id: 'components/anchor-link',
    title: 'AnchorLink 锚点链接',
    group: '导航组件',
    markdown:
      '# AnchorLink 锚点链接\n\n### 介绍\n\nAnchor 的子组件，声明单个锚点链接。\n\n## 用法\n\n在 `Anchor` 中声明锚点，`href` 指向目标元素：\n\n```vue\n<Anchor>\n  <AnchorLink href="#basic" title="基础用法" />\n</Anchor>\n```\n\n## API\n\n### Attributes\n\n| 参数 | 说明 | 类型 | 默认值 |\n| ---- | ---- | ---- | ------ |\n| `href` | 目标元素地址 | `string` | — |\n| `title` | 链接文本 | `string` | — |\n\n### Slot\n\n| 名称 | 说明 |\n| ---- | ---- |\n| `default` | 链接内容（优先于 `title`） |\n| `sub-link` | 子链接列表 |\n',
    demos: [
      demo(
        '../../packages/cool-design/anchor/demo/basic.vue',
        'basic',
        '与 Anchor 组合使用',
        '通过 href 关联目标元素，支持 sub-link 插槽嵌套子链接。'
      )
    ]
  },
  component('backtop', 'Backtop 回到顶部', '导航组件', [
    ['basic', '滚动回顶', '滚动容器后显示按钮，点击平滑回到顶部。']
  ,
    ['custom', '自定义回顶内容', '指定滚动容器、按钮位置与可见阈值，显示回顶次数。']
  ]),
  component('alert', 'Alert 警告', '反馈组件', [['basic', '提示信息', '展示不同类型的提示。'],
    ['advanced', '类型、主题与自定义关闭', '成功、信息、警告和错误类型，浅深主题、居中、图标及自定义关闭文字和关闭结果。']
  ]),
  component('drawer', 'Drawer 抽屉', '反馈组件', [
    ['basic', '抽屉内容', '从边缘打开内容面板。'],
    ['resizable', '拖拽调整', '拖拽边缘或使用键盘调整抽屉尺寸，无遮罩穿透。']
  ,
    ['advanced', '方向、嵌套与关闭拦截', '四个方向、自定义标题、嵌套抽屉、关闭拦截和生命周期结果。']
  ]),
  component('notification', 'Notification 通知', '反馈组件', [['basic', '全局通知', '通过 Notify 展示操作反馈。'],
    ['advanced', '通知类型、位置与任务进度', '四种类型、四角位置、偏移、自定义内容插槽、组合进度条和隐藏关闭按钮。']
  ]),
  component('popover', 'Popover 弹出框', '反馈组件', [['basic', '补充说明', '展示目标元素的补充内容。'],
    ['advanced', '受控、自定义内容与虚拟触发', '受控显示、自定义订单内容、悬停触发和外部 DOM 虚拟触发。']
  ]),
  component('watermark', 'Watermark 水印', '其他组件', [['basic', '内容水印', '为内容添加重复水印。'],
    ['advanced', '多行水印与配置', '动态调整水印旋转、间距和字体颜色，展示多行保密信息。']
  ]),
  component('card', 'Card 卡片', '数据展示', [['basic', '卡片内容', '使用标题、内容和底部插槽组织信息。'],
    ['styles', '阴影与图片卡片', '对照阴影策略、无标题卡片和内嵌图片。']
  ]),
  component(
    'carousel',
    'Carousel 走马灯',
    '数据展示',
    [['basic', '自动轮播', '展示多张幻灯片，支持箭头、指示器、键盘与悬停暂停。'],
    ['advanced', '轮播模式与切换策略', '卡片、垂直、内容高度、动感过渡及指示器与箭头策略。']
  ],
    ['Carousel', 'CarouselItem']
  ),
  component(
    'collapse',
    'Collapse 折叠面板',
    '数据展示',
    [['basic', '展开收起', '点击标题展开内容，支持受控、手风琴与禁用。'],
    ['advanced', '手风琴、自定义图标与拦截', '自定义标题和左侧图标，开启保护开关后阻止切换。']
  ],
    ['Collapse', 'CollapseItem']
  ),
  {
    imports: ['CarouselItem'],
    id: 'components/carousel-item',
    title: 'CarouselItem 轮播项',
    group: '数据展示',
    markdown:
      '# CarouselItem 轮播项\n\n### 介绍\n\nCarousel 的子组件，声明单个幻灯片。\n\n## 用法\n\n在 `Carousel` 中声明幻灯片内容：\n\n```vue\n<Carousel>\n  <CarouselItem>第一屏</CarouselItem>\n  <CarouselItem>第二屏</CarouselItem>\n</Carousel>\n```\n\n## API\n\n### Attributes\n\n| 参数 | 说明 | 类型 | 默认值 |\n| ---- | ---- | ---- | ------ |\n| `name` | 幻灯片名称，用于 `setActiveItem` | `string \\| number` | 索引 |\n| `label` | 幻灯片无障碍标签 | `string \\| number` | `第 n 张` |\n\n### Slot\n\n| 名称 | 说明 |\n| ---- | ---- |\n| `default` | 幻灯片内容 |\n',
    demos: [
      demo(
        '../../packages/cool-design/carousel/demo/basic.vue',
        'basic',
        '自动轮播',
        '展示多张幻灯片，支持箭头、指示器、键盘与悬停暂停。'
      )
    ]
  },
  {
    imports: ['CollapseItem'],
    id: 'components/collapse-item',
    title: 'CollapseItem 折叠项',
    group: '数据展示',
    markdown:
      '# CollapseItem 折叠项\n\n### 介绍\n\nCollapse 的子组件，声明单个可折叠面板。\n\n## 用法\n\n在 `Collapse` 中声明折叠面板：\n\n```vue\n<Collapse v-model="activeNames">\n  <CollapseItem title="标题" name="1">内容</CollapseItem>\n</Collapse>\n```\n\n## API\n\n### Attributes\n\n| 参数 | 说明 | 类型 | 默认值 |\n| ---- | ---- | ---- | ------ |\n| `name` | 唯一标识 | `string \\| number` | 序号 |\n| `title` | 标题文本 | `string` | `\'\'` |\n| `disabled` | 是否禁用 | `boolean` | `false` |\n| `icon` | 自定义展开图标，替换默认箭头 | `string \\| Component` | — |\n\n### Slot\n\n| 名称 | 说明 |\n| ---- | ---- |\n| `title` | 自定义标题，参数 `{ isActive }` |\n| `default` | 面板内容 |\n| `icon` | 自定义展开图标，参数 `{ isActive }` |\n\n### Exposes\n\n| 名称 | 说明 | 类型 |\n| --- | --- | --- |\n| `isActive` | 面板是否展开 | `boolean` |\n',
    demos: [
      demo(
        '../../packages/cool-design/collapse/demo/basic.vue',
        'basic',
        '展开收起',
        '点击标题展开内容，支持受控、手风琴与禁用。'
      )
    ]
  },
  component(
    'descriptions',
    'Descriptions 描述列表',
    '数据展示',
    [
      ['basic', '详情信息', '以标签和值的形式展示详情。'],
      ['item', '子组件与边框', '使用 DescriptionsItem 配置标签、跨列和自定义标签。'],
      ['vertical', '纵向排列', '纵向展示标签与内容，并控制列数和尺寸。']
    ,
    ['advanced', '尺寸、跨行与对齐', '切换尺寸，展示跨行单元格、标签宽度和内容对齐。']
  ],
    ['Descriptions', 'DescriptionsItem']
  ),
  {
    imports: ['DescriptionsItem'],
    id: 'components/descriptions-item',
    title: 'DescriptionsItem 描述项',
    group: '数据展示',
    markdown:
      '# DescriptionsItem 描述项\n\n### 介绍\n\nDescriptions 的子组件，声明单个标签与内容。\n\n## 用法\n\n在 `Descriptions` 中声明键值对：\n\n```vue\n<Descriptions>\n  <DescriptionsItem label="邮箱">user@example.com</DescriptionsItem>\n</Descriptions>\n```\n\n## API\n\n### Attributes\n\n| 参数 | 说明 | 类型 | 默认值 |\n| ---- | ---- | ---- | ------ |\n| label | 标签文本 | `string` | — |\n| span | 横跨列数 | `number` | `1` |\n| rowspan | 横跨行数（横向） | `number` | `1` |\n| width | 内容列宽度 | `string` / `number` | — |\n| min-width | 内容列最小宽度 | `string` / `number` | — |\n| label-width | 标签宽度 | `string` / `number` | — |\n| align | 内容对齐：`left` / `center` / `right` | `string` | — |\n| label-align | 标签对齐：`left` / `center` / `right` | `string` | — |\n| class-name | 内容单元格类名 | `string` | — |\n| label-class-name | 标签单元格类名 | `string` | — |\n\n### Slot\n\n| 名称 | 说明 |\n| ---- | ---- |\n| default | 内容 |\n| label | 自定义标签 |\n',
    demos: [
      demo(
        '../../packages/cool-design/descriptions/demo/item.vue',
        'item',
        '子组件与边框',
        '使用 DescriptionsItem 配置标签、跨列和自定义标签。'
      )
    ]
  },
  component(
    'image',
    'Image 图片',
    '数据展示',
    [
      ['basic', '图片展示', '展示图片、懒加载占位、失败回退和多图预览。'],
      ['preview', '程序化预览', '调用 showPreview 打开预览，支持起始索引。']
    ,
    ['advanced', '适应方式、懒加载与失败占位', '使用内嵌图片对照五种 fit；在指定滚动容器内加载，并展示失败插槽。']
  ],
    ['Image', 'ImageViewer']
  ),
  {
    imports: ['ImageViewer'],
    id: 'components/image-viewer',
    title: 'ImageViewer 图片预览',
    group: '数据展示',
    markdown:
      '# ImageViewer 图片预览\n\n### 介绍\n\nImage 的预览组件，支持多图切换、缩放、旋转、进度、占位与失败状态，多实例共享滚动锁。\n\n## 用法\n\n通常由 `Image` 的 `preview-src-list` 自动唤起，也可独立使用：\n\n```vue\n<script setup lang="ts">\nimport { ref } from \'vue\';\nimport { ImageViewer } from \'cool-design/image\';\nimport \'cool-design/image/style.css\';\n\ndefineProps<{ urls: string[] }>();\nconst visible = ref(true);\n</script>\n\n<template>\n  <ImageViewer v-if="visible" :url-list="urls" @close="visible = false" />\n</template>\n```\n\n预览打开后支持滚轮缩放与按住拖拽平移，`reset` 会复位缩放、旋转与位移。\n\n## API\n\n### Attributes\n\n| 参数 | 说明 | 类型 | 默认值 |\n| ---- | ---- | ---- | ------ |\n| `url-list` | 预览地址列表 | `string[]` | `[]` |\n| `initial-index` | 起始索引 | `number` | `0` |\n| `infinite` | 是否循环切换 | `boolean` | `true` |\n| `zoom-rate` | 缩放步长 | `number` | `1.2` |\n| `scale` | 初始缩放 | `number` | `1` |\n| `min-scale` | 最小缩放 | `number` | `0.2` |\n| `max-scale` | 最大缩放 | `number` | `7` |\n| `show-progress` | 是否显示进度 | `boolean` | `false` |\n| `teleported` | 是否挂载到 `body` | `boolean` | `false` |\n| `hide-on-click-modal` | 点击遮罩是否关闭 | `boolean` | `false` |\n| `close-on-press-escape` | `ESC` 是否关闭 | `boolean` | `true` |\n| `z-index` | 层级 | `number` | — |\n\n### Events\n\n| 名称 | 说明 |\n| ---- | ---- |\n| `switch` | 切换图片，参数 `index: number` |\n| `close` | 关闭预览 |\n\n### Slot\n\n| 名称 | 说明 |\n| ---- | ---- |\n| `default` | 自定义图片内容，参数 `{ url, src, index, activeIndex }` |\n| `progress` | 启用 `show-progress` 时自定义进度，参数 `{ activeIndex, index, total }` |\n| `toolbar` | 自定义工具栏，参数 `ImageViewerToolbarActions` |\n| `placeholder` / `viewer-placeholder` | 加载占位，参数 `{ activeIndex, src, url, index }` |\n| `error` / `viewer-error` | 加载失败，参数 `{ activeIndex, src, url, index }` |\n\n### 实例方法\n\n`prev()`、`next()`、`setActiveItem(index: number)`、`zoomIn()`、`zoomOut()`、`reset()`、`rotate(clockwise?: boolean)` 和 `close()`。调用 `close()` 会发出 `close` 事件，可在监听器中更新 `visible` 以移除预览。`index` 和 `activeIndex` 均为只读索引，从 `0` 开始。工具栏的参数类型和操作见 [Image 中的 ImageViewer API](#/components/image)。\n',
    demos: [
      demo(
        '../../packages/cool-design/image/demo/preview.vue',
        'preview',
        '程序化预览',
        '调用 showPreview 打开预览，支持起始索引。'
      )
    ]
  },
  component('result', 'Result 结果', '数据展示', [
    ['basic', '操作结果', '反馈成功结果。'],
    ['status', '状态与操作', '展示成功、警告和失败状态，并在 extra 中放置后续操作。'],
    ['http', '异常状态页', '使用 404、403、500 展示页面级异常。']
  ]),
  component(
    'skeleton',
    'Skeleton 骨架屏',
    '数据展示',
    [
      ['basic', '加载占位', '数据加载时展示骨架，加载完成后切换为真实内容。'],
      ['loading', '节流与数量', '使用 throttle 避免短暂加载闪烁，使用 count 渲染多块骨架。'],
      ['item', '自定义模板', '使用 template 插槽和 SkeletonItem 组合占位形状。']
    ,
    ['advanced', '静态、动画与加载耗时', '比较静态与动画骨架，通过短请求和长请求观察节流效果。']
  ],
    ['Skeleton', 'SkeletonItem']
  ),
  {
    imports: ['SkeletonItem'],
    id: 'components/skeleton-item',
    title: 'SkeletonItem 骨架项',
    group: '数据展示',
    markdown:
      '# SkeletonItem 骨架项\n\n### 介绍\n\nSkeleton 的子组件，在 template 插槽中组合占位形状。\n\n## 用法\n\n在 `Skeleton` 的 `template` 插槽中组合：\n\n```vue\n<Skeleton :rows="0">\n  <template #template>\n    <SkeletonItem variant="h1" />\n    <SkeletonItem variant="p" />\n  </template>\n</Skeleton>\n```\n\n## API\n\n### Attributes\n\n| 参数 | 说明 | 类型 | 默认值 |\n| ---- | ---- | ---- | ------ |\n| variant | 占位形状：`p` / `text` / `h1` / `h3` / `h5` / `caption` / `button` / `image` / `circle` / `rect` / `paragraph` | `string` | `text` |\n\n### Slot\n\n| 名称 | 说明 |\n| ---- | ---- |\n| `default` | 自定义占位内容 |\n',
    demos: [
      demo(
        '../../packages/cool-design/skeleton/demo/item.vue',
        'item',
        '自定义模板',
        '使用 template 插槽和 SkeletonItem 组合占位形状。'
      )
    ]
  },
  component('tree', 'Tree 树形控件', '数据展示', [['basic', '层级数据', '展开并勾选树节点。'],
    ['advanced', '字段映射、严格勾选与节点操作', '映射业务字段，演示手风琴、父子独立勾选、自定义图标以及追加删除节点。']
  ]),
  component('tree-v2', 'TreeV2 虚拟化树', '数据展示', [
    ['basic', '基础用法', '大数据量树形控件的窗口化渲染。'],
    ['checkbox', '复选框', '勾选级联与已选汇总。']
  ,
    ['advanced', '过滤与自定义节点', '使用实例过滤、字段映射、自定义展开图标和节点样式。']
  ]),
  component(
    'timeline',
    'Timeline 时间线',
    '数据展示',
    [
      ['basic', '事件记录', '按时间展示事件，支持类型、位置和空心节点。'],
      ['element', '子组件用法', '使用 TimelineItem、交错模式、自定义节点和隐藏时间戳。']
    ,
    ['styles', '排列方式与自定义节点', '切换正序倒序和排列方式，使用自定义节点与多行内容。']
  ],
    ['Timeline', 'TimelineItem']
  ),
  {
    imports: ['TimelineItem'],
    id: 'components/timeline-item',
    title: 'TimelineItem 时间线项',
    group: '数据展示',
    markdown:
      '# TimelineItem 时间线项\n\n### 介绍\n\nTimeline 的子组件，声明单个时间事件。\n\n## 用法\n\n在 `Timeline` 中按时间顺序声明节点：\n\n```vue\n<Timeline>\n  <TimelineItem timestamp="10:00">已提交</TimelineItem>\n  <TimelineItem timestamp="11:00">已审核</TimelineItem>\n</Timeline>\n```\n\n## API\n\n### Attributes\n\n| 参数 | 说明 | 类型 | 默认值 |\n| ---- | ---- | ---- | ------ |\n| `timestamp` | 时间戳文本 | `string` | `\'\'` |\n| `hide-timestamp` | 是否隐藏时间戳 | `boolean` | `false` |\n| `center` | 内容是否垂直居中 | `boolean` | `false` |\n| `placement` | 时间戳位置：`top` / `bottom` | `string` | `bottom` |\n| `type` | 节点主题：`primary` / `success` / `warning` / `danger` / `info` | `string` | `\'\'` |\n| `color` | 自定义节点颜色 | `string` | `\'\'` |\n| `size` | 节点尺寸：`normal` / `large` | `string` | `normal` |\n| `icon` | 自定义图标 | `string` / `Component` | — |\n| `hollow` | 是否空心节点 | `boolean` | `false` |\n\n### Slot\n\n| 名称 | 说明 |\n| ---- | ---- |\n| `default` | 时间线项内容 |\n| `dot` | 自定义节点 |\n',
    demos: [
      demo(
        '../../packages/cool-design/timeline/demo/element.vue',
        'element',
        '子组件用法',
        '使用 TimelineItem、交错模式、自定义节点和隐藏时间戳。'
      )
    ]
  },
  component('tour-step', 'TourStep 引导步骤', '数据展示', [
    ['basic', '声明式步骤', '在 Tour 内声明步骤。']
  ]),
  component('tour', 'Tour 漫游式引导', '数据展示', [
    ['compatibility', '兼容接口演示', '展示本次补齐的组件参数与交互。'],
    ['basic', '基础用法', '分步骤聚焦页面元素的引导。']
  ,
    ['advanced', '自定义引导与受控步骤', '受控步骤、函数定位目标、主题、遮罩、聚光间距和自定义步骤指示。']
  ]),
  component('segmented', 'Segmented 分段控制器', '数据展示', [
    ['basic', '基础用法', '在互斥选项间切换的分段按钮。']
  ,
    ['advanced', '纵向、禁用、块级与业务字段', '将业务字段映射为选项，使用插槽提供图文内容并自定义主题。']
  ]),
  component('countdown', 'Countdown 倒计时', '数据展示', [
    ['basic', '基础用法', '按格式展示剩余时间，结束时触发 finish。']
  ]),
  component('statistic', 'Statistic 统计数值', '数据展示', [
    ['basic', '统计指标', '突出展示数值指标。'],
    ['format', '格式化', '配置精度、分隔符、前后缀和自定义格式化函数。']
  ]),
  component('autocomplete', 'Autocomplete 自动补全', '表单组件', [
    ['basic', '建议项补全', '根据输入内容展示静态建议项。']
  ,
    ['advanced', '远程建议与自定义面板', '模拟远程搜索，展示加载、自定义候选、头部、底部和选中结果。']
  ]),
  component('color-picker-panel', 'ColorPickerPanel 颜色面板', '表单组件', [
    ['basic', '独立颜色面板', '预览并立即更新当前颜色。']
  ,
    ['advanced', '面板边框、禁用与自定义操作', '切换边框和禁用，透明度编辑、预定义颜色以及底部重置。']
  ]),
  component('color-picker', 'ColorPicker 颜色选择器', '表单组件', [
    ['basic', '选择颜色', '选择颜色并使用预定义色板。']
  ,
    ['advanced', '透明度与尺寸', '可调整透明度的 RGB 颜色，三种尺寸和禁用状态。']
  ]),
  component('slider', 'Slider 滑块', '表单组件', [['basic', '数值滑块', '通过滑块选择数值。'],
    ['advanced', '离散步长、尺寸与提示位置', '步长停靠点、仅在刻度间选择、输入框限制范围、尺寸和提示位置。']
  ]),
  component('rate', 'Rate 评分', '表单组件', [['basic', '评分用法', '支持整数、半星、辅助文字、分数和清零。']]),
  component('progress', 'Progress 进度条', '数据展示', [
    ['basic', '进度条用法', '展示线形、环形和仪表盘进度，并支持状态、颜色和动画。']
  ]),
  component('transfer', 'Transfer 穿梭框', '表单组件', [['basic', '选项转移', '在两个列表之间移动选项。'],
    ['advanced', '自定义空态与虚拟列表', '左右空态、过滤和五百条数据虚拟滚动，展示实际移动结果。']
  ]),
  component('tree-select', 'TreeSelect 树形选择', '表单组件', [['basic', '树形选择', '从层级数据中选择节点。'],
    ['advanced', '多选、字段映射与懒加载', '父子勾选与任意层选择、禁用节点、node-key、自定义节点和异步加载。']
  ]),
  component('upload', 'Upload 上传', '表单组件', [
    ['basic', '基础上传与自定义请求', '组合受控文件列表、拖拽区域、手动提交和自定义请求。'],
    ['limit', '限制上传数量', '通过 limit 限制文件数量，并在超出时替换之前的文件。'],
    ['picture', '图片列表', '使用 picture 列表展示缩略图，并处理预览与删除。'],
    ['drag', '拖拽上传', '启用拖拽区域，支持多文件选择和上传进度。'],
    ['directory', '目录上传', '选择目录并在列表中展示目录内的文件。'],
    ['avatar', '头像上传', '使用 before-upload 校验文件类型和大小，并隐藏文件列表。']
  ,
    ['dragger', '独立拖拽上传组件', '使用 UploadDragger 选择或拖拽图片，支持多选并展示文件数量。'],
    ['picture-card', '照片墙与自定义缩略图', 'picture-card 列表、自定义缩略图、图片预览与移除，本地文件 URL 在卸载时释放。']
  ]),
  {
    imports: ['UploadDragger'],
    id: 'components/upload-dragger',
    title: 'UploadDragger 拖拽上传区',
    group: '表单组件',
    markdown:
      '# UploadDragger 拖拽上传区\n\n### 介绍\n\n拖拽上传的独立形态，内部即 Upload 的 `drag` 模式，文件悬停时区域高亮；插槽与属性透传给 Upload。\n\n## 用法\n\n```vue\n<UploadDragger multiple action="/api/upload">\n  <p>将文件拖到此处，或点击选择</p>\n</UploadDragger>\n```\n\n## API\n\n### Attributes\n\n除 `drag`（恒为 `true`）外，其余属性与 `Upload` 一致，见 [Upload](#/components/upload)。\n\n### Slot\n\n| 插槽 | 说明 |\n| ---- | ---- |\n| `default` | 区域内容 |\n| `tip` | 底部提示 |\n| `trigger` | 自定义选择文件的触发器，参数 `{ choose }` |\n| `file` | 自定义文件项，参数同 Upload 的 `file` 插槽 |\n',
    demos: [
      demo(
        '../../packages/cool-design/upload/demo/dragger.vue',
        'basic',
        '独立拖拽上传组件',
        '使用 UploadDragger 免去手动声明 drag，拖入文件即上传。'
      )
    ]
  },
  component('cascader', 'Cascader 级联选择', '表单组件', [
    ['basic', '基础用法', '从级联数据中选择单个值，支持 emitPath 与路径展示。'],
    ['multiple', '多选与过滤', '多选级联勾选、标签折叠和关键字过滤。'],
    ['searchable', '搜索与选择', 'filterable 过滤匹配路径并选中。']
  ,
    ['advanced', '任意层、懒加载与虚拟列表', '禁用选项、任意层级、多选勾选策略、异步加载、自定义节点/标签/头尾和虚拟滚动。']
  ]),
  component('input-otp', 'InputOtp 验证码输入', '表单组件', [
    ['basic', '基础用法', '分格输入一次性验证码，自动前进与粘贴分发。']
  ,
    ['advanced', '长度、样式、掩码与校验', '四位数字校验、完成反馈、三种样式和尺寸、禁用、只读与分隔符。']
  ]),
  component('mention', 'Mention 提及', '表单组件', [
    ['basic', '基础用法', '输入触发符唤起候选并插入提及内容。']
  ,
    ['advanced', '字段映射、远程提及与表单', '文本域、自定义触发符与候选、远程加载、整体删除和必填校验。']
  ]),
  component('cascader-panel', 'CascaderPanel 级联面板', '表单组件', [
    ['basic', '基础用法', '纯面板级联选择，可嵌入自定义交互。']
  ]),
  component('select', 'Select 选择器', '表单组件', [
    ['basic', '基础用法', '从 SelectOption 中选择单个值。'],
    ['states', '禁用与清空', '比较禁用选项、禁用选择器和 clearable。'],
    ['multiple', '多选', '使用 multiple 和数组模型选择多个值。'],
    ['remote', '远程与虚拟选项', '按查询词加载远程选项，并可用于大数据量列表。'],
    ['sizes', '尺寸', '使用 small、default、large 控制选择器高度。']
  ,
    ['advanced', '分组、创建、对象值与插槽', '分组选项、创建标签、对象值、清空策略和自定义下拉内容。']
  ]),
  component('select-v2', 'SelectV2 虚拟化选择器', '表单组件', [
    ['dynamic-height', '兼容接口演示', '展示本次补齐的组件参数与交互。'],
    ['basic', '基础用法', '大数据量选项的窗口化渲染选择器。'],
    ['grouped', '分组与多选', '分组 options 与多选过滤。']
  ,
    ['advanced', '远程查询、创建与自定义展示', '模拟远程查询、加载、头尾插槽、创建、折叠标签、对象值和空值策略。']
  ]),
  component('select-option', 'SelectOption 选项', '表单组件', [
    ['basic', '选项与禁用项', '在 Select 中使用，默认插槽优先于 label。']
  ]),
  component('select-option-group', 'SelectOptionGroup 选项分组', '表单组件', [
    ['basic', '选项分组', '使用 SelectOptionGroup 对选项分组，可禁用整组。']
  ]),
  component('checkbox', 'Checkbox 复选框', '表单组件', [
    ['basic', '基础用法', '单项布尔值、尺寸和标签内容。'],
    ['states', '禁用与半选', '禁用选项和 indeterminate 状态。'],
    ['group', '复选框组', '使用数组模型管理多项选择。']
  ]),
  component('checkbox-button', 'CheckboxButton 复选框按钮', '表单组件', [
    ['basic', '按钮用法', '独立使用或在 CheckboxGroup 中使用按钮样式。']
  ]),
  component(
    'checkbox-group',
    'CheckboxGroup 复选框组',
    '表单组件',
    [['basic', '数量限制', '使用 min 和 max 限制选中数量.']],
    ['Checkbox', 'CheckboxGroup']
  ),
  component('switch', 'Switch 开关', '表单组件', [
    ['basic', '基础用法', '使用 Boolean v-model 切换状态。'],
    ['options', '尺寸、文字与自定义值', '配置尺寸、状态文字、颜色和模型值。'],
    ['async', '异步变更', '使用 beforeChange 阻止未确认的状态变化。']
  ]),
  component('form', 'Form 表单', '表单组件', [
    ['basic', '典型表单', '组合 Input、Select、Checkbox 和 Switch 收集表单值。'],
    ['inline', '行内表单与对齐', '使用 inline、labelPosition 和 labelWidth 控制布局。'],
    ['validation', '表单校验', '展示必填、触发时机、异步规则和重置。'],
    ['nested', '嵌套路径校验', '使用 user.name 这样的 prop 校验嵌套模型。']
  ,
    ['advanced', '动态字段、数值校验与可访问表单', '增删联系人字段、数值类型校验、尺寸切换和带分组名称的多控件表单项。']
  ]),
  component('form-item', 'FormItem 字段', '表单组件', [
    ['basic', '字段关联与校验提示', 'prop 对应 model 和 rules 中的同名字段，标签与错误自动关联输入框。']
  ]),
  component('table', 'Table 表格', '数据展示', [
    ['basic', '选择、排序与操作列', '表头可排序，行可勾选；排序由页面处理。列插槽用于状态与操作。'],
    ['states', '空态与加载', '无数据时显示空态，loading 遮罩阻止数据区域交互。'],
    ['advanced', '拖拽列宽、编辑与列显隐', '拖拽表头边缘调整列宽，双击编辑单元格，编程式控制列显示与顺序。']
  ,
    ['features', '筛选、合计与当前行', '点击表头筛选部门；点击数据行查看高亮状态，并显示金额合计。'],
    ['merge-tree', '合并单元格与树形懒加载', '合并相邻部门单元格，展开树节点加载下级数据。']
  ]),
  component('auto-resizer', 'AutoResizer 自动尺寸', '数据展示', [
    ['basic', '自动测量虚拟表格', '由外部容器约束尺寸。']
  ]),
  component('table-v2', 'TableV2 虚拟表格', '数据展示', [
    ['compatibility', '兼容接口演示', '展示本次补齐的组件参数与交互。'],
    ['basic', '两千行数据虚拟滚动', '虚拟滚动只渲染可视行；列级 fixed 或 fixedColumns 可固定首尾列。']
  ,
    ['interaction', '勾选、编辑与筛选', '自定义复选框列和编辑单元格，输入姓名筛选，并显示勾选计数、空态、页脚和加载遮罩。'],
    ['merge-detail', '合并行列与详情行', '通过 row 插槽组合单元格、跨行展示同组数据，并按详情行调整高度。']
  ]),
  component('table-column', 'TableColumn 表格列', '数据展示', [
    ['index', '声明式列与作用域插槽', '使用 TableColumn 声明字段、分组及自定义单元格。']
  ], ['Table', 'TableColumn']),
  component('pagination', 'Pagination 分页', '数据展示', [
    ['basic', '分页与每页条数', '页码从 1 开始；改变条数时，由页面把页码重置为 1。'],
    ['layout', '布局与总数', '使用 layout 组合模块，使用 page-count 直接指定总页数。']
  ]),
  component('check-tag', 'CheckTag 可选标签', '数据展示', [
    ['basic', '选中状态', '点击或使用键盘切换标签。']
  ]),
  component('tag', 'Tag 标签', '数据展示', [
    ['basic', '状态与可关闭标签', 'close 事件仅通知页面，由页面移除对应标签。'],
    ['styles', '圆角与边框标签', '展示 round、hit、尺寸和自定义颜色。']
  ,
    ['advanced', '动态标签与尺寸对照', '输入新标签，关闭时移除标签，并对照三种尺寸与禁用状态。']
  ]),
  component('empty', 'Empty 空状态', '数据展示', [
    ['basic', '空态与后续操作', '提供清晰描述，并为用户安排重置或重新加载操作。'],
    ['custom', '自定义图片尺寸', '使用图片地址和 image-size 调整空态插画。']
  ]),
  component('loading', 'Loading 加载', '反馈组件', [
    ['basic', '区域加载', '切换开关观察遮罩；加载期间内部内容无法点击或通过键盘操作。']
  ,
    ['directive', '真实指令与全屏加载服务', '使用 v-loading 切换区域遮罩，配置 SVG 与背景，服务式全屏加载自动关闭。'],
    ['infinite', '无限滚动追加与禁用加载', '使用 v-infinite-scroll 追加列表，展示加载中、无更多数据、暂停加载和重置。']
  ]),
  {
    id: 'components/directives',
    title: 'Directives 指令',
    group: '反馈组件',
    markdown:
      '# Directives 指令\n\n### 介绍\n\n提供常用 Vue 3 指令：加载遮罩、点击外部、无限滚动与浮层挂载，全量安装时自动注册；按需使用时可导入 `installDirectives` 或单独导入 `LoadingDirective`、`ClickOutside`、`InfiniteScroll`、`VPopover`。\n\n## 用法\n\n```vue\n<div v-loading="pending" />\n<div v-click-outside="close">内容</div>\n<div v-infinite-scroll="loadMore" infinite-scroll-distance="20">列表</div>\n<button v-popover="\'悬停显示的说明\'">查看</button>\n```\n\n## API\n\n### Attributes\n\n| 指令 | 值 | 说明 |\n| --- | --- | --- |\n| `v-loading` | `boolean` / `{ text?; background?; fullscreen?; lock?; body?; spinner?; svg?; svgViewBox?; svgSize? }` | 显示或隐藏遮罩；支持 `fullscreen` / `lock` / `body` modifiers 与 `element-loading-*` 元素属性 |\n| `v-click-outside` | `(event: Event) => void` | 点击元素外部时触发 |\n| `v-infinite-scroll` | `() => void` | 滚动到底部指定距离时触发 |\n| `v-popover` | `string` / `PopoverDirectiveValue` | 为任意元素挂载浮层，替换绑定值时重建，原地修改同一对象不会重建 |\n\n`PopoverDirectiveValue` 支持 `content`、`title`、`placement`、`trigger`、`effect`、`offset`、`showArrow`、`disabled`。\n\n`v-loading` 的元素属性有 `element-loading-text`、`element-loading-background`、`element-loading-spinner`、`element-loading-svg`、`element-loading-svg-view-box` 和 `element-loading-svg-size`。选项对象优先于元素属性。\n\n### v-infinite-scroll 元素属性\n\n| 属性 | 说明 | 类型 | 默认值 |\n| --- | --- | --- | --- |\n| `infinite-scroll-disabled` | 是否禁用加载 | `boolean` | `false` |\n| `infinite-scroll-delay` | 节流间隔（毫秒） | `number` | `200` |\n| `infinite-scroll-distance` | 底部触发距离（像素） | `number` | `0` |\n| `infinite-scroll-immediate` | 内容未填满时是否立即触发 | `boolean` | `true` |\n',
    demos: [
      demo(
        '../../packages/cool-design/loading/demo/directive.vue',
        'directive',
        'v-loading 区域加载',
        '切换开关观察真实指令遮罩，也可体验全屏加载服务。'
      )
    ]
  },
  component('tooltip', 'Tooltip 文字提示', '反馈组件', [
    ['compatibility', '兼容接口演示', '展示本次补齐的组件参数与交互。'],
    ['basic', '悬停与键盘聚焦', '将鼠标移到按钮上或用 Tab 聚焦，按 Esc 关闭提示。']
  ,
    ['advanced', '位置、自定义内容与延迟', '八种位置、浅色内容插槽、显示隐藏延迟、自动关闭及虚拟触发。']
  ]),
  component('popconfirm', 'Popconfirm 气泡确认', '反馈组件', [
    ['basic', '就近确认操作', '用于简单确认，支持取消、外部点击和 Esc 关闭。']
  ,
    ['advanced', '自定义图标、操作与禁用', '自定义图标与操作插槽、禁用确认框和归档结果。']
  ]),
  component('dialog', 'Dialog 对话框', '反馈组件', [
    ['basic', '桌面编辑弹窗', '点击打开编辑窗口，体验尺寸、表单、页脚操作与关闭后的焦点恢复。']
  ,
    ['advanced', '嵌套、拖拽与弹窗生命周期', '自定义头部、嵌套弹窗、可拖拽、全屏与垂直居中，并展示 open/opened/close/closed 事件。']
  ]),
  component('message', 'Message 消息反馈', '反馈组件', [
    ['basic', '操作结果反馈', '使用声明式组件显示成功、警告或错误信息，关闭时由页面移除。']
  ,
    ['advanced', '消息合并、位置与自定义内容', '重复消息合并计数、六种位置、朴素样式、固定 HTML 和 VNode 内容。']
  ]),
  component('message-box', 'MessageBox 消息确认框', '反馈组件', [
    ['basic', '确认与异步失败重试', '勾选模拟失败，确认时显示错误并保持窗口，取消勾选后可重试。']
  ,
    ['service', '命令式调用与输入校验', 'alert、confirm、prompt、邮箱正则与自定义校验，区分取消和关闭，并使用默认插槽自定义内容。']
  ])
];

// 复用已有组合示例，让主组件页面也能直接发现相关用法。
pages
  .find((page) => page.id === 'components/table')!
  .demos.push(
    demo(
      '../../packages/cool-design/table-column/demo/index.vue',
      'columns',
      '声明式列、分组表头与展开行',
      '使用 TableColumn 声明多级表头、自定义表头与单元格以及展开内容。'
    )
  );
pages
  .find((page) => page.id === 'components/select')!
  .demos.push(
    demo(
      '../../packages/cool-design/select-option-group/demo/basic.vue',
      'option-group',
      '声明式选项分组',
      '使用 SelectOptionGroup 分组选项并禁用整组。'
    )
  );
pages
  .find((page) => page.id === 'components/directives')!
  .demos.push(
    demo(
      '../../packages/cool-design/loading/demo/infinite.vue',
      'infinite',
      '无限滚动指令',
      '真实滚动追加、暂停、重置和无更多数据。'
    )
  );
pages
  .find((page) => page.id === 'components/scrollbar')!
  .demos.push(
    demo(
      '../../packages/cool-design/scrollbar/demo/infinite.vue',
      'infinite',
      '滚动到边缘加载更多',
      '通过 end-reached 追加列表，并处理加载锁、暂停和无更多数据。'
    )
  );
pages.push({
  id: 'components/infinite-scroll',
  title: 'InfiniteScroll 无限滚动',
  group: '数据展示',
  imports: ['InfiniteScroll'],
  markdown:
    '# InfiniteScroll 无限滚动\n\n## 组件介绍\n\n滚动到列表底部时加载更多数据。可使用 `v-infinite-scroll` 指令，或使用 [Scrollbar](#/components/scrollbar) 的 `end-reached` 事件。本库仍支持此指令。\n\n## 基础用法\n\n通过局部导入 `InfiniteScroll as vInfiniteScroll` 注册指令，绑定加载函数，并将加载中与无更多数据状态合并为禁用条件。完整可运行用法见本页演示。\n\n## API\n\n### 指令属性\n\n| 参数 | 说明 | 类型 | 默认值 |\n| --- | --- | --- | --- |\n| `v-infinite-scroll` | 到底部执行的加载函数 | `() => void` | — |\n| `infinite-scroll-disabled` | 暂停加载 | `boolean` | `false` |\n| `infinite-scroll-delay` | 节流毫秒数 | `number` | `200` |\n| `infinite-scroll-distance` | 距底部触发距离 | `number` | `0` |\n| `infinite-scroll-immediate` | 初始未填满时加载 | `boolean` | `true` |\n\n### 事件与插槽\n\n指令没有专用事件或插槽，列表内容由使用方声明。\n',
  demos: [
    demo(
      '../../packages/cool-design/loading/demo/infinite.vue',
      'basic',
      '无限滚动与禁用加载',
      '滚动追加列表，展示加载中、无更多数据、暂停和重置。'
    )
  ]
});

// Popper 子组件共享组件族的契约与组合演示，保留各自可访问的文档地址。
const popperPage = pages.find((page) => page.id === 'components/popper')!;
for (const [id, name] of [['popper-trigger', 'PopperTrigger'], ['popper-content', 'PopperContent'], ['popper-arrow', 'PopperArrow']]) {
  pages.push({ ...popperPage, id: `components/${id}`, title: `${name} 底层浮层子组件`, imports: [name] });
}

// 子页可从主页面进入，但不占用侧栏条目。
const relatedPages: Record<string, string[]> = {
  button: ['button-group'],
  layout: ['row', 'col'],
  container: ['header', 'aside', 'main', 'footer'],
  splitter: ['splitter-panel'],
  menu: ['menu-item', 'sub-menu', 'menu-item-group'],
  breadcrumb: ['breadcrumb-item'],
  tabs: ['tab-pane'],
  dropdown: ['dropdown-menu', 'dropdown-item'],
  steps: ['step'],
  anchor: ['anchor-link'],
  carousel: ['carousel-item'],
  collapse: ['collapse-item'],
  descriptions: ['descriptions-item'],
  image: ['image-viewer'],
  skeleton: ['skeleton-item'],
  timeline: ['timeline-item'],
  tour: ['tour-step'],
  upload: ['upload-dragger'],
  cascader: ['cascader-panel'],
  select: ['select-option', 'select-option-group'],
  checkbox: ['checkbox-button', 'checkbox-group'],
  radio: ['radio-group', 'radio-button'],
  form: ['form-item'],
  table: ['table-column'],
  loading: ['directives'],
  popper: ['popper-trigger', 'popper-content', 'popper-arrow']
};
for (const [parent, children] of Object.entries(relatedPages)) {
  const page = pages.find(({ id }) => id === `components/${parent}`)!;
  const links = children.map(child => {
    const target = pages.find(({ id }) => id === `components/${child}`)!;
    return `[${target.title}](#/${target.id})`;
  });
  page.markdown = page.markdown.replace(/^## API\s*$/m, `## 相关文档\n\n${links.join(' · ')}\n\n## API\n`);
}

// 侧边栏按主组件组织；子组件文档保留独立地址。
const componentNavigation: { title: string; ids: string[] }[] = [
  {
    title: '基础组件',
    ids: ['button', 'border', 'color', 'container', 'icon', 'layout', 'link', 'text', 'scrollbar', 'space', 'splitter']
  },
  { title: '配置组件', ids: ['config-provider'] },
  {
    title: '表单组件',
    ids: [
      'autocomplete', 'cascader', 'checkbox', 'color-picker', 'color-picker-panel', 'date-picker', 'date-picker-panel', 'date-time-picker', 'form',
      'input', 'input-number', 'input-tag', 'input-otp', 'mention', 'radio', 'rate', 'select', 'select-v2',
      'slider', 'switch', 'time-picker', 'time-select', 'transfer', 'tree-select', 'upload'
    ]
  },
  {
    title: '数据展示',
    ids: [
      'avatar', 'avatar-group', 'badge', 'calendar', 'card', 'carousel', 'collapse', 'descriptions', 'empty', 'image',
      'pagination', 'progress', 'result', 'skeleton', 'infinite-scroll', 'table', 'table-v2', 'auto-resizer', 'tag', 'check-tag', 'timeline', 'tour',
      'tree', 'tree-v2', 'statistic', 'countdown', 'segmented'
    ]
  },
  {
    title: '导航组件',
    ids: ['affix', 'anchor', 'backtop', 'breadcrumb', 'dropdown', 'menu', 'page-header', 'steps', 'tabs']
  },
  {
    title: '反馈组件',
    ids: ['alert', 'dialog', 'drawer', 'loading', 'message', 'message-box', 'notification', 'popconfirm', 'popover', 'tooltip']
  },
  { title: '其他组件', ids: ['divider', 'watermark'] },
  { title: '底层组件', ids: ['collapse-transition', 'overlay', 'popper'] }
];

export const navigationGroups = [
  { title: '开发指南', pages: pages.filter((page) => page.group === '开发指南') },
  ...componentNavigation.map(({ title, ids }) => ({
    title,
    pages: ids.map((id) => pages.find((page) => page.id === `components/${id}`)!)
  }))
];
