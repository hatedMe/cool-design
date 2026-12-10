# Mention 提及

### 介绍

在输入框/文本域中输入触发符（默认 `@`）唤起候选列表，选中后插入提及内容。

## 基础用法

输入 `@` 打开候选下拉，继续输入可过滤（也可用 `filter-option` 自定义或设为 `false` 全量展示）；方向键移动、回车/Tab 选中，选中后插入 `触发符 + 值 + split`。`prefix` 支持多触发符（如 `['@', '#']`），`search` 事件携带 `(pattern, prefix)` 便于远程加载（配合 `loading`）。

```vue
<Mention v-model="text" :options="options" placeholder="输入 @ 提及某人" />
```

`type="textarea"` 切换文本域；开启 `whole` 后，在提及末尾的 `split` 之后按退格，默认仅对值匹配候选项的提及整体删除；`check-is-whole` 可自定义匹配判定；`label` 插槽自定义候选展示（作用域 `{ item }`）。

## API

### 属性

| 参数            | 说明                                       | 类型                                   | 默认值   |
| --------------- | ------------------------------------------ | -------------------------------------- | -------- |
| `model-value`    | 输入值（`v-model`）                        | `string`                               | `''`     |
| `options`       | 候选列表                                   | `MentionOption[]`                      | `[]`     |
| `props`         | 字段映射（`value` / `label` / `disabled`） | `MentionOptionProps`                   | —        |
| `prefix`        | 触发符（单字符，支持数组）                 | `string` / `string[]`                  | `'@'`    |
| `split`         | 提及后的分隔字符                           | `string`                               | `' '`    |
| `filter-option`  | 过滤逻辑，`false` 全量展示，缺省按文本包含过滤 | `boolean` / `(pattern, option) => boolean` | `true` |
| `placement`     | 下拉位置                                   | `string`                               | `bottom` |
| `offset`        | 下拉偏移                                   | `number`                               | `0`      |
| `show-arrow`     | 下拉朝输入框一侧显示小箭头，建议配合 `offset ≥ 8` 使用 | `boolean`                  | `false`  |
| `teleported`    | 下拉是否传送到 body                        | `boolean`                              | `true`   |
| `persistent`    | 关闭后是否保留下拉节点                     | `boolean`                              | `false`  |
| `fallback-placements` | 主位置放不下时的候选位置            | `Placement[]`                          | `['top', 'bottom']` |
| `popper-options` | 浮层参数覆盖（`offset` / `placement`）     | `{ offset?: number; placement?: Placement }` | — |
| `effect`        | 下拉主题：`light` / `dark`                 | `string`                               | `light`  |
| `whole`         | 退格整体删除提及                           | `boolean`                              | `false`  |
| `check-is-whole`  | 自定义整体判定                             | `(pattern, prefix) => boolean`         | —        |
| `loading`       | 下拉加载态                                 | `boolean`                              | `false`  |
| `popper-class` / `popper-style` | 下拉自定义类名/样式           | `string` / `object`                    | —        |
| `type`          | 输入形态：`text` / `textarea`              | `string`                               | `text`   |
| `rows`          | 文本域行数                                 | `number`                               | `3`      |
| `placeholder` / `disabled` / `clearable` / `size` | 同常用输入控件        | —                                      | —        |
| `validate-event` | 值变化时触发表单校验                       | `boolean`                              | `true`   |

`MentionOption`：`{ value?: string; label?: string; disabled?: boolean; [key: string]: unknown }`。

### 事件

| 事件名              | 说明                     | 回调参数                       |
| ------------------- | ------------------------ | ------------------------------ |
| `update:modelValue` | 输入值变化               | `value: string`                |
| `change`            | 输入值变化               | `value: string`                |
| `input`             | 输入内容变化             | `value: string`                |
| `search`            | 触发符命中/继续输入       | `pattern: string, prefix: string` |
| `select`            | 选中候选                 | `option: MentionOption`        |
| `whole-remove`      | 整体删除提及及末尾分隔符 | `pattern: string, prefix: string` |
| `focus` / `blur`    | 聚焦 / 失焦              | `event: FocusEvent`            |
| `clear`             | 点击清空                 | —                              |

### 插槽

| 名称      | 说明                                     |
| --------- | ---------------------------------------- |
| `label`   | 自定义候选内容，作用域 `{ item }`        |
| `loading` | 自定义加载态内容                         |
| `header`  | 下拉顶部内容                             |
| `footer`  | 下拉底部内容                             |

### 实例方法

| 名称              | 说明                     |
| ----------------- | ------------------------ |
| `input`           | 输入元素引用             |
| `dropdownVisible` | 下拉是否展开             |

Mention 的尺寸依次取组件、FormItem、Form 和 ConfigProvider。Form 禁用时，已打开的建议面板会关闭，输入和选项提交也会禁用。

实例的 `tooltip` 为实际 `TooltipInstance`，可调用 `updatePopper()`。`input` 仍提供原生 `HTMLInputElement | HTMLTextAreaElement`，可用于读取和设置光标。`select` 的第二个参数为当前匹配的前缀。
