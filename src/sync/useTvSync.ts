import { useEffect, useState } from 'react'
import { CHANNEL_NAME, HEARTBEAT_MS, HostMessageSchema, type PublicView } from './protocol'

/** TV side: read-only. Asks the host for a snapshot on load and keeps pinging so the host can show "connected". */
export function useTvSync(): PublicView | null {
  const [view, setView] = useState<PublicView | null>(null)

  useEffect(() => {
    const channel = new BroadcastChannel(CHANNEL_NAME)
    channel.onmessage = (event: MessageEvent<unknown>) => {
      const message = HostMessageSchema.safeParse(event.data)
      if (message.success) setView(message.data.view)
    }
    channel.postMessage({ type: 'hello' })
    const timer = setInterval(() => channel.postMessage({ type: 'ping' }), HEARTBEAT_MS)
    return () => {
      clearInterval(timer)
      channel.close()
    }
  }, [])

  return view
}
