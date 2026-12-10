# DatePicker 日期选择器

## 介绍

DatePicker 用于选择日期、月份、年份、周、多个日期和日期范围，支持格式化、禁用日期、弹层和键盘关闭。

需要在页面内直接显示日期选择界面时，可使用 DatePickerPanel。

## 基础用法

```vue
<DatePicker v-model="date" />
```

## 范围与多选

```vue
<DatePicker v-model="range" type="daterange" range-separator="-" />
<DatePicker v-model="dates" type="dates" />
```

## 格式化与禁用

```vue
<DatePicker v-model="date" value-format="YYYY-MM-DD" format="YYYY/MM/DD" :disabled-date="disabledDate" />
```

未设置 `value-format` 时返回 `Date` 或 `Date[]`；设置 `value-format="x"` / `timestamp` 时返回毫秒时间戳。

`DateModelValue` 为 `string` / `number` / `Date` / `null` 或由这些值组成的数组。

聚焦输入框时触发 `focus` 事件。设为 `:automatic-dropdown="false"` 可关闭聚焦自动展开；点击输入框或调用实例的 `handleOpen()` 仍会打开面板。

## 面板视图与键盘

点击标题年份或月份可切换选择视图，选择后返回日期视图。普通单日、周、单月、单年及无时间范围选择完成后立即提交并关闭；多选和日期时间模式选择时更新绑定值，点击确认或关闭面板时触发 `change`。`show-confirm` 只控制适用模式的确认按钮。

输入框按 `Enter` 关闭面板时同样触发最终 `change`。面板打开期间，父组件回写或清空 `modelValue` 后，高亮、后续选择及最终 `change` 使用当前受控值。

输入框按 `ArrowDown` 进入面板；日期网格支持方向键、`Home` / `End`（周日 / 周六）、`PageUp` / `PageDown`（按相邻月份天数移动），按 `Enter` / `Space` 选定日期。禁用目标保持当前位置。月份、季度和年份视图支持方向键选择。

日期标题、星期、按钮和 `format` 中的月份名称跟随 `ConfigProvider.locale`，默认英文。插槽中的 `cell.dayjs` 也带有当前语言。

```vue
<DatePicker v-model="date">
  <template #default="cell">
    <span :class="{ current: cell.isCurrent }">{{ cell.dayjs.format('DD') }}</span>
  </template>
</DatePicker>
```

快捷项的 `value` 接受 `Date`、`string`、`number` 或这些值的数组。弹出模式直接提交预设值；回调通过 `pick` 提交时按 `value-format` 转换。设置 `:show-footer="false"` 会隐藏弹出模式的快捷按钮。

## API

### 属性

| 参数                | 说明                                                           | 类型                                   | 默认值         |
| ------------------- | -------------------------------------------------------------- | -------------------------------------- | -------------- |
| model-value         | 绑定值                                                         | `string` / `number` / `Date` / `Array<string \| number \| Date> \| null` | — |
| type                | `date` / `dates` / `week` / `month` / `months` / `year` / `years` / `quarter` / `quarters` / `quarterrange` / `datetime` / `daterange` / `datetimerange` / `monthrange` / `yearrange` | `string` | `date` |
| format              | 显示格式：季度默认 `YYYY-[Q]Q`，周类型默认 `YYYY-[第]ww[周]`；`datetime` 面板时间列粒度跟随 format | `string` | 按 type |
| value-format        | 绑定值格式，`x` / `timestamp` 返回毫秒时间戳                   | `string`                               | —              |
| placeholder         | 占位文本                                                       | `string`                               | —              |
| start-placeholder   | 范围开始占位                                                   | `string`                               | —              |
| end-placeholder     | 范围结束占位                                                   | `string`                               | —              |
| range-separator     | 范围分隔符                                                     | `string`                               | `'-'` |
| range               | 是否为范围选择                                                 | `boolean`                              | `false`        |
| disabled-date       | 禁用日期（季度按季度内日期整体判断）                           | `(date: Date) => boolean`             | —              |
| disabled            | 禁用                                                           | `boolean`                              | `false`        |
| readonly            | 只读                                                           | `boolean`                              | `false`        |
| editable            | 是否允许手动输入                                               | `boolean`                              | `true`         |
| clearable           | 是否可清空                                                     | `boolean`                              | `true` |
| size                | 尺寸                                                           | `string`                               | 继承 FormItem、Form 或 ConfigProvider   |
| `shortcuts` | 快捷项。可传 `value` 或返回值的工厂，也可用 `onClick({ attrs, slots, emit })` 并调用 `emit('pick', value)`，其中 `value` 为 `Dayjs` 或 `Dayjs[]` | `DatePickerPanelShortcut[]` | — |
| default-value | 无选中值时面板的初始日期 | `DateModelValue` | `null` |
| default-time         | 选择日期时的初始时间                                           | `string` / `number` / `Date` / `Array<string \| number \| Date>` | — |
| show-confirm        | 在日期时间和多选模式显示确认按钮；选择即更新绑定值，关闭时触发 change | `boolean`                              | `true` |
| show-now             | 是否显示"此刻"按钮                                             | `boolean`                              | `false`        |
| show-footer          | 是否显示底部栏                                                 | `boolean`                              | `true` |
| show-week-number     | 是否显示周数列                                                 | `boolean`                              | `false`        |
| single-panel        | 范围选择使用单面板                                             | `boolean`                              | `false`        |
| unlink-panels       | 范围双面板取消联动                                             | `boolean`                              | `false`        |
| first-day-of-week   | 周起始日，`0` 为周日                                           | `number`                               | `0`            |
| cell-class-name     | 日期单元格自定义类名                                           | `string` / `(date: Date) => string`    | —              |
| empty-values        | 视为空的输入值                                                 | `unknown[]`             | —              |
| value-on-clear      | 清空时的回退值                                                 | `DateModelValue` / `boolean` / `() => unknown` | 继承 ConfigProvider              |
| validate-event      | 值变化时触发表单校验                                           | `boolean`                              | `true`         |
| automatic-dropdown | 聚焦输入框时自动打开；关闭后仍可点击或调用 handleOpen 打开 | `boolean` | `true` |
| prefix-icon         | 前置图标                                                       | `string` / `Component`                 | —              |
| clear-icon          | 清空图标                                                       | `string` / `Component`                 | —              |
| id                  | 原生 id                                                        | `string` / `string[]`                  | —              |
| name                | 原生名称                                                       | `string`                               | —              |
| teleported          | 弹层是否传送到 body                                            | `boolean`                              | `true`         |
| placement           | 弹层位置                                                       | `string`                               | `bottom` |
| popper-class        | 弹层自定义类名                                                 | `string`                               | —              |
| popper-style        | 弹层自定义样式                                                 | `string` / `CSSProperties`             | —              |
| popper-options      | 浮层参数覆盖                                                   | `object`                               | —              |
| fallback-placements | 候选位置                                                       | `string[]`                             | —              |
| arrow-control | 日期时间模式使用箭头选择时间 | `boolean` | `false` |
| disabled-hours / disabled-minutes / disabled-seconds | 日期时间模式不可选时间回调 | `(...args: number[]) => number[]` | — |

范围选择已定起点、未定终点时，鼠标悬停的日期区间会实时预览高亮。

### 事件

| 事件名            | 说明               | 回调参数                                   |
| ----------------- | ------------------ | ------------------------------------------ |
| update:modelValue | 绑定值变化         | `value`                                    |
| change            | 值确认变化         | `value`                                    |
| focus             | 聚焦               | `event: FocusEvent`                        |
| blur              | 失焦               | `event: FocusEvent`                        |
| clear             | 点击清空           | —                                          |
| visible-change    | 弹层显隐变化       | `visible: boolean`                         |
| calendar-change    | 范围起止选择变化   | `values`                                   |
| panel-change      | 面板年月切换       | `date: Date, type: string`                 |

### 插槽

| 名称     | 说明               | 作用域              |
| -------- | ------------------ | ------------------- |
| default | 自定义日期单元格 | `cell: DatePickerPanelCell`，含 `date`、`dayjs`、`text`、`isCurrent`、`isSelected`、`type`、范围状态等 |
| `prev-month` / `next-month` | 自定义上一月 / 下一月图标 | — |
| `prev-year` / `next-year` | 自定义上一年 / 下一年图标 | — |

### 实例方法

| 方法                    | 说明         |
| ----------------------- | ------------ |
| `focus()`               | 聚焦输入框   |
| `blur()`                | 取消聚焦     |
| `handleOpen()`           | 手动打开面板 |
| `handleClose()`          | 手动关闭面板 |

## 面板视图与键盘

点击标题年份或月份可切换选择视图，选择后返回日期视图。普通单日、周、单月、单年及无时间范围选择完成后立即提交并关闭；多选和日期时间模式选择时更新绑定值，点击确认或关闭面板时触发 `change`。`show-confirm` 只控制适用模式的确认按钮。

输入框按 `ArrowDown` 进入面板；日期网格支持方向键、`Home` / `End`（周日 / 周六）、`PageUp` / `PageDown`（按相邻月份天数移动），按 `Enter` / `Space` 选定日期。禁用目标保持当前位置。月份、季度和年份视图支持方向键选择。

日期标题、星期、按钮和 `format` 中的月份名称跟随 `ConfigProvider.locale`，默认英文。插槽中的 `cell.dayjs` 也带有当前语言。

```vue
<DatePicker v-model="date">
  <template #default="cell">
    <span :class="{ current: cell.isCurrent }">{{ cell.dayjs.format('DD') }}</span>
  </template>
</DatePicker>
```

## API 支持状态

已支持全部列出的类型、`format`、`value-format`、`disabled-date`、`shortcuts`、`default-time`、`show-confirm`（项目扩展）、`empty-values`、`value-on-clear`、`validate-event` 与基础浮层配置。部分支持完整 Day.js token、高级键盘导航与 ARIA。

`TimeSelect` 和 `selectableRange` 不属于本组件范围。

清空值默认是 `null`，适用于单值、范围和多选。旧代码若依赖 `[]` 或 `[null, null]`，可用 `value-on-clear` 显式配置。清空工厂只在执行清空时调用一次，可以返回 `undefined`。
依赖数组模型自动识别范围的页面，可显式设置 `range` 或范围 `type`，使清空后继续显示两个输入框。
