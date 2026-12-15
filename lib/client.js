// Browser half of dsh-update-confirm.
// Every click on a desktop update badge is first stopped in the capture
// phase. The plugin asks the Electron bridge for the live update state, shows a
// confirmation only for an available update, and otherwise replays the original
// click so DSH's own update state machine keeps owning busy/error feedback.
window.__ModuleLoader__.load({
  id: 'dsh-update-confirm',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useRef, useState, useSyncExternalStore } = React

    const NS = 'dshUpdateConfirm'
    const VERSION = /^[0-9A-Za-z][0-9A-Za-z.\-+]*$/
    const BADGE_LABELS = [
      { text: '新版本', generic: false },
      { text: 'Update', generic: true },
    ]
    const SETTINGS_TRIGGER_LABELS = new Set(['设置', 'Settings'])
    const KNOWN_PHASES = new Set(['idle', 'checking', 'available', 'downloading', 'verifying', 'installing', 'ready', 'error'])

    const zh = {
      title: '确认升级到 {version} 吗？',
      body: '升级可能导致部分插件不可用，请先确认后再升级。',
      cancel: '取消',
      confirm: '确认升级',
      checking: '正在确认更新状态…',
      errorTitle: '无法检查更新',
      errorBody: '更新状态暂时无法读取，本次不会开始下载。请稍后重试。',
      errorVersion: '无法读取目标版本，本次不会开始下载。请稍后重试。',
      stateCheckFailed: '无法确认更新状态，请稍后重试。',
      stateChanged: '更新状态已变化，请重新点击更新徽标。',
      buttonMissing: '未找到更新入口，请重新点击更新徽标。',
      replayFailed: '无法启动更新流程，请稍后重试。',
      ok: '知道了',
    }
    const en = {
      title: 'Upgrade to {version}?',
      body: 'Some plugins may become unavailable after the upgrade. Please confirm before continuing.',
      cancel: 'Cancel',
      confirm: 'Confirm upgrade',
      checking: 'Checking update status…',
      errorTitle: 'Could not check for updates',
      errorBody: 'The update status is temporarily unavailable. This update will not start. Please try again later.',
      errorVersion: 'The target version could not be read. This update will not start. Please try again later.',
      stateCheckFailed: 'Could not verify the update status. Please try again.',
      stateChanged: 'The update status changed. Click the update badge again.',
      buttonMissing: 'The update button is no longer available. Click the update badge again.',
      replayFailed: 'Could not start the update. Please try again.',
      ok: 'OK',
    }

    const css = `
      .duc-root {
        position: fixed;
        inset: 0;
        z-index: 1000;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: max(24px, var(--dsh-frame-overlay-top, 24px)) 24px;
      }
      .duc-mask {
        position: absolute;
        inset: var(--dsh-frame-chrome-top, 0px) 0 0;
        background: var(--dsw-alias-bg-mask-1);
        backdrop-filter: var(--dsw-mask-blur);
        animation: duc-enter var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease);
      }
      .duc-dialog {
        position: relative;
        z-index: 1;
        box-sizing: border-box;
        width: min(440px, 100%);
        max-height: calc(100dvh - 48px);
        display: flex;
        flex-direction: column;
        gap: 16px;
        padding: 24px;
        overflow-y: auto;
        border-radius: var(--dsw-radius-panel);
        background: var(--dsw-alias-bg-layer-2);
        color: var(--dsw-alias-label-primary);
        box-shadow: var(--dsw-elevation-prominent);
        font-family: var(--dsw-font-family, inherit);
        animation: duc-enter var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease);
      }
      .duc-dialog:focus { outline: none; }
      @keyframes duc-enter { from { opacity: 0; } to { opacity: 1; } }
      @media (prefers-reduced-motion: reduce) {
        .duc-mask, .duc-dialog { animation: none; }
      }
      .duc-title {
        margin: 0;
        color: var(--dsw-alias-label-primary);
        font-size: 16px;
        font-weight: 500;
        line-height: 24px;
      }
      .duc-body {
        margin: 0;
        color: var(--dsw-alias-label-secondary);
        font-size: 14px;
        line-height: 22px;
        overflow-wrap: anywhere;
      }
      .duc-status {
        margin: 0;
        color: var(--dsw-alias-label-tertiary);
        font-size: 13px;
        line-height: 20px;
      }
      .duc-error {
        margin: 0;
        color: var(--dsw-alias-state-error-primary);
        font-size: 13px;
        line-height: 20px;
        overflow-wrap: anywhere;
      }
      .duc-actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 4px;
      }
      .duc-button {
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 72px;
        height: 36px;
        padding: 0 14px;
        border: none;
        border-radius: var(--dsw-radius-md);
        background: transparent;
        color: var(--dsw-alias-label-primary);
        cursor: pointer;
        font-family: inherit;
        font-size: 14px;
        line-height: 22px;
      }
      .duc-button:focus-visible {
        outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
        outline-offset: 2px;
      }
      .duc-button[aria-disabled='true'] {
        cursor: progress;
        opacity: .5;
      }
      .duc-button:disabled {
        cursor: not-allowed;
        opacity: .4;
      }
      .duc-outline {
        border: .5px solid transparent;
        box-shadow: inset 0 0 0 var(--dsh-hairline-width, .5px) var(--dsh-button-outline-color, var(--dsw-alias-border-l3));
      }
      .duc-primary {
        background: var(--dsw-alias-button-primary-fill);
        color: var(--dsw-alias-label-primary-foreground);
      }
      @media (hover: hover) {
        .duc-outline:hover { background: var(--dsw-alias-interactive-bg-hover); }
        .duc-primary:hover { background: var(--dsw-alias-button-primary-hover); }
      }
    `

    /** Small React-compatible snapshot store for the one pending confirmation/error. */
    function createRequestStore() {
      let snapshot = null
      const listeners = new Set()
      return {
        getSnapshot: () => snapshot,
        subscribe(listener) {
          listeners.add(listener)
          return () => listeners.delete(listener)
        },
        set(next) {
          if (Object.is(snapshot, next)) return
          snapshot = next
          for (const listener of [...listeners]) {
            try {
              listener()
            } catch (error) {
              console.error('[update-confirm] store listener failed', error)
            }
          }
        },
      }
    }

    function badgeLabelEntry(label) {
      for (const entry of BADGE_LABELS) {
        if (label === entry.text) return entry
        if (label.startsWith(entry.text + ' ')) {
          const version = label.slice(entry.text.length + 1)
          if (VERSION.test(version)) return entry
        }
      }
      return null
    }

    // DSH uses the generic word "Update" in English. Only treat that label as
    // the badge when it sits beside DSH's Settings trigger; other "Update"
    // buttons elsewhere in the app must keep their native behavior.
    function hasSettingsTrigger(button) {
      const parent = button.parentElement
      if (parent === null) return false
      for (const sibling of parent.children) {
        if (sibling === button || !(sibling instanceof HTMLButtonElement)) continue
        if (sibling.getAttribute('aria-haspopup') !== 'dialog') continue
        const label = (sibling.getAttribute('aria-label') ?? '').trim()
        if (SETTINGS_TRIGGER_LABELS.has(label)) return true
      }
      return false
    }

    function badgeMatchOf(button) {
      if (!(button instanceof HTMLButtonElement)) return null
      const aria = (button.getAttribute('aria-label') ?? '').trim()
      let label = aria
      let entry = badgeLabelEntry(label)
      if (entry === null) {
        label = (button.textContent ?? '').trim()
        entry = badgeLabelEntry(label)
      }
      if (entry === null) return null
      if (entry.generic && !hasSettingsTrigger(button)) return null
      return { label, base: entry.text }
    }

    function badgeLabelOf(button) {
      const match = badgeMatchOf(button)
      return match === null ? null : match.label
    }

    function isBadgeButton(button) {
      if (!(button instanceof HTMLButtonElement)) return false
      if (button.disabled === true || button.getAttribute('aria-disabled') === 'true') return false
      return badgeLabelOf(button) !== null
    }

    function badgeButtonFrom(event) {
      if (!(event.target instanceof Element)) return null
      const button = event.target.closest('button')
      return isBadgeButton(button) ? button : null
    }

    function findBadgeButton() {
      for (const button of document.querySelectorAll('button')) {
        if (isBadgeButton(button)) return button
      }
      return null
    }

    /** Find the native update badge for label painting, even when it is busy. */
    function findDisplayBadge() {
      for (const button of document.querySelectorAll('button')) {
        const match = badgeMatchOf(button)
        if (match !== null) return { button, base: match.base }
      }
      return null
    }

    /** Paint the target version onto the native update badge. */
    function paintBadgeVersion(version) {
      try {
        const found = findDisplayBadge()
        if (found === null) return false
        const { button: badge, base } = found
        const spans = badge.querySelectorAll('span')
        const label = spans.length === 0 ? null : spans[spans.length - 1]
        if (label === null) return false
        const text = base + ' ' + version
        if (label.textContent !== text) label.textContent = text
        if (badge.getAttribute('aria-label') !== text) badge.setAttribute('aria-label', text)
        return true
      } catch (error) {
        // A changed DOM in a newer DSH simply disables the display feature.
        return false
      }
    }

    function findFallbackFocus(button) {
      let node = button.parentElement
      for (let depth = 0; node !== null && depth < 5; depth += 1) {
        const trigger = node.querySelector('button[aria-haspopup="dialog"]')
        if (trigger instanceof HTMLElement && trigger !== button) return trigger
        node = node.parentElement
      }
      return null
    }

    function restoreFocus(opener, fallback) {
      for (const element of [opener, fallback]) {
        if (!(element instanceof HTMLElement)) continue
        if (!element.isConnected || element.getClientRects().length === 0) continue
        if (element instanceof HTMLButtonElement && element.disabled) continue
        element.focus()
        return
      }
    }

    function withTimeout(promise, ms) {
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('update status timed out')), ms)
        Promise.resolve(promise).then((value) => {
          clearTimeout(timer)
          resolve(value)
        }, (error) => {
          clearTimeout(timer)
          reject(error)
        })
      })
    }

    function ModalFrame({ request, title, body, footer, children, busy, onDismiss }) {
      const dialogRef = useRef(null)
      const dismissRef = useRef(onDismiss)
      dismissRef.current = onDismiss

      useEffect(() => {
        const dialog = dialogRef.current
        if (dialog !== null) {
          const first = dialog.querySelector('button:not(:disabled)')
          if (first instanceof HTMLElement) first.focus()
        }

        const onKeyDown = (event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            event.stopImmediatePropagation()
            dismissRef.current()
            return
          }
          if (event.key !== 'Tab') return
          const currentDialog = dialogRef.current
          if (currentDialog === null) return
          const focusable = [...currentDialog.querySelectorAll('button:not(:disabled)')]
          if (focusable.length === 0) {
            event.preventDefault()
            return
          }
          const first = focusable[0]
          const last = focusable[focusable.length - 1]
          const active = document.activeElement
          if (active === currentDialog || !currentDialog.contains(active)) {
            event.preventDefault()
            ;(event.shiftKey ? last : first).focus()
            return
          }
          if (event.shiftKey && active === first) {
            event.preventDefault()
            last.focus()
          } else if (!event.shiftKey && active === last) {
            event.preventDefault()
            first.focus()
          }
        }

        const onFocusIn = (event) => {
          const currentDialog = dialogRef.current
          if (currentDialog === null) return
          if (event.target instanceof Node && currentDialog.contains(event.target)) return
          const first = currentDialog.querySelector('button:not(:disabled)')
          if (first instanceof HTMLElement) first.focus()
        }

        window.addEventListener('keydown', onKeyDown, true)
        document.addEventListener('focusin', onFocusIn)

        const opener = request.opener
        const fallback = request.fallback
        return () => {
          window.removeEventListener('keydown', onKeyDown, true)
          document.removeEventListener('focusin', onFocusIn)
          restoreFocus(opener, fallback)
        }
      }, [request])

      const onMaskClick = useCallback((event) => {
        if (event.target === event.currentTarget) dismissRef.current()
      }, [])

      return h(
        React.Fragment,
        null,
        h('style', null, css),
        h(
          'div',
          { className: 'duc-root' },
          h('div', { className: 'duc-mask', 'aria-hidden': true, onClick: onMaskClick }),
          h(
            'div',
            {
              ref: dialogRef,
              className: 'duc-dialog',
              role: 'dialog',
              'aria-modal': 'true',
              'aria-labelledby': 'duc-title',
              'aria-describedby': 'duc-body',
              'aria-busy': busy ? 'true' : undefined,
              tabIndex: -1,
            },
            h('h2', { id: 'duc-title', className: 'duc-title' }, title),
            h('p', { id: 'duc-body', className: 'duc-body' }, body),
            children,
            h('div', { className: 'duc-actions' }, footer),
          ),
        ),
      )
    }

    function ConfirmDialog({ request, t, confirmUpgrade, cancelUpgrade }) {
      const [pending, setPending] = useState(false)
      const [error, setError] = useState(null)
      const alive = useRef(true)

      useEffect(() => {
        alive.current = true
        return () => { alive.current = false }
      }, [])

      const handleConfirm = async () => {
        if (pending) return
        setPending(true)
        setError(null)
        const result = await confirmUpgrade(request)
        if (!alive.current) return
        if (result.ok) return
        setPending(false)
        if (!result.canceled) setError(result.error ?? 'replayFailed')
      }

      const content = []
      if (pending) content.push(h('p', { key: 'status', className: 'duc-status', role: 'status' }, t('checking')))
      if (error !== null) content.push(h('p', { key: 'error', className: 'duc-error', role: 'alert' }, t(error)))

      return h(ModalFrame, {
        request,
        busy: pending,
        title: t('title', { version: request.version }),
        body: t('body'),
        onDismiss: cancelUpgrade,
        children: content.length > 0 ? content : null,
        footer: [
          h('button', {
            key: 'cancel',
            type: 'button',
            className: 'duc-button duc-outline',
            onClick: cancelUpgrade,
          }, t('cancel')),
          h('button', {
            key: 'confirm',
            type: 'button',
            className: 'duc-button duc-primary',
            'aria-disabled': pending ? 'true' : undefined,
            onClick: handleConfirm,
          }, t('confirm')),
        ],
      })
    }

    function ConfirmHost({ requestStore, t, confirmUpgrade, cancelUpgrade, dismissError }) {
      const request = useSyncExternalStore(requestStore.subscribe, requestStore.getSnapshot)
      if (request === null) return null
      if (request.kind === 'error') {
        return h(ModalFrame, {
          request,
          title: t('errorTitle'),
          body: t(request.messageKey),
          onDismiss: dismissError,
          footer: h('button', {
            type: 'button',
            className: 'duc-button duc-primary',
            onClick: dismissError,
          }, t('ok')),
        })
      }
      return h(ConfirmDialog, { request, t, confirmUpgrade, cancelUpgrade })
    }

    function apply(ctx) {
      // Capability detection instead of a hard DSH version/protocol gate.
      // A future shell without this bridge simply leaves the plugin inert.
      const bridge = window.dshDesktop?.updates
      if (!bridge || typeof bridge.status !== 'function') return

      ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'update-confirm locale')

      const requestStore = createRequestStore()
      let disposed = false
      let checking = false
      let bypassClick = false

      const readStatus = () => {
        try {
          return withTimeout(Promise.resolve(bridge.status()), 5000)
        } catch (error) {
          return Promise.reject(error)
        }
      }

      const canReplay = (button) => {
        if (!(button instanceof HTMLButtonElement)) return false
        if (!button.isConnected) return false
        if (button.disabled === true || button.getAttribute('aria-disabled') === 'true') return false
        return true
      }

      const replayNativeClick = (button) => {
        if (!canReplay(button)) return false
        bypassClick = true
        try {
          button.click()
          return true
        } catch (error) {
          console.error('[update-confirm] replay failed', error)
          return false
        } finally {
          bypassClick = false
        }
      }

      async function confirmUpgrade(request) {
        if (requestStore.getSnapshot() !== request) return { ok: false, canceled: true }
        let state
        try {
          state = await readStatus()
        } catch (error) {
          console.error('[update-confirm] status failed', error)
          return { ok: false, error: 'stateCheckFailed' }
        }
        if (requestStore.getSnapshot() !== request) return { ok: false, canceled: true }
        if (state === null || typeof state !== 'object' || state.phase !== 'available' || state.configurationError !== undefined || state.version !== request.version) {
          console.warn('[update-confirm] update state changed before confirm', request.version)
          return { ok: false, error: 'stateChanged' }
        }
        let button = null
        if (request.opener instanceof HTMLButtonElement && request.opener.isConnected && isBadgeButton(request.opener)) {
          button = request.opener
        } else {
          button = findBadgeButton()
        }
        if (button === null) return { ok: false, error: 'buttonMissing' }
        if (!replayNativeClick(button)) return { ok: false, error: 'replayFailed' }
        console.info('[update-confirm] confirmed', request.version)
        requestStore.set(null)
        return { ok: true }
      }

      function cancelUpgrade() {
        const request = requestStore.getSnapshot()
        if (request === null) return
        requestStore.set(null)
        if (request.kind === 'confirm') console.info('[update-confirm] canceled', request.version)
      }

      function dismissError() {
        const request = requestStore.getSnapshot()
        if (request === null || request.kind !== 'error') return
        requestStore.set(null)
        console.info('[update-confirm] error dismissed')
      }

      const onClick = (event) => {
        if (bypassClick) return
        try {
          const button = badgeButtonFrom(event)
          if (button === null) return

          // Never let a badge click reach DSH before the live state is checked.
          event.preventDefault()
          event.stopImmediatePropagation()
          if (checking || requestStore.getSnapshot() !== null) return

          checking = true
          const fallback = findFallbackFocus(button)
          readStatus().then((state) => {
            checking = false
            if (disposed) return
            try {
              if (state !== null && typeof state === 'object' && KNOWN_PHASES.has(state.phase)) {
                if (state.phase === 'available' && state.configurationError === undefined) {
                  if (typeof state.version === 'string' && VERSION.test(state.version)) {
                    requestStore.set({ kind: 'confirm', version: state.version, opener: button, fallback })
                    console.info('[update-confirm] prompt', state.version)
                  } else {
                    requestStore.set({ kind: 'error', messageKey: 'errorVersion', opener: button, fallback })
                  }
                  return
                }
                // A known non-available phase stays owned by DSH itself. Replay
                // the click so DSH can show progress, install confirmation, etc.
                if (replayNativeClick(button)) console.info('[update-confirm] delegated', state.phase)
                return
              }
              requestStore.set({ kind: 'error', messageKey: 'errorBody', opener: button, fallback })
            } catch (error) {
              console.error('[update-confirm] state handling failed', error)
              if (!disposed) requestStore.set({ kind: 'error', messageKey: 'errorBody', opener: button, fallback })
            }
          }, (error) => {
            checking = false
            if (disposed) return
            console.error('[update-confirm] status failed', error)
            requestStore.set({ kind: 'error', messageKey: 'errorBody', opener: button, fallback })
          })
        } catch (error) {
          checking = false
          console.error('[update-confirm] click handling failed', error)
        }
      }

      ctx.slots.inject('shell.overlay', () => ctx.slots.register({
        name: 'shell.overlay',
        id: 'dsh-update-confirm',
        locale: NS,
        inject: () => ({ requestStore, confirmUpgrade, cancelUpgrade, dismissError }),
      }, ConfirmHost))

      ctx.effect(() => {
        window.addEventListener('click', onClick, true)
        console.info('[update-confirm] armed')
        return () => {
          disposed = true
          checking = false
          bypassClick = false
          window.removeEventListener('click', onClick, true)
          requestStore.set(null)
        }
      }, 'update-confirm badge listener')

      // Merged from the former version-display plugin: keep the
      // target version visible on the update badge.
      ctx.effect(() => {
        if (typeof bridge.subscribe !== 'function') return undefined
        let live = true
        let version = null
        let timer = null

        const accept = (state) => {
          if (!live || state === null || typeof state !== 'object') return
          if (state.phase !== 'available' && state.phase !== 'ready') return
          if (typeof state.version !== 'string' || !VERSION.test(state.version)) return
          version = state.version
          paintBadgeVersion(version)
        }

        const schedulePaint = () => {
          if (timer !== null) return
          timer = setTimeout(() => {
            timer = null
            if (live && version !== null) paintBadgeVersion(version)
          }, 250)
        }

        // A React re-render restores the badge's own label; repaint after it.
        const observer = new MutationObserver(schedulePaint)
        if (document.body !== null) {
          observer.observe(document.body, {
            childList: true,
            subtree: true,
            characterData: true,
            attributes: true,
            attributeFilter: ['aria-label'],
          })
        }

        readStatus().then(accept, () => {})
        let off = null
        try {
          off = bridge.subscribe(accept)
        } catch (error) {
          // A changed bridge in a newer DSH disables only the label feature.
        }

        return () => {
          live = false
          if (timer !== null) clearTimeout(timer)
          observer.disconnect()
          if (typeof off === 'function') off()
        }
      }, 'update-confirm target version display')
    }

    return {
      name: 'dsh-update-confirm-client',
      inject: ['slots', 'locale'],
      apply,
    }
  },
})
