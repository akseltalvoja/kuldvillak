import { z } from 'zod'
import { CATEGORY_COUNT, CLUE_VALUES, MAX_CATEGORY_COUNT } from '../content/schema'

/** Bump whenever the shape of GameState changes. Older saves are then discarded, never loaded. */
export const STATE_VERSION = 3

export const MIN_TEAMS = 2
export const MAX_TEAMS = 6
export const HISTORY_LIMIT = 50

const index = (max: number) => z.number().int().min(0).max(max - 1)

export const TeamSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  color: z.string().min(1),
  score: z.number().int(),
})

export const ActiveClueSchema = z.object({
  categoryIndex: index(MAX_CATEGORY_COUNT),
  clueIndex: index(CLUE_VALUES.length),
  value: z.number().int().positive(),
  /** Team ids that already answered wrongly on this clue. */
  lockedOut: z.array(z.string()),
  /** Whether the TV may show the answer. */
  answerPublic: z.boolean(),
  /** The team that answered correctly, once someone did. Optional, so older saves still load. */
  correctTeamId: z.string().optional(),
})

export const PhaseSchema = z.enum(['setup', 'board', 'clue', 'winner'])

/** The part of the state that undo restores. */
const UndoableSchema = z.object({
  phase: PhaseSchema,
  teams: z.array(TeamSchema),
  /** Keys from clueKey(), e.g. "2-3". */
  usedClues: z.array(z.string()),
  active: ActiveClueSchema.nullable(),
})

export const GameStateSchema = UndoableSchema.extend({
  version: z.literal(STATE_VERSION),
  gameId: z.string(),
  categoryCount: z.number().int().min(CATEGORY_COUNT).max(MAX_CATEGORY_COUNT),
  /** Fingerprint of the content the game was started with, to warn if the file changed since. */
  contentHash: z.string(),
  history: z.array(UndoableSchema),
  muted: z.boolean(),
}).superRefine((state, ctx) => {
  const snapshots = [...state.history, state]
  snapshots.forEach((snapshot, i) => {
    if (snapshot.active && snapshot.active.categoryIndex >= state.categoryCount) {
      const path = i === state.history.length ? ['active', 'categoryIndex'] : ['history', i, 'active', 'categoryIndex']
      ctx.addIssue({ code: 'custom', path, message: 'Active clue category is outside the game.' })
    }
  })
})

export type Team = z.infer<typeof TeamSchema>
export type ActiveClue = z.infer<typeof ActiveClueSchema>
export type Phase = z.infer<typeof PhaseSchema>
export type Snapshot = z.infer<typeof UndoableSchema>
export type GameState = z.infer<typeof GameStateSchema>

export type TeamInput = { name: string; color: string }

export type Action =
  | { type: 'startGame'; gameId: string; contentHash: string; categoryCount: number; teams: TeamInput[] }
  | { type: 'selectClue'; categoryIndex: number; clueIndex: number }
  | { type: 'revealAnswer' }
  | { type: 'answerCorrect'; teamId: string }
  | { type: 'answerWrong'; teamId: string }
  /** Nobody got it / done: closes the clue and marks it used. */
  | { type: 'closeClue' }
  /** Opened by mistake: back to the board, clue stays unused. Score changes already made are kept (use undo). */
  | { type: 'cancelClue' }
  | { type: 'finishGame' }
  | { type: 'undo' }
  | { type: 'toggleMute' }
  | { type: 'newGame' }
