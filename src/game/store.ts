import { create } from 'zustand'
import { initialOrSaved, loadState, saveState, type SavedState } from './persistence'
import { reduce } from './reducer'
import type { Action, GameState } from './types'

type Store = {
  game: GameState
  /** What happened to a previous save at startup, so the UI can tell the host. */
  restored: SavedState['kind']
  dispatch: (action: Action) => void
}

const saved = loadState()

/** Host-only store. The TV window never creates or mutates this (see src/sync). */
export const useGameStore = create<Store>((set) => ({
  game: initialOrSaved(saved),
  restored: saved.kind,
  dispatch: (action) => set((s) => ({ game: reduce(s.game, action) })),
}))

useGameStore.subscribe((state, prev) => {
  if (state.game !== prev.game) saveState(state.game)
})
