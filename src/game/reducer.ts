import { CATEGORY_COUNT, CLUE_VALUES, MAX_CATEGORY_COUNT } from '../content/schema'
import { clueKey, isClueUsed } from './selectors'
import { validateTeams } from './teams'
import { HISTORY_LIMIT, STATE_VERSION, type Action, type GameState, type Snapshot } from './types'

export function createInitialState(): GameState {
  return {
    version: STATE_VERSION,
    phase: 'setup',
    gameId: '',
    categoryCount: CATEGORY_COUNT,
    contentHash: '',
    teams: [],
    usedClues: [],
    active: null,
    history: [],
    muted: false,
  }
}

function snapshot(state: GameState): Snapshot {
  return { phase: state.phase, teams: state.teams, usedClues: state.usedClues, active: state.active }
}

/** Applies a change and records the previous state for undo. All updates must be immutable. */
function undoable(prev: GameState, next: Partial<Snapshot>): GameState {
  return { ...prev, ...next, history: [...prev.history, snapshot(prev)].slice(-HISTORY_LIMIT) }
}

function closeActive(state: GameState, teams = state.teams): GameState {
  const { active } = state
  if (!active) return state
  return undoable(state, {
    phase: 'board',
    teams,
    usedClues: [...state.usedClues, clueKey(active.categoryIndex, active.clueIndex)],
    active: null,
  })
}

function addScore(teams: GameState['teams'], teamId: string, delta: number): GameState['teams'] {
  return teams.map((t) => (t.id === teamId ? { ...t, score: t.score + delta } : t))
}

/**
 * Pure state transition. Invalid actions (wrong phase, unknown team, ...) return the
 * same state object unchanged, so callers can detect a no-op with `===`.
 */
export function reduce(state: GameState, action: Action): GameState {
  const { active } = state

  switch (action.type) {
    case 'startGame': {
      const validCategoryCount =
        Number.isInteger(action.categoryCount) && action.categoryCount >= CATEGORY_COUNT && action.categoryCount <= MAX_CATEGORY_COUNT
      if (state.phase !== 'setup' || !validCategoryCount || validateTeams(action.teams).length > 0) return state
      return {
        ...state,
        phase: 'board',
        gameId: action.gameId,
        categoryCount: action.categoryCount,
        contentHash: action.contentHash,
        teams: action.teams.map((t, i) => ({ id: `t${i + 1}`, name: t.name.trim(), color: t.color, score: 0 })),
        usedClues: [],
        active: null,
        history: [],
      }
    }

    case 'selectClue': {
      const { categoryIndex, clueIndex } = action
      const inRange =
        Number.isInteger(categoryIndex) &&
        Number.isInteger(clueIndex) &&
        categoryIndex >= 0 &&
        categoryIndex < state.categoryCount &&
        clueIndex >= 0 &&
        clueIndex < CLUE_VALUES.length
      if (state.phase !== 'board' || !inRange || isClueUsed(state, categoryIndex, clueIndex)) {
        return state
      }
      return undoable(state, {
        phase: 'clue',
        // Values are fixed by the content schema (one per row), so never trust a caller-supplied one.
        active: { categoryIndex, clueIndex, value: CLUE_VALUES[clueIndex], lockedOut: [], answerPublic: false },
      })
    }

    case 'revealAnswer': {
      if (state.phase !== 'clue' || !active || active.answerPublic) return state
      return undoable(state, { active: { ...active, answerPublic: true } })
    }

    case 'answerCorrect': {
      if (state.phase !== 'clue' || !active || active.correctTeamId) return state
      if (!state.teams.some((t) => t.id === action.teamId) || active.lockedOut.includes(action.teamId)) return state
      // Like a wrong answer, this keeps the clue open so the host can review it and press "Valmis".
      // The answer becomes public so the TV shows it; once someone is right, no further answers count.
      return undoable(state, {
        teams: addScore(state.teams, action.teamId, active.value),
        active: { ...active, correctTeamId: action.teamId, answerPublic: true },
      })
    }

    case 'answerWrong': {
      if (state.phase !== 'clue' || !active || active.correctTeamId) return state
      if (!state.teams.some((t) => t.id === action.teamId) || active.lockedOut.includes(action.teamId)) return state
      return undoable(state, {
        teams: addScore(state.teams, action.teamId, -active.value),
        active: { ...active, lockedOut: [...active.lockedOut, action.teamId] },
      })
    }

    case 'closeClue':
      return state.phase === 'clue' ? closeActive(state) : state

    case 'cancelClue':
      return state.phase === 'clue' ? undoable(state, { phase: 'board', active: null }) : state

    case 'finishGame':
      return state.phase === 'board' ? undoable(state, { phase: 'winner' }) : state

    case 'undo': {
      const previous = state.history.at(-1)
      if (!previous) return state
      return { ...state, ...previous, history: state.history.slice(0, -1) }
    }

    case 'toggleMute':
      return { ...state, muted: !state.muted }

    case 'newGame':
      return { ...createInitialState(), muted: state.muted }
  }
}
