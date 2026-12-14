import { describe, expect, test } from 'vitest'
import { parseGameList } from '../src/content/gameList'
import { parseGame } from '../src/content/validate'

const raw = import.meta.glob<string>('../public/games/*.json', { eager: true, query: '?raw', import: 'default' })
const byId = new Map(Object.entries(raw).map(([path, text]) => [path.split('/').pop()!.replace('.json', ''), text]))
const list = parseGameList(JSON.parse(byId.get('index') ?? 'null'))

describe('public/games/index.json', () => {
  test('is valid', () => {
    expect(list.ok).toBe(true)
  })

  test('lists every game file, and every listed game validates with a matching title', () => {
    if (!list.ok) throw new Error('invalid list')
    const files = [...byId.keys()].filter((id) => id !== 'index')
    expect(list.games.map((g) => g.id).sort()).toEqual(files.sort())
    for (const { id, title } of list.games) {
      const result = parseGame(JSON.parse(byId.get(id) ?? 'null'))
      expect(result.ok, id).toBe(true)
      if (result.ok) expect(result.game.title, id).toBe(title)
    }
  })

  test('rejects bad ids and empty lists', () => {
    expect(parseGameList([]).ok).toBe(false)
    expect(parseGameList([{ id: '../x', title: 'a' }]).ok).toBe(false)
    expect(parseGameList([{ id: 'a..b', title: 'a' }]).ok).toBe(false)
  })

  test('accepts dot-separated date-style ids', () => {
    expect(parseGameList([{ id: 'christmas_12.12.2026', title: 'Christmas' }]).ok).toBe(true)
  })
})
