import { useCallback, useEffect, useRef, useState } from 'react'
import type { SoundKind } from '../audio/sounds'
import { openSyncChannel } from './channel'
import { TV_TIMEOUT_MS, TvMessageSchema, type PublicView, type TileRef } from './protocol'

/**
 * Host side: broadcasts the public view on every change and answers the TV's `hello`.
 * `view` must be memoized by the caller. `tvConnected` says whether a TV was heard from recently.
 */
export function useHostSync(view: PublicView): { tvConnected: boolean; sendSound: (kind: SoundKind) => void; sendHighlight: (tile: TileRef) => void } {
  const [tvConnected, setTvConnected] = useState(false)
  const channelRef = useRef<ReturnType<typeof openSyncChannel> | null>(null)
  const viewRef = useRef(view)

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const sendView = () => channel.postMessage({ type: 'snapshot', view: viewRef.current })

    const channel = openSyncChannel('host', (data) => {
      const message = TvMessageSchema.safeParse(data)
      if (!message.success) return
      setTvConnected(true)
      clearTimeout(timer)
      timer = setTimeout(() => setTvConnected(false), TV_TIMEOUT_MS)
      if (message.data.type === 'hello') sendView()
    }, sendView, () => {
      clearTimeout(timer)
      setTvConnected(false)
    })
    channelRef.current = channel

    return () => {
      clearTimeout(timer)
      channel.close()
      channelRef.current = null
    }
  }, [])

  useEffect(() => {
    viewRef.current = view
    channelRef.current?.postMessage({ type: 'snapshot', view })
  }, [view])

  const sendSound = useCallback((kind: SoundKind) => channelRef.current?.postMessage({ type: 'sound', kind }), [])

  const sendHighlight = useCallback((tile: TileRef) => channelRef.current?.postMessage({ type: 'highlight', ...tile }), [])

  return { tvConnected, sendSound, sendHighlight }
}
