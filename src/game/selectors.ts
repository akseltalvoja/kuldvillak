import { CLUE_VALUES } from '../content/schema'
import type { GameState, Team } from './types'

export function clueKey(categoryIndex: number, clueIndex: number): string {
  return `${categoryIndex}-${clueIndex}`
}

export function isClueUsed(state: Pick<GameState, 'usedClues'>, categoryIndex: number, clueIndex: number): boolean {
  return state.usedClues.includes(clueKey(categoryIndex, clueIndex))
}

export function allCluesUsed(state: Pick<GameState, 'usedClues' | 'categoryCount'>): boolean {
  return state.usedClues.length >= state.categoryCount * CLUE_VALUES.length
}

/** True when every team has answered the active clue wrongly. The host then closes the clue. */
export function allTeamsLockedOut(state: Pick<GameState, 'teams' | 'active'>): boolean {
  const { active, teams } = state
  return !!active && teams.length > 0 && teams.every((t) => active.lockedOut.includes(t.id))
}

export function canUndo(state: Pick<GameState, 'history'>): boolean {
  return state.history.length > 0
}

/** Teams sorted by score, highest first. Stable for equal scores (keeps setup order). */
export function rankedTeams(state: Pick<GameState, 'teams'>): Team[] {
  return [...state.teams].sort((a, b) => b.score - a.score)
}

/** All teams sharing the top score (several on a tie). Empty if there are no teams. */
export function winners(state: Pick<GameState, 'teams'>): Team[] {
  if (state.teams.length === 0) return []
  const top = Math.max(...state.teams.map((t) => t.score))
  return state.teams.filter((t) => t.score === top)
}
