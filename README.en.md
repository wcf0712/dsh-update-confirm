# dsh-update-confirm

**A safer update experience for DeepSeek Harness Desktop.**

English | [简体中文](./README.md)

[![GitHub release](https://img.shields.io/github/v/release/wcf0712/dsh-update-confirm?label=release)](https://github.com/wcf0712/dsh-update-confirm/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)

> Unofficial plugin. It does not modify DSH installation files or take over the download/install flow.

## Why this plugin exists

- **The target version is visible:** the update badge shows `新版本 0.3.0-rc.2` or `Update 0.3.0-rc.2`.
- **A deliberate confirmation step:** clicking the update badge first shows the target version and a plugin compatibility warning. Canceling, pressing Esc, or clicking the backdrop never starts the download.
- **The native updater stays in charge:** after confirmation, DSH Desktop's own update flow downloads and installs the update. This plugin does not implement a second updater.

## Demo

![Update confirmation demo](docs/screenshots/demo-zh.gif)

> An ~8-second demo cropped from an actual DSH Desktop `0.2.2-rc.5` screen recording. Only the update badge and confirmation dialog are shown; unrelated UI is hidden. The pending version shown in the recording is `0.3.0-rc.3`.

## Screenshots

<img src="docs/screenshots/badge-zh.png" width="320" alt="Update badge showing: 新版本 0.3.0-rc.2">
<img src="docs/screenshots/confirm-zh.png" width="720" alt="Confirmation dialog: 确认升级到 0.3.0-rc.2 吗？">

> Real screenshots from the Chinese interface. Only the update badge and confirmation dialog are shown; other session, account, and workspace information has been cropped or removed.

## Download and installation

**This package is not published on npm yet.** Install it from a GitHub Release ZIP or directly from source.

### 1. Download the release ZIP (recommended)

1. Open [Releases](https://github.com/wcf0712/dsh-update-confirm/releases/latest), download the latest `dsh-update-confirm-<version>.zip`, and extract it.
2. In DSH Desktop, open the plugin manager (**Plugins → Add plugin**; the label may vary by DSH version).
3. Select the extracted folder that contains `package.json`.
4. Refresh or restart DSH Desktop.

> The native update badge is only shown when DSH reports an available update. If DSH is already up to date, you will not see it.

### 2. Install from source

```bash
git clone https://github.com/wcf0712/dsh-update-confirm.git
```

Then choose that folder in the DSH Desktop plugin manager.

## Usage

1. Install and enable the plugin, then refresh or restart DSH Desktop.
2. When DSH reports an available update, the update badge shows the target version (for example, `新版本 0.3.0-rc.2` or `Update 0.3.0-rc.2`).
3. Click the update badge to open the "Upgrade to {version}?" confirmation dialog with the target version and the plugin compatibility warning.
4. Click "Confirm upgrade" to let DSH's native updater download and install the update. "Cancel", pressing Esc, or clicking the backdrop does not start the download.
5. If DSH is already up to date, the update badge will not appear; that is expected.

## How it works

- The renderer reads the live update state through `window.dshDesktop.updates.status()` and listens for version changes through `subscribe()`.
- A capture-phase click listener watches update-badge clicks. When the state is `available` with a valid version, it shows a confirmation dialog. Canceling, pressing Esc, or clicking the backdrop never calls the update function.
- Confirming re-checks the live state and version. Only when the update is still available does it replay a click on the native badge, letting DSH's own updater start the download.
- For other known states (for example, the `ready` install-confirmation stage), the click is handed back to the native control. Unknown or failed status reads show an error and do not start a download.
- The target version is painted onto the badge after it is read and restored after React re-renders.
- The host entry is empty; all logic lives in the client. If the update bridge or a matching badge is unavailable, the plugin stays inert.

## Compatibility

| DSH Desktop | Windows | macOS | Linux |
|---|---|---|---|
| `0.2.2-rc.5` | Runtime-tested (Chinese UI) | Not tested | Not tested |
| `0.3.0-rc.2` | Source-checked only, not runtime-tested | Not tested | Not tested |

- Runtime validation used DSH Desktop `0.2.2-rc.5` on Windows; the screenshots come from that version.
- The English badge label `Update` was checked against the official `0.2.2-rc.5` and `0.3.0-rc.2` sources and exercised with the real client bundle in a simulated DOM. It has not been manually click-tested in the real English desktop interface yet.
- Because `Update` is a generic label, the plugin only treats it as the update badge when it sits next to the `Settings` / `设置` trigger.
- The plugin declares no `engines.dsh` range and does not block on a hard version check. If a future DSH changes the update bridge, settings layout, or badge label, the plugin stays silent and DSH falls back to its native behavior.

## Privacy & security

- No network requests, no data collection, and no uploads.
- It only reads the local DSH update bridge state and the visible badge text, then shows a local confirmation dialog.
- It does not modify DSH installation files or call download/install APIs directly. The DSH updater performs the download after confirmation.
- Browser console logs use the `[update-confirm]` prefix and record only states such as armed, prompt, delegated, confirmed, canceled, and error. They contain no credentials or conversation content.

## Known limitations

- This is a UI confirmation layer, not a security boundary. If the plugin is disabled, fails to load, or errors, DSH falls back to its native direct-download behavior.
- It does not switch update channels, select versions, or downgrade; it only handles the available update supplied by the current channel.
- Only the Chinese `新版本` and English `Update` labels are recognized. Other languages or changed update UI structures are ignored.
- If the client module does not load, neither version display nor confirmation works.
- The install-stage confirmation remains owned by DSH's native update flow.

## Uninstall / rollback

Disable or remove `dsh-update-confirm` in the plugin manager, then refresh or restart DSH Desktop. DSH returns to its native update badge and click behavior. The plugin does not modify DSH installation files, so there is nothing else to clean up.

## Feedback

- Found a bug or have an idea? [Open an issue](https://github.com/wcf0712/dsh-update-confirm/issues/new/choose).
- For bug reports, include the DSH Desktop version, operating system, and interface language. Remove personal information from screenshots and logs.
- If this plugin is useful to you, a star or a recommendation to another DSH user helps.

## License

MIT License. See [LICENSE](./LICENSE).

Copyright (c) 2026 wcf0712.

Changelog: [CHANGELOG.md](./CHANGELOG.md). Chinese documentation: [README.md](./README.md).
