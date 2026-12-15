# dsh-update-confirm

面向 DSH Desktop 的轻量更新提示插件：在更新徽标上显示目标版本号（中文界面为“新版本”，英文界面为 `Update`），并在开始下载前要求确认，避免误点直接更新。

> 非 DeepSeek 官方插件。它依赖 DSH Desktop 的桌面更新桥和设置页界面，不修改 DSH 安装文件。

## 简介

这个插件只处理“更新提示”这一小段体验：

- 在更新徽标上直接显示目标版本，例如 `新版本 0.3.0-rc.2` 或 `Update 0.3.0-rc.2`；
- 点击徽标时先弹出确认框，明确写出目标版本和插件兼容性风险；
- 取消、Esc 或点击遮罩都不会开始下载；确认后才进入 DSH 自己的更新流程。

原先单独安装的版本号显示插件功能已经合并到这里；启用本插件后不需要再挂载旧的版本号显示插件。

## 界面预览

> 下面是根据当前版本的样式和文案重绘的预览图，用来说明效果；**不是从 DSH 桌面窗口截取的实机截图**。

![更新徽标（中文）](docs/screenshots/badge-zh.png)

![确认升级弹窗（中文）](docs/screenshots/confirm-zh.png)

![Update badge (English)](docs/screenshots/badge-en.png)

![Confirmation dialog (English)](docs/screenshots/confirm-en.png)

## 功能

- **目标版本号**：在更新可用时，把徽标文字改为 `<原标签> <目标版本>`（中文为 `新版本 <版本>`，英文为 `Update <版本>`），并在 React 重渲染后自动补回。
- **下载前确认**：点击更新徽标（中文界面为“新版本”，英文界面为 `Update`）时，先在捕获阶段拦下点击，再读取 `updates.status()` 的实时状态：
  - 状态为 `available`（没有配置错误、版本合法）时，弹出确认框；
  - 取消、Esc 或点击遮罩都不会调用任何更新接口；
  - 确认时再检查一次实时状态，仍为 `available` 且版本未变后，重新触发原生徽标点击，由 DSH 自己的更新流程调用 `window.dshDesktop.updates.open()`；
  - 状态读取失败、超时或未知时，弹出错误框，不会开始下载；
  - 已经是 `ready` 等非 `available` 状态时，把点击交回原生控件，`ready` 的安装确认仍由 DSH 负责。
- 不改 `app.asar`、不改更新渠道、不直接调用下载/安装 API。Web GUI 和没有桌面更新桥的环境不启用。

## 隐私

- 插件自身不发起网络请求，不收集、不上传任何数据。
- 它只读取 DSH 桌面更新桥返回的更新状态和窗口中的徽标文字，在本机弹出确认框。
- 用户确认后，由 DSH 自带更新器执行原有的下载流程。
- 运行日志只输出到浏览器控制台（`[update-confirm]` 前缀），不写入本地文件。

## 安装

作为普通 DSH bundle 安装到 `desktop` profile：

1. 在 Plugin Manager 中选择“安装本地插件”，指向本目录；
2. 或由 DSH 工具执行 `install_bundle`（目标为本目录的绝对路径）。

安装或更新客户端模块后，刷新或重启桌面端。

## 卸载 / 回退

在 Plugin Manager 中禁用或移除 `dsh-update-confirm`，然后刷新或重启 DSH。移除后恢复 DSH 的原生更新流程和原生徽标文字。

## 更新渠道与版本限制

- 更新渠道（正式版 / 开发版等）由 DSH 自带设置管理；本插件不提供渠道切换或具体版本号列表。
- 0.2.2-rc.5 与 0.3.0-rc.2 的更新器均固定 `allowDowngrade=false`，桌面更新桥也没有“下载指定版本”的接口。本插件只显示当前渠道 feed 已提供的目标版本并发起确认，不伪造版本、不改渠道，也不能降级到历史版本。

## 已知边界

- 徽标识别支持中文 `新版本` 和英文 `Update`（以及本插件追加的版本后缀）；其他界面语言、徽标文案或更新入口结构变化时，插件会保持不介入。
- 这是 UI 层确认，不是更新器自身的安全门；插件被停用、加载失败或报错时，DSH 会回到原生直接下载行为。
- 版本号显示和确认逻辑来自同一个客户端模块；如果这个客户端模块没有加载，两个功能都不会生效。
- 运行日志写到浏览器控制台：`[update-confirm]` 前缀，记录 armed / prompt / delegated / confirmed / canceled / error，不写凭据或正文。

## 兼容性

- 运行验证：DSH Desktop `0.2.2-rc.5`，Windows。
- `0.3.0-rc.2`：已对照官方 `deepseek-ai/deepseek-harness` 的 `dsh-v0.3.0-rc.2` 源码核对，更新桥、设置页“新版本”按钮结构及中文文案未变；未在 0.3.0 桌面运行时实际点击验证。
- 英文界面：DSH `0.2.2-rc.5` 与 `0.3.0-rc.2` 的源码都把可用更新徽标文案写成 `Update`。插件只在它紧挨设置按钮（`Settings` / `设置`）时视为更新徽标，避免把其他 `Update` 按钮误判成更新入口。
- 插件不声明 `engines.dsh` 版本范围，也不按版本号硬拦截，只依赖运行时存在的更新桥和中文/英文更新徽标。未来版本如果改了这些位置或接口，插件不会显示、不会拦截，也不会抛出未处理异常，DSH 回到原生行为。

## License

MIT License. See [LICENSE](./LICENSE).

Copyright (c) 2026 wcf0712.

版本记录见 [CHANGELOG.md](./CHANGELOG.md)。

## English summary

Shows the pending desktop update version on the update badge and requires explicit confirmation before starting the download. Supports the Chinese (`新版本`) and English (`Update`) DSH Desktop labels. It replaces the former version-display plugin. This is an unofficial plugin; it does not provide arbitrary version selection or change update channels. Install the directory as a DSH bundle. Runtime-tested on DSH Desktop 0.2.2-rc.5 for Windows; source-checked against the official dsh-v0.3.0-rc.2 tag. There is no DSH version gate: if a future release changes the update bridge or the badge, the plugin stays inert.
