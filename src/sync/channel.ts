import { SYNC_PATH, type SyncRole } from './endpoint'
import type { HostMessage, TvMessage } from './protocol'

export function openSyncChannel(
  role: SyncRole,
  onMessage: (data: unknown) => void,
  onOpen: () => void,
  onDisconnect?: () => void,
) {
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
