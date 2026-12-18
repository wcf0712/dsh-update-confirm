# dsh-update-confirm

**为 DeepSeek Harness Desktop 的更新入口加上版本号和确认步骤。**

[简体中文](./README.md) | [English](./README.en.md)

[![GitHub release](https://img.shields.io/github/v/release/wcf0712/dsh-update-confirm?label=release)](https://github.com/wcf0712/dsh-update-confirm/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)

> 非 DeepSeek 官方插件。它不修改 DSH 安装文件，也不接管下载和安装流程。

## 为什么需要它

- **目标版本直接可见**：更新徽标显示 `新版本 0.3.0-rc.2` 或 `Update 0.3.0-rc.2`。
- **下载前多一步确认**：点击更新徽标后先显示目标版本和插件兼容性提醒；取消、按 Esc 或点击遮罩都不会开始下载。
- **继续使用原生更新器**：确认后才由 DSH 自己的更新流程执行下载和安装。插件不实现另一套更新器。

## 演示

![更新确认演示](docs/screenshots/demo-zh.gif)

> 约 8 秒演示，由中文界面实机录屏裁剪而成；只保留更新徽标和确认框，其他界面信息已隐藏。录制时 DSH Desktop 提供的目标版本为 `0.3.0-rc.3`。

## 界面截图

<img src="docs/screenshots/badge-zh.png" width="320" alt="更新徽标显示：新版本 0.3.0-rc.2">
<img src="docs/screenshots/confirm-zh.png" width="720" alt="确认升级弹窗：确认升级到 0.3.0-rc.2 吗？">

> 中文界面实机截图。只保留更新徽标和确认弹窗，其他会话、账号和工作区信息已裁剪或处理。

## 下载与安装

**目前尚未发布到 npm。** 可以通过 Release 压缩包或源码安装。

### 1. 下载 Release 压缩包（推荐）

1. 打开 [Releases](https://github.com/wcf0712/dsh-update-confirm/releases/latest)，下载最新的 `dsh-update-confirm-<version>.zip` 并解压。
2. 打开 DSH Desktop 的插件管理（**Plugins → Add plugin**；中文界面可能显示为“插件管理 → 添加插件/安装本地插件”）。
3. 选择解压后包含 `package.json` 的目录。
4. 刷新或重启 DSH Desktop。

> 安装后，只有当 DSH 当前有可用更新时，原生更新徽标才会出现；已经是最新版时看不到它是正常的。

### 2. 从源码安装

```bash
git clone https://github.com/wcf0712/dsh-update-confirm.git
```

然后在 DSH Desktop 的插件管理中选择这个目录。

## 使用

1. 安装并启用插件后，刷新或重启 DSH Desktop。
2. 当 DSH 检测到可用更新时，更新徽标会显示目标版本（例如“新版本 0.3.0-rc.2”或“Update 0.3.0-rc.2”）。
3. 点击更新徽标，会先弹出“确认升级到 {version} 吗？”对话框，显示目标版本和插件兼容性提醒。
4. 点击“确认升级”后，由 DSH 原生更新器开始下载并安装；点击“取消”、按 Esc 或点击遮罩都不会开始下载。
5. 如果已经是最新版本，看不到更新徽标是正常的。

## 工作原理

- 在渲染进程内通过 `window.dshDesktop.updates.status()` 读取实时更新状态，通过 `subscribe()` 监听版本变化。
- 在捕获阶段监听更新徽标点击：如果状态是 `available` 且版本合法，显示确认框；取消、Esc 或点击遮罩都不会调用更新功能。
- 确认时重新检查实时状态和版本；仍可更新时才重新触发原生徽标点击，由 DSH 原生更新器开始下载。
- 对于其他已知状态（例如 `ready` 的安装确认阶段），把点击交回原生控件；状态未知或读取失败时只显示错误，不开始下载。
- 读取到版本后，把目标版本补到徽标上，并在 React 重渲染后自动恢复。
- 插件 Host 入口为空，实际逻辑全部在客户端；没有更新桥或没有匹配的徽标时保持不介入。

## 兼容性

| DSH Desktop | Windows | macOS | Linux |
|---|---|---|---|
| `0.2.2-rc.5` | 实机验证（中文界面） | 未验证 | 未验证 |
| `0.3.0-rc.2` | 源码核对，未实机验证 | 未验证 | 未验证 |

- 运行验证基于 DSH Desktop `0.2.2-rc.5`、Windows，截图也来自该版本。
- 英文界面标签 `Update` 已对照 `0.2.2-rc.5` 和 `0.3.0-rc.2` 的官方源码，并用真实客户端模块在模拟 DOM 中测试过；尚未在真实英文桌面界面中手动点击验证。
- 英文 `Update` 可能与普通按钮重名，因此插件只在它紧邻 `Settings` / `设置` 更新入口时识别为更新徽标。
- 不声明 `engines.dsh` 版本范围，也不会按版本号进行硬拦截。未来 DSH 如果调整更新桥、设置页结构或徽标文案，插件会保持静默，DSH 回到原生行为。

## 隐私与安全

- 不发起网络请求，不收集或上传数据。
- 只读取本机 DSH 更新桥返回的更新状态和窗口中的徽标文字。
- 不修改 DSH 安装文件，也不直接调用下载/安装 API；确认后由 DSH 自带更新器继续。
- 仅在浏览器控制台以 `[update-confirm]` 前缀记录 armed、prompt、delegated、confirmed、canceled、error 等状态，不记录凭据或会话正文。

## 已知边界

- 这是一层 UI 确认，不是更新器的安全边界。插件被禁用、加载失败或出错时，DSH 会回到原生直接下载行为。
- 不提供更新渠道切换、版本选择或降级能力；只针对当前更新渠道已提供的可用更新。
- 只识别中文 `新版本` 和英文 `Update` 文案；其他界面语言或更新入口结构变化时不会介入。
- 如果客户端模块没有加载，版本显示和确认功能都不会生效。
- 安装阶段的确认仍由 DSH 原生更新流程管理。

## 卸载 / 回退

在插件管理中禁用或移除 `dsh-update-confirm`，然后刷新或重启 DSH Desktop。DSH 会恢复原生更新徽标和点击行为；本插件没有修改 DSH 安装文件，无需手动清理。

## 反馈

- 遇到问题或有改进建议，请[提交 Issue](https://github.com/wcf0712/dsh-update-confirm/issues/new/choose)。
- 提交 Bug 时请附上 DSH Desktop 版本、操作系统和界面语言；截图和日志请去掉个人信息。
- 如果这个插件对你有用，欢迎点一个 Star，或推荐给其他 DSH 用户。

## License

MIT License. See [LICENSE](./LICENSE).

Copyright (c) 2026 wcf0712.

版本记录见 [CHANGELOG.md](./CHANGELOG.md)。English documentation: [README.en.md](./README.en.md).
