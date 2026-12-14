import { useEffect, useRef, useState } from 'react'
import type { SoundKind } from '../audio/sounds'
import { openSyncChannel } from './channel'
import { HEARTBEAT_MS, HostMessageSchema, type PublicView, type TileRef } from './protocol'

/**
 * TV side: read-only. Asks the host for a snapshot on load and keeps pinging so the host can show "connected".
 * `onSound` and `onHighlight` are called for one-off events from the host (null clears the highlight).
 */
export function useTvSync(onSound: (kind: SoundKind) => void, onHighlight: (tile: TileRef | null) => void): PublicView | null {
  const [view, setView] = useState<PublicView | null>(null)
  const onSoundRef = useRef(onSound)
  const onHighlightRef = useRef(onHighlight)

  useEffect(() => {
    onSoundRef.current = onSound
    onHighlightRef.current = onHighlight
  }, [onSound, onHighlight])

  useEffect(() => {
    const channel = openSyncChannel('tv', (data) => {
      const message = HostMessageSchema.safeParse(data)
      if (!message.success) return
      if (message.data.type === 'snapshot') {
        setView(message.data.view)
        // A stale highlight must not flash on a tile after its clue has opened and closed again.
        if (message.data.view.phase !== 'board') onHighlightRef.current(null)
      }
      else if (message.data.type === 'highlight') onHighlightRef.current(message.data)
      else onSoundRef.current(message.data.kind)
    }, () => channel.postMessage({ type: 'hello' }), () => {
      setView(null)
      onHighlightRef.current(null)
    })
    const timer = setInterval(() => channel.postMessage({ type: 'ping' }), HEARTBEAT_MS)
    return () => {
      clearInterval(timer)
      channel.close()
    }
  }, [])

  return view
}
