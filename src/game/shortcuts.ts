import { canUndo } from './selectors'
import type { Action, GameState } from './types'

export type KeyInput = {
  key: string
  ctrlKey: boolean
  metaKey: boolean
  shiftKey: boolean
  altKey: boolean
  /** Focus is in a text field, where keys keep their normal meaning. */
  editableTarget: boolean
}

export type Shortcut =
  | { kind: 'dispatch'; action: Action }
  /** Back to the board. Confirm first when scores were already changed on this clue. */
  | { kind: 'cancelClue'; needsConfirm: boolean }

/** Pure mapping from a key press to a host command, so it can be unit-tested without the DOM. */
export function resolveShortcut(state: GameState, input: KeyInput): Shortcut | null {
  if (input.editableTarget || input.altKey) return null
  const { active } = state

  if (input.key === ' ' && !input.ctrlKey && !input.metaKey) {
    return state.phase === 'clue' && active && !active.answerPublic ? { kind: 'dispatch', action: { type: 'revealAnswer' } } : null
  }
  if (input.key === 'Escape') {
    return state.phase === 'clue' && active ? { kind: 'cancelClue', needsConfirm: active.lockedOut.length > 0 } : null
  }
  if (input.key.toLowerCase() === 'z' && (input.ctrlKey || input.metaKey) && !input.shiftKey) {
    return canUndo(state) ? { kind: 'dispatch', action: { type: 'undo' } } : null
  }
  return null
}
