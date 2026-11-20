import { useEffect, useRef, useState } from 'react'
import { CHANNEL_NAME, TV_TIMEOUT_MS, TvMessageSchema, type PublicView } from './protocol'

/**
 * Host side: broadcasts the public view on every change and answers the TV's `hello`.
 * `view` must be memoized by the caller. Returns whether a TV was heard from recently.
 */
export function useHostSync(view: PublicView): boolean {
  const [tvConnected, setTvConnected] = useState(false)
  const channelRef = useRef<BroadcastChannel | null>(null)
  const viewRef = useRef(view)

  useEffect(() => {
    const channel = new BroadcastChannel(CHANNEL_NAME)
    channelRef.current = channel
    let timer: ReturnType<typeof setTimeout> | undefined

    channel.onmessage = (event: MessageEvent<unknown>) => {
      const message = TvMessageSchema.safeParse(event.data)
      if (!message.success) return
      setTvConnected(true)
      clearTimeout(timer)
      timer = setTimeout(() => setTvConnected(false), TV_TIMEOUT_MS)
      if (message.data.type === 'hello') channel.postMessage({ type: 'snapshot', view: viewRef.current })
    }
    channel.postMessage({ type: 'snapshot', view: viewRef.current })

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

  return tvConnected
}
