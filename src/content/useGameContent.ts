import { useEffect, useState } from 'react'
import { loadGame } from './loader'
import type { Game } from './schema'

export type ContentState =
  | { status: 'loading' }
  | { status: 'ready'; game: Game }
  | { status: 'error'; errors: string[] }

export function useGameContent(gameId: string): ContentState {
  const [state, setState] = useState<ContentState>({ status: 'loading' })

  useEffect(() => {
    let cancelled = false
    void loadGame(gameId).then((result) => {
      if (cancelled) return
      setState(result.ok ? { status: 'ready', game: result.game } : { status: 'error', errors: result.errors })
    })
    return () => {
      cancelled = true
    }
  }, [gameId])

  return state
}
