import { useEffect, useState } from 'react'
import { loadGame } from './loader'
import type { Game } from './schema'

export type ContentState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; game: Game }
  | { status: 'error'; errors: string[] }

type Loaded = { gameId: string; state: ContentState }

/** Pass null when no game is selected (setup). */
export function useGameContent(gameId: string | null): ContentState {
  const [loaded, setLoaded] = useState<Loaded | null>(null)

  useEffect(() => {
    if (gameId === null) return
    let cancelled = false
    void loadGame(gameId).then((result) => {
      if (cancelled) return
      setLoaded({
        gameId,
        state: result.ok ? { status: 'ready', game: result.game } : { status: 'error', errors: result.errors },
      })
    })
    return () => {
      cancelled = true
    }
  }, [gameId])

  if (gameId === null) return { status: 'idle' }
  // Never show a previous game's content while a new one loads.
  return loaded?.gameId === gameId ? loaded.state : { status: 'loading' }
}
