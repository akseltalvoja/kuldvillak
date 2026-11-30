import { describe, expect, test } from 'vitest'
import { createInitialState, reduce } from '../src/game/reducer'
import { allCluesUsed, allTeamsLockedOut, canUndo, isClueUsed, rankedTeams, winners } from '../src/game/selectors'
import { resolveShortcut, type KeyInput } from '../src/game/shortcuts'
import { validateTeams } from '../src/game/teams'
import { HISTORY_LIMIT, type Action, type GameState } from '../src/game/types'

const teams = [
  { name: 'Punased', color: '#e63946' },
  { name: 'Rohelised', color: '#2a9d5c' },
  { name: 'Kuldsed', color: '#f5c542' },
]

function run(state: GameState, ...actions: Action[]): GameState {
  return actions.reduce(reduce, state)
}

function started(categoryCount = 5): GameState {
  return reduce(createInitialState(), { type: 'startGame', gameId: 'g', contentHash: 'h', categoryCount, teams })
}

const open = (c = 0, i = 0): Action => ({ type: 'selectClue', categoryIndex: c, clueIndex: i })
const scores = (s: GameState) => s.teams.map((t) => t.score)

describe('startGame', () => {
  test('creates teams with ids, trimmed names, zero scores and moves to the board', () => {
    const s = reduce(createInitialState(), {
      type: 'startGame',
      gameId: 'g',
      contentHash: 'h',
      categoryCount: 5,
      teams: [
        { name: '  A ', color: 'red' },
        { name: 'B', color: 'blue' },
      ],
    })
    expect(s.phase).toBe('board')
    expect(s.categoryCount).toBe(5)
    expect(s.teams).toEqual([
      { id: 't1', name: 'A', color: 'red', score: 0 },
      { id: 't2', name: 'B', color: 'blue', score: 0 },
    ])
  })

  test('rejects invalid teams without changing state', () => {
    const initial = createInitialState()
    const bad = (t: { name: string; color: string }[]) => reduce(initial, { type: 'startGame', gameId: 'g', contentHash: 'h', categoryCount: 5, teams: t })
    expect(bad([teams[0]])).toBe(initial)
    expect(bad([teams[0], { name: ' punased ', color: 'x' }])).toBe(initial)
    expect(bad([teams[0], { name: '', color: 'x' }])).toBe(initial)
    expect(bad(Array.from({ length: 7 }, (_, i) => ({ name: `T${i}`, color: 'x' })))).toBe(initial)
  })

  test('stores the selected six-category count and rejects unsupported counts', () => {
    expect(started(6).categoryCount).toBe(6)
    const initial = createInitialState()
    for (const categoryCount of [4, 7]) {
      expect(reduce(initial, { type: 'startGame', gameId: 'g', contentHash: 'h', categoryCount, teams })).toBe(initial)
    }
  })

  test('cannot restart a running game', () => {
    const s = started()
    expect(reduce(s, { type: 'startGame', gameId: 'g', contentHash: 'h', categoryCount: 5, teams })).toBe(s)
  })
})

describe('validateTeams', () => {
  test('reports each problem', () => {
    expect(validateTeams(teams)).toEqual([])
    expect(validateTeams([teams[0]])).toContainEqual({ code: 'tooFew' })
    expect(validateTeams([teams[0], { name: 'Punased', color: 'x' }])).toContainEqual({ code: 'duplicateName', index: 1 })
    expect(validateTeams([teams[0], { name: 'B', color: ' ' }])).toContainEqual({ code: 'missingColor', index: 1 })
  })
})

describe('clue flow', () => {
  test('selecting a clue opens it with a hidden answer', () => {
    const s = run(started(), open(1, 2))
    expect(s.phase).toBe('clue')
    expect(s.active).toEqual({ categoryIndex: 1, clueIndex: 2, value: 300, lockedOut: [], answerPublic: false })
  })

  test('selecting is ignored outside the board, when out of range, or when used', () => {
    const s = started()
    expect(reduce(createInitialState(), open())).toEqual(createInitialState())
    expect(reduce(s, open(5, 0))).toBe(s)
    expect(reduce(s, open(0, 5))).toBe(s)
    expect(reduce(s, open(-1, 0))).toBe(s)
    const inClue = run(s, open())
    expect(reduce(inClue, open(1, 1))).toBe(inClue)
    const used = run(s, open(), { type: 'closeClue' })
    expect(reduce(used, open())).toBe(used)
  })

  test('six-category games allow their last category but reject indexes beyond it', () => {
    const fiveCategoryGame = started()
    const sixCategoryGame = started(6)
    expect(reduce(fiveCategoryGame, open(5, 0))).toBe(fiveCategoryGame)
    expect(reduce(sixCategoryGame, open(5, 4)).active?.categoryIndex).toBe(5)
    expect(reduce(sixCategoryGame, open(6, 0))).toBe(sixCategoryGame)
  })

  test('correct answer adds the value, reveals the answer and keeps the clue open until closed', () => {
    const answered = run(started(), open(0, 2), { type: 'answerCorrect', teamId: 't2' })
    expect(scores(answered)).toEqual([0, 300, 0])
    expect(answered.phase).toBe('clue')
    expect(answered.active?.answerPublic).toBe(true)
    expect(answered.active?.correctTeamId).toBe('t2')
    expect(answered.active?.lockedOut).toEqual([])
    expect(isClueUsed(answered, 0, 2)).toBe(false)
    // Once someone is right, no second award or penalty is possible.
    expect(reduce(answered, { type: 'answerCorrect', teamId: 't2' })).toBe(answered)
    expect(reduce(answered, { type: 'answerCorrect', teamId: 't1' })).toBe(answered)
    expect(reduce(answered, { type: 'answerWrong', teamId: 't1' })).toBe(answered)

    const s = reduce(answered, { type: 'closeClue' })
    expect(s.phase).toBe('board')
    expect(s.active).toBeNull()
    expect(isClueUsed(s, 0, 2)).toBe(true)
    expect(scores(s)).toEqual([0, 300, 0])
  })

  test('wrong answer deducts, locks the team out and keeps the clue open', () => {
    const s = run(started(), open(0, 1), { type: 'answerWrong', teamId: 't1' })
    expect(scores(s)).toEqual([-200, 0, 0])
    expect(s.phase).toBe('clue')
    expect(s.active?.lockedOut).toEqual(['t1'])
  })

  test('scores can go negative and a locked-out team cannot answer again', () => {
    const s = run(started(), open(0, 0), { type: 'answerWrong', teamId: 't1' })
    expect(scores(s)).toEqual([-100, 0, 0])
    expect(reduce(s, { type: 'answerWrong', teamId: 't1' })).toBe(s)
    expect(reduce(s, { type: 'answerCorrect', teamId: 't1' })).toBe(s)
  })

  test('another team can answer correctly after a wrong answer', () => {
    const s = run(started(), open(0, 3), { type: 'answerWrong', teamId: 't1' }, { type: 'answerCorrect', teamId: 't3' }, { type: 'closeClue' })
    expect(scores(s)).toEqual([-400, 0, 400])
    expect(s.phase).toBe('board')
    expect(isClueUsed(s, 0, 3)).toBe(true)
  })

  test('unknown team is ignored', () => {
    const s = run(started(), open())
    expect(reduce(s, { type: 'answerCorrect', teamId: 'nope' })).toBe(s)
    expect(reduce(s, { type: 'answerWrong', teamId: 'nope' })).toBe(s)
  })

  test('when all teams are locked out the clue stays open until the host closes it', () => {
    const s = run(
      started(),
      open(0, 0),
      { type: 'answerWrong', teamId: 't1' },
      { type: 'answerWrong', teamId: 't2' },
      { type: 'answerWrong', teamId: 't3' },
    )
    expect(allTeamsLockedOut(s)).toBe(true)
    expect(s.phase).toBe('clue')
    const closed = reduce(s, { type: 'closeClue' })
    expect(closed.phase).toBe('board')
    expect(isClueUsed(closed, 0, 0)).toBe(true)
    expect(scores(closed)).toEqual([-100, -100, -100])
  })

  test('closeClue (nobody got it) changes no score', () => {
    const s = run(started(), open(), { type: 'closeClue' })
    expect(scores(s)).toEqual([0, 0, 0])
    expect(isClueUsed(s, 0, 0)).toBe(true)
  })

  test('cancelClue returns to the board and leaves the clue unused', () => {
    const s = run(started(), open(), { type: 'cancelClue' })
    expect(s.phase).toBe('board')
    expect(s.active).toBeNull()
    expect(isClueUsed(s, 0, 0)).toBe(false)
  })

  test('revealAnswer makes the answer public once', () => {
    const s = run(started(), open(), { type: 'revealAnswer' })
    expect(s.active?.answerPublic).toBe(true)
    expect(reduce(s, { type: 'revealAnswer' })).toBe(s)
    expect(reduce(started(), { type: 'revealAnswer' }).phase).toBe('board')
  })

  test('answers can still be awarded after the answer is public', () => {
    const s = run(started(), open(0, 0), { type: 'revealAnswer' }, { type: 'answerCorrect', teamId: 't1' })
    expect(scores(s)).toEqual([100, 0, 0])
  })

  test('clue actions are ignored on the board', () => {
    const s = started()
    for (const a of [{ type: 'closeClue' }, { type: 'cancelClue' }, { type: 'answerCorrect', teamId: 't1' }] as Action[]) {
      expect(reduce(s, a)).toBe(s)
    }
  })
})

describe('finishing', () => {
  test('finishGame moves from the board to the winner screen, and only from the board', () => {
    const s = started()
    expect(reduce(s, { type: 'finishGame' }).phase).toBe('winner')
    const inClue = run(s, open())
    expect(reduce(inClue, { type: 'finishGame' })).toBe(inClue)
  })

  test('allCluesUsed uses the active game’s category count', () => {
    const actions: Action[] = []
    for (let c = 0; c < 5; c++) for (let i = 0; i < 5; i++) actions.push(open(c, i), { type: 'closeClue' })
    const s = run(started(), ...actions)
    expect(allCluesUsed(s)).toBe(true)
    expect(allCluesUsed(started())).toBe(false)

    const sixCategoryActions = actions.slice()
    for (let i = 0; i < 5; i++) sixCategoryActions.push(open(5, i), { type: 'closeClue' })
    expect(allCluesUsed(run(started(6), ...actions))).toBe(false)
    expect(allCluesUsed(run(started(6), ...sixCategoryActions))).toBe(true)
  })

  test('winners returns every team on a tie, rankedTeams sorts by score', () => {
    const s = run(
      started(),
      open(0, 0),
      { type: 'answerCorrect', teamId: 't1' },
      { type: 'closeClue' },
      open(0, 1),
      { type: 'answerCorrect', teamId: 't3' },
      { type: 'closeClue' },
    )
    expect(scores(s)).toEqual([100, 0, 200])
    expect(winners(s).map((t) => t.id)).toEqual(['t3'])
    expect(rankedTeams(s).map((t) => t.id)).toEqual(['t3', 't1', 't2'])

    const tied = run(s, open(1, 0), { type: 'answerCorrect', teamId: 't1' }, { type: 'closeClue' })
    expect(winners(tied).map((t) => t.id)).toEqual(['t1', 't3'].sort())
    expect(winners(started())).toHaveLength(3) // all zero: everyone tied
    expect(winners(createInitialState())).toEqual([])
  })
})

describe('undo', () => {
  test('does nothing without history', () => {
    const s = started()
    expect(canUndo(s)).toBe(false)
    expect(reduce(s, { type: 'undo' })).toBe(s)
  })

  test('reverts a score award, including the reveal and lockout', () => {
    const before = run(started(), open(0, 1))
    const after = reduce(before, { type: 'answerCorrect', teamId: 't1' })
    const undone = reduce(after, { type: 'undo' })
    expect(undone).toEqual(before)
    expect(undone.phase).toBe('clue')
    expect(isClueUsed(undone, 0, 1)).toBe(false)
  })

  test('is multi-level and restores lockouts, reveal and selection step by step', () => {
    const s0 = started()
    const s1 = reduce(s0, open(0, 0))
    const s2 = reduce(s1, { type: 'answerWrong', teamId: 't1' })
    const s3 = reduce(s2, { type: 'revealAnswer' })
    let s = s3
    s = reduce(s, { type: 'undo' })
    expect(s).toEqual(s2)
    s = reduce(s, { type: 'undo' })
    expect(s).toEqual(s1)
    s = reduce(s, { type: 'undo' })
    expect(s).toEqual(s0)
    expect(canUndo(s)).toBe(false)
  })

  test('can undo finishGame', () => {
    const board = started()
    const done = reduce(board, { type: 'finishGame' })
    expect(reduce(done, { type: 'undo' })).toEqual(board)
  })

  test('mute is not undoable and survives undo', () => {
    const s = run(started(), open(), { type: 'toggleMute' }, { type: 'undo' })
    expect(s.muted).toBe(true)
    expect(s.phase).toBe('board')
  })

  test('history is capped', () => {
    let s = started()
    for (let n = 0; n < HISTORY_LIMIT + 20; n++) s = run(s, open(0, 0), { type: 'cancelClue' })
    expect(s.history.length).toBe(HISTORY_LIMIT)
  })
})

describe('newGame', () => {
  test('resets everything but keeps the mute setting', () => {
    const s = run(started(), open(), { type: 'toggleMute' }, { type: 'newGame' })
    expect(s).toEqual({ ...createInitialState(), muted: true })
  })
})

describe('clue value', () => {
  test('is derived from the row, not from the caller', () => {
    const forged = { type: 'selectClue', categoryIndex: 0, clueIndex: 1, value: 99999 } as unknown as Action
    expect(run(started(), forged).active?.value).toBe(200)
  })

  test('startGame stores the content hash', () => {
    expect(started().contentHash).toBe('h')
  })
})

describe('resolveShortcut', () => {
  const key = (k: string, extra: Partial<KeyInput> = {}): KeyInput => ({ key: k, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, editableTarget: false, ...extra })

  test('Space reveals only during an unrevealed clue', () => {
    expect(resolveShortcut(started(), key(' '))).toBeNull()
    const s = run(started(), open())
    expect(resolveShortcut(s, key(' '))).toEqual({ kind: 'dispatch', action: { type: 'revealAnswer' } })
    expect(resolveShortcut(run(s, { type: 'revealAnswer' }), key(' '))).toBeNull()
  })

  test('Escape asks for confirmation only after a score change', () => {
    const s = run(started(), open())
    expect(resolveShortcut(s, key('Escape'))).toEqual({ kind: 'cancelClue', needsConfirm: false })
    const wrong = run(s, { type: 'answerWrong', teamId: 't1' })
    expect(resolveShortcut(wrong, key('Escape'))).toEqual({ kind: 'cancelClue', needsConfirm: true })
    expect(resolveShortcut(started(), key('Escape'))).toBeNull()
  })

  test('Ctrl/Cmd+Z undoes when possible; Shift+Z and plain z do not', () => {
    const s = run(started(), open())
    expect(resolveShortcut(s, key('z', { ctrlKey: true }))).toEqual({ kind: 'dispatch', action: { type: 'undo' } })
    expect(resolveShortcut(s, key('z', { metaKey: true }))).toEqual({ kind: 'dispatch', action: { type: 'undo' } })
    expect(resolveShortcut(s, key('Z', { ctrlKey: true, shiftKey: true }))).toBeNull()
    expect(resolveShortcut(s, key('z'))).toBeNull()
    expect(resolveShortcut(started(), key('z', { ctrlKey: true }))).toBeNull()
  })

  test('ignored while typing in a field', () => {
    expect(resolveShortcut(run(started(), open()), key(' ', { editableTarget: true }))).toBeNull()
  })
})
