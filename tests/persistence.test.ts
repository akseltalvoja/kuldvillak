import { describe, expect, test } from 'vitest'
import { loadState, parseSaved, saveState, STORAGE_KEY } from '../src/game/persistence'
import { createInitialState, reduce } from '../src/game/reducer'
import { STATE_VERSION, type GameState } from '../src/game/types'

function midGame(categoryCount = 5): GameState {
  let s = reduce(createInitialState(), {
    type: 'startGame',
    gameId: 'g',
    contentHash: 'h',
    categoryCount,
    teams: [
      { name: 'A', color: 'red' },
      { name: 'B', color: 'blue' },
    ],
  })
  s = reduce(s, { type: 'selectClue', categoryIndex: 1, clueIndex: 1 })
  return reduce(s, { type: 'answerWrong', teamId: 't1' })
}

describe('parseSaved', () => {
  test('no save', () => {
    expect(parseSaved(null)).toEqual({ kind: 'none' })
  })

  test('round-trips a mid-game state exactly', () => {
    const state = midGame()
    expect(parseSaved(JSON.stringify(state))).toEqual({ kind: 'ok', state })
  })

  test('round-trips the selected category count', () => {
    const state = midGame(6)
    expect(state.categoryCount).toBe(6)
    expect(parseSaved(JSON.stringify(state))).toEqual({ kind: 'ok', state })
  })

  test('round-trips the initial state', () => {
    const state = createInitialState()
    expect(parseSaved(JSON.stringify(state))).toEqual({ kind: 'ok', state })
  })

  test('discards corrupt JSON', () => {
    expect(parseSaved('{not json')).toEqual({ kind: 'discarded' })
  })

  test('discards another version instead of loading it', () => {
    const old = { ...midGame(), version: STATE_VERSION - 1 }
    expect(parseSaved(JSON.stringify(old))).toEqual({ kind: 'discarded' })
  })

  test('discards wrong shapes', () => {
    expect(parseSaved('null')).toEqual({ kind: 'discarded' })
    expect(parseSaved(JSON.stringify({ ...midGame(), teams: 'x' }))).toEqual({ kind: 'discarded' })
  })

  test('discards inconsistent states', () => {
    expect(parseSaved(JSON.stringify({ ...midGame(), active: null }))).toEqual({ kind: 'discarded' }) // clue phase, no active clue
    expect(parseSaved(JSON.stringify({ ...midGame(), phase: 'board' }))).toEqual({ kind: 'discarded' }) // active clue outside clue phase
    const bad = midGame()
    bad.active = { ...bad.active!, lockedOut: ['ghost'] }
    expect(parseSaved(JSON.stringify(bad))).toEqual({ kind: 'discarded' })

    const outOfBounds = midGame()
    outOfBounds.active = { ...outOfBounds.active!, categoryIndex: 5 }
    expect(parseSaved(JSON.stringify(outOfBounds))).toEqual({ kind: 'discarded' })

    const invalidHistory = midGame()
    invalidHistory.history[1].active = { ...invalidHistory.history[1].active!, categoryIndex: 5 }
    expect(parseSaved(JSON.stringify(invalidHistory))).toEqual({ kind: 'discarded' })
  })
})

describe('storage wrappers', () => {
  test('save then load', () => {
    const data = new Map<string, string>()
    const storage = {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
    }
    const state = midGame()
    expect(saveState(state, storage)).toBe(true)
    expect(data.has(STORAGE_KEY)).toBe(true)
    expect(loadState(storage)).toEqual({ kind: 'ok', state })
  })

  test('never throws when storage is blocked or full', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('quota')
      },
    }
    expect(saveState(midGame(), broken)).toBe(false)
    expect(loadState(broken)).toEqual({ kind: 'none' })
  })
})
