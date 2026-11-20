import { useEffect, useRef, useState } from 'react'
import type { SoundKind } from '../audio/sounds'
import { CHANNEL_NAME, HEARTBEAT_MS, HostMessageSchema, type PublicView } from './protocol'

/**
 * TV side: read-only. Asks the host for a snapshot on load and keeps pinging so the host can show "connected".
 * `onSound` is called for one-off sound events from the host.
 */
export function useTvSync(onSound: (kind: SoundKind) => void): PublicView | null {
  const [view, setView] = useState<PublicView | null>(null)
  const onSoundRef = useRef(onSound)

  useEffect(() => {
    onSoundRef.current = onSound
  }, [onSound])

  useEffect(() => {
    const channel = new BroadcastChannel(CHANNEL_NAME)
    channel.onmessage = (event: MessageEvent<unknown>) => {
      const message = HostMessageSchema.safeParse(event.data)
      if (!message.success) return
      if (message.data.type === 'snapshot') setView(message.data.view)
      else onSoundRef.current(message.data.kind)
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
