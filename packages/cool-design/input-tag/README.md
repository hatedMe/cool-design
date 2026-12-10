# InputTag 标签输入框

### 介绍

以标签形式录入内容：回车（或自定义按键、分隔符）把输入框内容收为标签，支持删除、拖拽排序、折叠与清空。

## 基础用法

`v-model` 绑定标签数组，输入后按 `trigger` 指定的按键（默认 `Enter`）收为标签；退格可删除末尾标签。输入法组字期间，确认候选词的 `Enter` 不添加标签；组合结束后可再次按键添加。

```vue
<InputTag v-model="tags" placeholder="输入后回车" />
```

`trigger` 支持 `Enter` / `Space`；`delimiter` 传字面量字符串或正则，出现分隔符时将全部非空分段收为标签；多段粘贴会替换当前选区后分段，并遵守 `max`；`max` 限制标签数量；`draggable` 拖拽排序；`collapse-tags` 折叠展示（`max-collapse-tags` 控制展示个数、`collapse-tags-tooltip` 悬浮提示全部）；`save-on-blur` 失焦时保存输入。

## API

### 属性

| 参数                  | 说明                                       | 类型                  | 默认值   |
| --------------------- | ------------------------------------------ | --------------------- | -------- |
| `model-value`          | 标签数组（`v-model`）                      | `string[]`            | —        |
| `max`                 | 可添加的最大标签数                         | `number`              | —        |
| `tag-type`             | 标签类型：`primary` / `success` / `info` / `warning` / `danger` | `string` | `info` |
| `tag-effect`           | 标签效果：`light` / `dark` / `plain`       | `string`              | `light`  |
| `trigger`             | 收为标签的按键：`Enter` / `Space`          | `string`              | `Enter`  |
| `delimiter`           | 分隔符（字符串或正则），匹配即收为标签     | `string` / `RegExp`   | —        |
| `draggable`           | 标签可拖拽排序                             | `boolean`             | `false`  |
| `size`                | 尺寸：`small` / `default` / `large`        | `string`              | 继承 FormItem、Form 或 ConfigProvider |
| `collapse-tags`        | 折叠标签                                   | `boolean`             | `false`  |
| `effect` | 折叠提示主题，内置 `light` 和 `dark` | `string` | `light` |
| `collapse-tags-tooltip` | 折叠文本悬浮显示隐藏的标签                   | `boolean`             | `false`  |
| `max-collapse-tags`     | 折叠时展示的标签数                         | `number`              | `1`      |
| `save-on-blur`          | 失焦时保存输入内容为标签                   | `boolean`             | `true`   |
| `clearable`           | 显示清空按钮                               | `boolean`             | `false`  |
| `clear-icon`           | 自定义清空图标                             | `string` / `Component` | —       |
| `disabled`            | 禁用                                       | `boolean`             | `false`  |
| `validate-event`       | 值变化时触发表单校验                       | `boolean`             | `true`   |
| `readonly`            | 只读                                       | `boolean`             | `false`  |
| `autofocus`           | 自动聚焦                                   | `boolean`             | `false`  |
| `id` / `tabindex` / `maxlength` / `minlength` / `placeholder` / `autocomplete` | 同原生 input | — | `autocomplete` 默认 `off` |

### 事件

| 事件名              | 说明                     | 回调参数              |
| ------------------- | ------------------------ | --------------------- |
| `update:modelValue` | 标签数组变化             | `values: string[]`    |
| `change`            | 标签数组变化             | `values: string[]`    |
| `input`             | 输入框内容变化           | `value: string`       |
| `add-tag`           | 新增标签；分隔符产生多个标签时一次传入数组 | `value: string \| string[]` |
| `remove-tag`        | 移除标签                 | `value: string`       |
| `drag-tag`          | 拖拽移动标签             | `value: string`       |
| `focus` / `blur`    | 聚焦 / 失焦              | `event: FocusEvent`   |
| `clear`             | 点击清空                 | —                     |

### 插槽

| 名称      | 说明                                     |
| --------- | ---------------------------------------- |
| `tag`     | 自定义标签内容，作用域 `{ value }`       |
| `prefix`  | 输入区前置内容                           |
| `suffix`  | 输入区后置内容                           |

### 实例方法

| 方法      | 说明         |
| --------- | ------------ |
| `focus()` | 聚焦输入框   |
| `blur()`  | 取消聚焦     |

`tagEffect` 控制标签本身的主题。`tag({ value, index })` 在可见标签和提示内接收原数组索引。
