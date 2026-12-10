<p align="center">

![](logo.png)

</p>

<h1 align="center">
  An cool-design for Vue
</h1>

<p align="center">
    <img src="https://img.shields.io/npm/dm/cool-design.svg?style=flat-square" />
    <img src="https://img.shields.io/npm/v/cool-design.svg?style=flat-square" />
    <img src="https://img.shields.io/badge/license-MIT-blue.svg?style=flat-square" />
</p>

<p align="center">
An enterprise-class UI components based on Cool Design and Vue.
</p>

### Features

- A set of high-quality Vue components out of the box.
- Multiple components
- Cool design system

### Components

组件目录由文档站统一维护。运行 `npm run dev:docs` 后打开组件目录；导入路径和使用方式见[快速上手](doc/markdown/guide/quickstart.md)，破坏性变更见 [CHANGELOG.md](./CHANGELOG.md)。

### Browsers

Modern browsers, no IE support (Vue 3 requirement).

## 兼容导入

根入口支持 `ElButton`、`ElInput`、`ElSelect`、`ElOption` 等组件别名。全量或单独安装组件后，模板可以使用对应的 `el-*` 标签，原来的 `i-*`、`I*` 和具名导入仍可使用。

`ElMessage`、`ElNotification`、`ElMessageBox` 和 `ElLoading` 提供函数式服务。声明式通知使用 `Notification` 或 `<i-notification>`，声明式消息框使用 `MessageBox` 或 `<i-message-box>`。安装 `ElMessageBox` 后可使用 `$messageBox`、`$msgbox`、`$alert`、`$confirm`、`$prompt`。Loading 支持 `ElLoading.service`、`ElLoadingService` 与 `v-loading`。
