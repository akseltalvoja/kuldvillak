import { createInitialState } from './reducer'
import { GameStateSchema, STATE_VERSION, type GameState } from './types'

export const STORAGE_KEY = 'kuldvillak-game'

export type SavedState =
  | { kind: 'none' }
  | { kind: 'ok'; state: GameState }
  /** A save exists but is corrupt, from another version or inconsistent. It is not loaded. */
  | { kind: 'discarded' }

function isConsistent(state: GameState): boolean {
  const teamIds = new Set(state.teams.map((t) => t.id))
  const activeOk = state.phase === 'clue' ? state.active !== null : state.active === null
  const lockedOk = !state.active || state.active.lockedOut.every((id) => teamIds.has(id))
  const setupOk = state.phase === 'setup' ? state.teams.length === 0 : state.teams.length > 0
  return activeOk && lockedOk && setupOk
}

/** Pure: turns raw stored text into a usable state, or says why not. */
export function parseSaved(raw: string | null): SavedState {
  if (raw === null) return { kind: 'none' }
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return { kind: 'discarded' }
  }
  const parsed = GameStateSchema.safeParse(data)
  if (!parsed.success || parsed.data.version !== STATE_VERSION || !isConsistent(parsed.data)) {
    return { kind: 'discarded' }
  }
  return { kind: 'ok', state: parsed.data }
}

export function loadState(storage: Pick<Storage, 'getItem'> = localStorage): SavedState {
  try {
    return parseSaved(storage.getItem(STORAGE_KEY))
  } catch {
    return { kind: 'none' } // storage unavailable: play without saving
  }
}

/** Never throws: a full or blocked storage must not interrupt the game. Returns success. */
export function saveState(state: GameState, storage: Pick<Storage, 'setItem'> = localStorage): boolean {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}

export function initialOrSaved(saved: SavedState): GameState {
  return saved.kind === 'ok' ? saved.state : createInitialState()
}
