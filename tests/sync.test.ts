import { describe, expect, test } from 'vitest'
import { parseGame } from '../src/content/validate'
import { createInitialState, reduce } from '../src/game/reducer'
import type { Action, GameState } from '../src/game/types'
import { HostMessageSchema, PublicViewSchema } from '../src/sync/protocol'
import { buildPublicView } from '../src/sync/publicView'

const SECRET = 'TOP-SECRET-ANSWER'

const raw = {
  title: 'Test',
  categories: Array.from({ length: 5 }, (_, c) => ({
    name: `Kat ${c + 1}`,
    clues: [100, 200, 300, 400, 500].map((value) => ({
      value,
      question: `Q${c}-${value}`,
      answer: `${SECRET}-${c}-${value}`,
      ...(c === 0 && value === 100 ? { image: 'images/a.jpg' } : {}),
    })),
  })),
}
const parsed = parseGame(raw)
if (!parsed.ok) throw new Error('fixture invalid')
const content = parsed.game

const run = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state)
const started = () =>
  run(createInitialState(), {
    type: 'startGame',
    gameId: 'x',
    contentHash: 'h',
    categoryCount: 5,
    teams: [
      { name: 'A', color: '#111' },
      { name: 'B', color: '#222' },
    ],
  })
const open = (c = 0, i = 0): Action => ({ type: 'selectClue', categoryIndex: c, clueIndex: i })

describe('buildPublicView', () => {
  test('setup phase or missing content gives an empty waiting view', () => {
    expect(buildPublicView(createInitialState(), null).phase).toBe('setup')
    expect(buildPublicView(started(), null).categories).toEqual([])
  })

  test('board view lists used tiles and contains no answers', () => {
    const s = run(started(), open(1, 2), { type: 'closeClue' })
    const view = buildPublicView(s, content)
    expect(view.categories[1].used).toEqual([false, false, true, false, false])
    expect(JSON.stringify(view)).not.toContain(SECRET)
  })

  test('answer is absent from the serialized view until revealed', () => {
    const s = run(started(), open())
    const before = buildPublicView(s, content)
    expect(before.active?.question).toBe('Q0-100')
    expect(before.active?.image).toBe('images/a.jpg')
    expect(before.active && 'answer' in before.active).toBe(false)
    expect(JSON.stringify(before)).not.toContain(SECRET)

    const after = buildPublicView(run(s, { type: 'revealAnswer' }), content)
    expect(after.active?.answer).toBe(`${SECRET}-0-100`)
  })

  test('lockedOut and scores are public; views pass the TV-side schema', () => {
    const s = run(started(), open(), { type: 'answerWrong', teamId: 't1' })
    const view = buildPublicView(s, content)
    expect(view.active?.lockedOut).toEqual(['t1'])
    expect(view.teams[0].score).toBe(-100)
    expect(HostMessageSchema.safeParse({ type: 'snapshot', view }).success).toBe(true)
  })

  test('winner phase has no active clue', () => {
    const view = buildPublicView(run(started(), { type: 'finishGame' }), content)
    expect(view.phase).toBe('winner')
    expect(view.active).toBeNull()
  })
})

describe('protocol', () => {
  test('rejects malformed messages', () => {
    expect(PublicViewSchema.safeParse({ phase: 'nope' }).success).toBe(false)
    expect(HostMessageSchema.safeParse({ type: 'other' }).success).toBe(false)
  })
})

describe('highlight message', () => {
  test('accepts a tile reference and rejects malformed ones', () => {
    expect(HostMessageSchema.safeParse({ type: 'highlight', categoryIndex: 2, clueIndex: 4 }).success).toBe(true)
    expect(HostMessageSchema.safeParse({ type: 'highlight', categoryIndex: -1, clueIndex: 0 }).success).toBe(false)
    expect(HostMessageSchema.safeParse({ type: 'highlight', categoryIndex: 1 }).success).toBe(false)
  })
})
