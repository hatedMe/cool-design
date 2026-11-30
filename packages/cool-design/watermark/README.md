# Watermark 水印

### 介绍

为内容区域添加重复文字或图片水印。

## 基础用法

使用 `content` 设置水印文字，数组中的每项会逐行绘制。使用 `font` 调整水印文字的字号、字体、字重和颜色。

使用 `image` 设置图片地址或 Base64 图片，优先于 `content`。图片默认大小为 `120px × 64px`，可通过 `width` / `height` 调整；加载失败时回退到文字水印。跨域图片需允许匿名跨域加载。

```vue
<Watermark image="/logo.png" content="Megane UI" :width="120" :height="64">
  <div>受保护内容</div>
</Watermark>
```

## API

### 属性

| 参数      | 说明                             | 类型                    | 默认值            |
| --------- | -------------------------------- | ----------------------- | ----------------- |
| `content` | 水印文字，数组时逐行绘制         | `string \| string[]`    | `''`              |
| `image` | 图片地址，优先于文字，支持 Base64 | `string` | — |
| `font`    | 字体设置，见下表                 | `WatermarkFont`         | —                 |
| `color`   | 水印颜色，可被 `font.color` 覆盖 | `string`                | `rgba(0,0,0,.15)` |
| `rotate`  | 水印旋转角度                     | `number`                | `-22`             |
| `gap`     | 水印间距 `[水平, 垂直]`          | `[number, number]`      | `[100, 100]`      |
| `offset`  | 内容相对容器左上角的偏移 `[水平, 垂直]`  | `[number, number]`      | `gap / 2`          |
| `width`   | 水印内容宽度，平铺时另加水平 gap | `number`                | —                 |
| `height`  | 水印内容高度，平铺时另加垂直 gap | `number`                | —                 |
| `z-index`  | 水印层级                         | `number`                | `9`               |

水印层样式或类名被外部改动、节点被移除时会自动恢复，防止页面水印被轻易去除。

### WatermarkFont 字体

| 字段        | 说明                            | 类型               | 默认值     |
| ----------- | ------------------------------- | ------------------ | ---------- |
| `color`     | 字体颜色，优先于 `color` 属性   | `string`           | —          |
| `fontSize`  | 字体大小                        | `string \| number` | `16`       |
| `fontFamily` | 字体                           | `string`           | `sans-serif` |
| `fontWeight` | 字重                           | `string \| number` | `normal`   |
| `fontStyle` | 字体样式                        | `string`           | `normal`   |

### 插槽

| 名称      | 说明               |
| --------- | ------------------ |
| `default` | 被水印覆盖的内容   |

### 事件

无自定义事件。
