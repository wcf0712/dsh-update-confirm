# Changelog

## 0.3.1 - 2026-12-15

- Added support for the English DSH Desktop update badge label (`Update`) in addition to Chinese (`新版本`).
- Restricted the generic English label to the update guard sitting beside DSH's Settings trigger, so unrelated `Update` buttons are not intercepted.
- Added Chinese UI screenshots for the update badge and confirmation dialog to the README.
- Added a complete English README, compatibility matrix, issue templates, and release packaging.
- Published the first GitHub Release with a downloadable plugin ZIP.

## 0.3.0 - 2026-12-15

- First release under the `dsh-update-confirm` name.
- Shows the pending DSH Desktop update version on the "new version" badge.
- Requires confirmation before the download starts; after confirmation, DSH's own update flow continues.
- Keeps the former standalone version-display plugin's functionality.
- Uses capability-based activation with no hard DSH version gate; stays inert if the update bridge or badge is unavailable.
- Source-checked against DSH `0.3.0-rc.2`; runtime-validated on DSH Desktop `0.2.2-rc.5`.
- Added the MIT license, repository metadata, and project scope/privacy documentation.
