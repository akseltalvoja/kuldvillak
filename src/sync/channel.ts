import { SYNC_PATH, type SyncRole } from './endpoint'
import type { HostMessage, TvMessage } from './protocol'

export const usesBrowserSync = import.meta.env.MODE === 'pages'

export function openSyncChannel(
  role: SyncRole,
  onMessage: (data: unknown) => void,
  onOpen: () => void,
  onDisconnect?: () => void,
) {
  if (usesBrowserSync) return openBrowserSyncChannel(onMessage, onOpen)

  const url = `${SYNC_PATH}?role=${role}`
  const source = new EventSource(url)
  let controller = new AbortController()
  let pending = Promise.resolve()

  source.onopen = onOpen
  source.onerror = () => {
    controller.abort()
    controller = new AbortController()
    onDisconnect?.()
  }
  source.onmessage = (event: MessageEvent<string>) => onMessage(JSON.parse(event.data))

  return {
    postMessage(message: HostMessage | TvMessage) {
      if (source.readyState !== EventSource.OPEN) return
      const { signal } = controller
      // Keep highlight, sound and snapshot messages in the order the host sends them.
      pending = pending.then(async () => {
        if (signal.aborted || source.readyState !== EventSource.OPEN) return
        await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(message),
          signal,
        })
      }).catch(() => {
        // The EventSource reconnect handshake sends a fresh snapshot after an outage.
      })
    },
    close() {
      source.close()
      controller.abort()
    },
  }
}

function openBrowserSyncChannel(onMessage: (data: unknown) => void, onOpen: () => void) {
  const channel = new BroadcastChannel('kuldvillak-sync')
  channel.onmessage = (event: MessageEvent<unknown>) => onMessage(event.data)

  let closed = false
  // Let the caller set up its channel reference before the first handshake.
  queueMicrotask(() => {
    if (!closed) onOpen()
  })

  return {
    postMessage(message: HostMessage | TvMessage) {
      channel.postMessage(message)
    },
    close() {
      closed = true
      channel.close()
    },
  }
}
