# TableV2 虚拟化表格

### 介绍

TableV2 按可见范围和缓存渲染正文，适合大数据量。支持固定行列、自定义渲染、树形展开、排序和滚动控制。

## 基础用法

```vue
<script setup lang="ts">
import { h, ref } from 'vue';
import { TableV2, type TableV2Column, type TableV2Instance } from 'cool-design/table-v2';

const table = ref<TableV2Instance>();
const selected = ref('');
const columns: TableV2Column[] = [
  { key: 'id', dataKey: 'id', title: '编号', width: 100, fixed: 'left' },
  {
    key: 'name',
    dataKey: 'profile.name',
    width: 200,
    headerCellRenderer: ({ headerIndex }) => h('span', headerIndex === 0 ? '姓名' : '选择用户'),
    cellRenderer: ({ cellData, rowIndex }) => rowIndex < 0
      ? h('strong', String(cellData))
      : h('button', { onClick: () => { selected.value = String(cellData); } }, String(cellData))
  }
];
const data = Array.from({ length: 10000 }, (_, i) => ({ id: i + 1, profile: { name: `行${i + 1}` } }));
const fixedData = [{ id: '汇总', profile: { name: '共 10000 行' } }];
</script>

<template>
  <button @click="table?.scrollToRow(199, 'smart')">滚动到第 200 行</button>
  <span v-if="selected">已选择 {{ selected }}</span>
  <TableV2 ref="table" :columns="columns" :data="data" :fixed-data="fixedData"
    :width="300" :height="400" :header-height="[32, 28]" />
</template>
```

内容渲染优先级为列渲染器、对应 `cell` 或 `header-cell` 插槽、默认内容。表头排序标记和正文树形开关由表格渲染。正文值优先由 `dataGetter` 提供，省略时从 `dataKey` 读取，支持 `profile.name`、`items[0].name`、`profile["a.b"]` 和 `.name` 等路径。与 `dataKey` 完全同名的属性优先。

## 动态行高

传入正数 `estimated-row-height` 后，正文单元格可以换行。未测量的行先使用估值，挂载后按当行最高单元格的内容测量，异步内容变化会更新尺寸。实际行高可以小于估值。固定数据行始终按 `row-height` 布局。建议用接近常见行高的值作为估值。

```vue
<TableV2 :columns="columns" :data="data" :estimated-row-height="64" />
```

表头与正文行默认高度由 `40` 调整为 `50`。原布局可显式设置 `:header-height="40" :row-height="40"`，函数形式的 `row-height` 也继续支持。

## 树形展开

只有显式传入 `expandColumnKey` 才启用树形展开，并在指定列渲染展开开关。未指定时即使数据含 `children` 或传入展开行键，也只渲染根行。非受控模式可用 `defaultExpandedRowKeys` 设置初始展开。传入 `expandedRowKeys` 后以该值为准，并可用 `v-model:expanded-row-keys` 接收更新。

```vue
<script setup lang="ts">
import { ref } from 'vue';
import type { TableV2Key } from 'cool-design/table-v2';

const expandedKeys = ref<TableV2Key[]>([]);
function handleExpandedRows(rows: object[], keys: TableV2Key[]) {
  console.log(rows, keys);
}
</script>

<template>
  <TableV2 v-model:expanded-row-keys="expandedKeys" :columns="columns" :data="treeData" expand-column-key="id"
    @expanded-row-data-change="handleExpandedRows" />
</template>
```

原 `@expanded-rows-change="handleExpandedRows"` 的 `(rows, keys)` 回调请迁移至 `@expanded-row-data-change`。现在 `expanded-rows-change` 接收 `(keys)`，扩展事件中的 `rows` 仍为已展开的根行。

### 排序

`sortBy` 接受 `{ key, order }`，`sortState` 接受列键到 `asc` / `desc` 的映射（如 `{ name: 'asc' }`），映射优先于 `sortBy`，可同时显示多个列的排序方向。两者只控制表头指示，不改变 `data` 顺序。

点击可排序表头会触发 `column-sort`，参数为 `{ column, key, order }`。方向仅在 `asc` 与 `desc` 间切换，组件不会自行更新排序属性；业务需在回调中更新 `sortBy` / `sortState`，并按需要对 `data` 排序或请求服务端。未回写属性时重复点击会请求相同方向。使用 `sortBy` 时，点击其他列也依据当前 `sortBy.order` 反转方向。

```ts
import { ref } from 'vue';
import type { TableV2SortBy, TableV2SortParams } from 'cool-design/table-v2';

const sortBy = ref<TableV2SortBy>({ key: 'id', order: 'asc' });
function onColumnSort({ key, order }: TableV2SortParams) {
  sortBy.value = { key, order };
  // 这里按业务规则更新 data，或携带 key/order 请求服务端。
}
```

```vue
<TableV2 :columns="columns" :data="data" :sort-by="sortBy" @column-sort="onColumnSort" />
```

### 列布局

`hidden` 列不渲染、不计入总宽度与可见列索引。列级 `fixed` 将列按左固定、普通、右固定顺序排列。`class` / `headerClass` 分别设置正文和表头类名，`style` 同时作用于表头与正文。

表格的 `fixed` 默认为 `false`，此时列可通过 `flexGrow` / `flexShrink` 分配宽度，`minWidth` / `maxWidth` 约束弹性列宽；设为 `true` 后禁用弹性伸缩及这两个约束，按 `width` 布局。它与列级 `fixed` 的固定方向含义不同。

左右固定列（包括 `fixedColumns` 指定的列）始终按 `width` 布局，不参与弹性伸缩，也不应用 `minWidth` / `maxWidth`，确保固定偏移与实际列宽一致。普通列仍可伸缩；固定列宽度与普通列最小宽度之和超过视口时，表格提供水平滚动。固定列总宽度应小于表格视口宽度，为普通列保留可见空间。


## API

### 属性

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| columns | 列定义 | `TableV2Column[]` | `[]` |
| data | 正文数据 | `object[]` | `[]` |
| fixed-data | 跨滚动位置保留在表头下方的固定数据，使用 `rowHeight`，索引依次为 `-1`、`-2` | `object[]` | — |
| width | 表格宽度 | `string \| number` | `100%` |
| height | 表格固定高度 | `number` | `400` |
| header-height | 表头行高，数组每项定义一行 | `number \| number[]` | `50` |
| footer-height | 底部栏高度，大于 `0` 时渲染 | `number` | `0` |
| row-height | 固定数据行和固定高度模式正文的行高 | `number \| (({ rowData, rowIndex }) => number)` | `50` |
| estimated-row-height | 正文估计行高，传入有限正数启用内容测量 | `number` | — |
| row-key | 行唯一键字段名或取键函数 | `string \| ((row: object) => TableV2Key)` | `id` |
| expanded-row-keys | 受控展开行键 | `TableV2Key[]` | — |
| default-expanded-row-keys | 非受控的初始展开行键 | `TableV2Key[]` | `[]` |
| expand-column-key | 树形开关所在列，显式设置后启用树形展开 | `TableV2Key` | — |
| children-key | 子节点字段名 | `string` | `children` |
| sort-by | 受控排序指示，不排序数据 | `TableV2SortBy` | — |
| sort-state | 受控排序指示映射，优先于 `sortBy` | `TableV2SortState` | — |
| filter | 根行过滤函数 | `(rowData: object) => boolean` | — |
| row-event-handlers | 行事件处理器 | `TableV2RowEventHandlers` | — |
| overscan | 兼容预渲染行数，未传 cache 时使用 | `number` | — |
| cache | 预渲染行数，优先于 `overscan`；两者未传时使用 `2` | `number` | `2` |
| header-class | 表头行类名 | `string \| ((params: TableV2HeaderParams) => string)` | — |
| row-class | 正文及固定行类名 | `string \| ((params: TableV2RowParams) => string)` | — |
| header-props | 表头行附加属性 | `TableV2ElementProps<TableV2HeaderParams>` | — |
| header-cell-props | 表头单元格附加属性 | `TableV2ElementProps<TableV2HeaderCellParams>` | — |
| row-props | 正文及固定行附加属性 | `TableV2ElementProps<TableV2RowParams>` | — |
| cell-props | 正文及固定行单元格附加属性 | `TableV2ElementProps<TableV2CellParams>` | — |
| use-is-scrolling | 向单元格渲染器和插槽提供滚动状态 | `boolean` | `false` |
| empty-text | 空态文字，省略时使用当前语言；显式文案和空字符串优先 | `string` | 英文 `No Data`，随语言切换 |
| fixed | 是否按列 width 固定宽度布局 | `boolean` | `false` |
| fixed-columns | 自动固定的列数，列级 `fixed` 声明优先 | `number` | `0` |
| fixed-columns-mode | 自动固定方向 | `'left' \| 'right'` | `left` |

`TableV2Key` 为 `string`、`number` 或 `symbol`。附加属性接受对象或返回对象的函数，可传 `class`、`style`、DOM 属性及监听器，表格维护布局样式和 ARIA 角色。行事件处理器支持 `onClick`、`onDblclick`、`onContextmenu`、`onMouseenter` 和 `onMouseleave`，参数为 `{ event, rowData, rowIndex, rowKey }`。

### 回调作用域

| 类型 | 字段 |
| --- | --- |
| `TableV2HeaderParams` | `{ columns, headerIndex }` |
| `TableV2HeaderCellParams` | `{ columns, column, columnIndex, headerIndex }` |
| `TableV2RowParams` | `{ columns, rowData, rowIndex }` |
| `TableV2DataGetterParams` | `{ columns, column, columnIndex, rowData, rowIndex }` |
| `TableV2CellParams` | 取值器参数及 `cellData` |
| `TableV2HeaderCellRendererParams` | 表头单元格参数及 `class`、`style`、`sortBy`、`sortState` |
| `TableV2CellRendererParams` | 单元格参数及 `class`、`isScrolling` |

### 事件

| 事件 | 说明 | 参数 |
| --- | --- | --- |
| column-sort | 表头交互排序变化 | `TableV2SortParams`：`{ column, key, order }`，方向为 `asc` / `desc` |
| update:expandedRowKeys | 请求更新展开行键 | `keys: TableV2Key[]` |
| row-expand | 单个树节点的展开操作 | `{ expanded, rowData, rowIndex, rowKey }` |
| expanded-rows-change | 展开行键变化 | `keys: TableV2Key[]` |
| expanded-row-data-change | 展开的根行与行键 | `rows: object[]`、`keys: TableV2Key[]` |
| scroll | 滚动 | `{ scrollLeft, scrollTop }` |
| rows-rendered | 正文渲染区间变化，可见及缓存区间均包含起止索引 | `{ rowCacheStart, rowCacheEnd, rowVisibleStart, rowVisibleEnd }` |
| end-reached | 向下滚至底部 | `remainDistance: number`，距底部的像素 |

### 插槽

| 名称 | 说明 | 参数 |
| --- | --- | --- |
| row | 自定义正文及固定数据行，可重新组合单元格 | `TableV2RowSlotParams`：`{ cells, columns, rowData, rowIndex, style, depth, isScrolling }` |
| header | 自定义每一行表头，可重新组合表头单元格 | `{ cells, columns, headerIndex }` |
| header-cell | 自定义表头单元格 | `TableV2HeaderCellRendererParams` |
| cell | 自定义正文与固定数据单元格 | `TableV2CellRendererParams` |
| empty | 正文与固定数据均为空时显示 | — |
| footer | 底部栏内容，配合 `footerHeight` | — |
| overlay | 覆盖表格，可与数据和空态同时显示 | — |

### 实例方法

| 方法 | 说明 | 返回值 |
| --- | --- | --- |
| scrollTo(options) | `{ scrollLeft?, scrollTop? }`，兼容 `{ left?, top? }`，正式坐标优先 | `void` |
| scrollToLeft(scrollLeft) | 设置横向坐标 | `void` |
| scrollToTop(scrollTop) | 设置纵向坐标 | `void` |
| scrollToRow(index, strategy?) | 按正文的从零开始索引滚动，策略为 `auto`、`smart`、`start`、`center` 或 `end`，默认 `auto` | `void` |

`smart` 对邻近的目标行采用最小滚动距离，对远处的目标行采用 `center`。居中基于正文可用视口，靠近首尾时停在最近的可滚动位置。固定行使用负索引，正文区间和滚动定位都从正文的第 `0` 行计算。

### TableV2Column 列定义

| 字段 | 说明 | 类型 |
| --- | --- | --- |
| key | 列标识，默认使用 `dataKey` 或列索引 | `TableV2Key` |
| dataKey | 字段键或路径 | `TableV2Key` |
| title | 表头文字 | `string` |
| width | 必填，列宽 px | `number` |
| align | 对齐方式 | `left` / `center` / `right` |
| hidden | 隐藏列，不占宽度和可见列索引 | `boolean` |
| class | 正文单元格类名 | `string \| ((params: TableV2CellParams) => string)` |
| headerClass | 表头单元格类名 | `string \| ((params: TableV2HeaderCellParams) => string)` |
| style | 表头及正文单元格样式 | `CSSProperties` |
| minWidth / maxWidth | 弹性列宽边界，仅表格 fixed=false 时的普通列有效 | `number` |
| flexGrow / flexShrink | 弹性伸缩比例，默认 0 / 1，仅表格 fixed=false 时的普通列有效 | `number` |
| sortable | 是否可排序 | `boolean` |
| fixed | 固定列，`true` 等价于 `left` | `boolean` / `left` / `right` |
| dataGetter | 自定义取值 | `(params: TableV2DataGetterParams) => unknown` |
| cellRenderer | 自定义单元格 | `(params: TableV2CellRendererParams) => VNode` |
| headerCellRenderer | 自定义表头单元格 | `(params: TableV2HeaderCellRendererParams) => VNode` |

`TableV2` 和表格公共类型均可从 `cool-design/table-v2` 或 `cool-design` 导入。

### 尺寸和滚动条

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| max-height | 最大高度，设置后按内容收缩并受此上限限制 | `number` | — |
| indent-size | 树形数据每层缩进像素 | `number` | `12` |
| h-scrollbar-size | 横向滚动条厚度 | `number` | `6` |
| v-scrollbar-size | 纵向滚动条厚度 | `number` | `6` |
| scrollbar-always-on | 始终显示滚动条 | `boolean` | `false` |
