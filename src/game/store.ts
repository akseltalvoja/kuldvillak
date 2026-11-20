import { create } from 'zustand'
import { initialOrSaved, loadState, saveState, type SavedState } from './persistence'
import { reduce } from './reducer'
import type { Action, GameState } from './types'

type Store = {
  game: GameState
  /** What happened to a previous save at startup, so the UI can tell the host. */
  restored: SavedState['kind']
  /** Returns false when the action was a no-op (invalid in the current state). */
  dispatch: (action: Action) => boolean
}

const saved = loadState()

/** Host-only store. The TV window never creates or mutates this (see src/sync). */
export const useGameStore = create<Store>((set, get) => ({
  game: initialOrSaved(saved),
  restored: saved.kind,
  dispatch: (action) => {
    const before = get().game
    const after = reduce(before, action)
    if (after === before) return false
    set({ game: after })
    return true
  },
}))

useGameStore.subscribe((state, prev) => {
  if (state.game !== prev.game) saveState(state.game)
})
