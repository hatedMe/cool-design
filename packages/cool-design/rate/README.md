# Rate 评分

### 介绍

评分组件用于展示和选择 0 到最大值之间的评分，支持整数、半星、辅助文字、分数、颜色和自定义图标。

## 基础用法

示例中的 `Rate` 需要从 `cool-design/rate` 显式导入：

```ts
import Rate from 'cool-design/rate';
```

```vue
<Rate v-model="value" />
```

## 半星、尺寸与禁用

```vue
<Rate v-model="value" allow-half />
<Rate :model-value="3" size="large" />
<Rate :model-value="4" disabled />
```

## 辅助文字和分数

```vue
<Rate v-model="value" show-text :texts="['很差', '较差', '一般', '较好', '很好']" />
<Rate v-model="value" show-score score-template="{value} 分" />
```

同时设置 `showText` 和 `showScore` 时优先显示分数。

## 自定义图标与颜色

```vue
<Rate :model-value="3" :icons="['icon-collection_fill', 'icon-browse_fill', 'icon-coupons_fill']" />
<Rate :model-value="4" :colors="['#f56c6c', '#e6a23c', '#67c23a']" />
```

`icons` 和 `colors` 支持三元素数组或按阈值分段的对象；数组的低分段包含 `low-threshold`，中间段不包含 `high-threshold`。对象值 `{ value, excluded: true }` 表示分段匹配使用 `< 阈值`（仅排除阈值本身，不跳过整段），也兼容旧式 `excluded` 评分数组。

## 只读与清零

设置 `disabled` 可只读展示并禁止鼠标和键盘交互。Form 禁用时，Rate 也会禁用。设置 `clearable` 后再次点击当前评分可以清零。

## API

### 属性

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| model-value | 当前评分 | `number` | `0` |
| max | 最大评分 | `number` | `5` |
| size | 尺寸 | `RateSize`（`large` / `default` / `small`） | `default` |
| disabled | 禁用交互 | `boolean` | `false` |
| allow-half | 允许半星 | `boolean` | `false` |
| low-threshold | 低分阈值 | `number` | `2` |
| high-threshold | 高分阈值 | `number` | `4` |
| colors | 评分颜色 | `string` / `string[]` / `RateThresholdMap<string>` | — |
| void-color | 空评分颜色 | `string` | — |
| disabled-void-color | 禁用时空评分颜色 | `string` | — |
| icons | 评分图标 | `RateIconMap` | `icon-collection_fill` |
| void-icon | 空评分图标 | `RateIcon` | `icon-collection_fill` |
| disabled-void-icon | 禁用时空评分图标 | `RateIcon` | `icon-browse_fill` |
| show-text | 显示辅助文字 | `boolean` | `false` |
| show-score | 显示分数 | `boolean` | `false` |
| text-color | 文本颜色 | `string` | — |
| texts | 辅助文字列表 | `string[]` | `['极差', '失望', '一般', '满意', '惊喜']` |
| score-template | 分数模板，`{value}` 替换为评分 | `string` | `{value}` |
| clearable | 允许再次点击清零 | `boolean` | `false` |
| id | 根元素 ID | `string` | — |
| aria-label | 无障碍标签 | `string` | — |
| label | 弃用的无障碍标签别名（同时保留 `title`） | `string` | — |

### 事件

| 事件名 | 说明 | 回调参数 |
| --- | --- | --- |
| update:modelValue | 评分更新 | `value: number` |
| change | 评分提交 | `value: number` |

### 暴露方法

| 方法名 | 说明 | 参数 |
| --- | --- | --- |
| setCurrentValue | 设置当前评分并归一化 | `value: number` |
| resetCurrentValue | 恢复当前 `modelValue`（受控值） | — |

### 插槽

组件没有默认插槽；图标通过 `icons`、`voidIcon` 和 `disabledVoidIcon` 传入字符串或 Vue 组件。
