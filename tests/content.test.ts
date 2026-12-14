import { describe, expect, test } from 'vitest'
import sampleGame from '../public/games/christmas-2026.json'
import { contentHash } from '../src/content/fingerprint'
import { parseGame } from '../src/content/validate'

function validGame(categoryCount = 5) {
  return {
    title: 'Test',
    categories: Array.from({ length: categoryCount }, (_, c) => ({
      name: `Kategooria ${c + 1}`,
      clues: [100, 200, 300, 400, 500].map((value) => ({ value, question: 'K?', answer: 'V' })),
    })),
  }
}

type Mutable = ReturnType<typeof validGame>

function errorsFor(mutate: (g: Mutable) => void): string[] {
  const g = validGame()
  mutate(g)
  const result = parseGame(g)
  if (result.ok) throw new Error('expected validation to fail')
  return result.errors
}

describe('parseGame', () => {
  test('accepts the bundled sample game', () => {
    expect(parseGame(sampleGame).ok).toBe(true)
  })

  test('accepts a valid game with an optional image', () => {
    const g = validGame()
    ;(g.categories[0].clues[0] as { image?: string }).image = 'images/kuusk.jpg'
    expect(parseGame(g).ok).toBe(true)
  })

  test('trims whitespace in strings', () => {
    const g = validGame()
    g.title = '  Pealkiri  '
    const result = parseGame(g)
    expect(result.ok && result.game.title).toBe('Pealkiri')
  })

  test('reports a missing answer with category name and clue number', () => {
    const errors = errorsFor((g) => {
      g.categories[2].clues[1].answer = ''
    })
    expect(errors).toEqual(['Kategooria 3 «Kategooria 3», vihje 2, vastus: ei tohi olla tühi'])
  })

  test('reports a missing field', () => {
    const errors = errorsFor((g) => {
      delete (g.categories[0].clues[0] as { question?: string }).question
    })
    expect(errors[0]).toContain('vihje 1, küsimus')
    expect(errors[0]).toContain('puudub')
  })

  test.each([5, 6])('accepts a game with %i categories', (categoryCount) => {
    expect(parseGame(validGame(categoryCount)).ok).toBe(true)
  })

  test.each([4, 7])('rejects a game with %i categories', (categoryCount) => {
    const result = parseGame(validGame(categoryCount))
    expect(result).toEqual({ ok: false, errors: ['Kategooriad: peab olema 5 või 6'] })
  })

  test('requires exactly 5 clues per category', () => {
    const errors = errorsFor((g) => {
      g.categories[1].clues.pop()
    })
    expect(errors).toEqual(['Kategooria 2 «Kategooria 2», vihjed: peab olema täpselt 5'])
  })

  test('requires clue values 100-500 in order', () => {
    const errors = errorsFor((g) => {
      g.categories[0].clues[2].value = 350
    })
    expect(errors).toEqual(['Kategooria 1 «Kategooria 1», vihje 3, väärtus: väärtus peab olema 300'])
  })

  test.each(['https://example.com/a.jpg', '/images/a.jpg', '../a.jpg', 'images/../../a.jpg', 'C:\\a.jpg'])(
    'rejects image path %s',
    (image) => {
      const errors = errorsFor((g) => {
        ;(g.categories[0].clues[0] as { image?: string }).image = image
      })
      expect(errors[0]).toContain('pilt')
    },
  )

  test('collects several errors at once', () => {
    const errors = errorsFor((g) => {
      g.title = ''
      g.categories[0].name = ''
      g.categories[4].clues[4].answer = ' '
    })
    expect(errors).toHaveLength(3)
  })

  test('handles non-object input without throwing', () => {
    for (const raw of [null, 42, 'x', [], undefined]) {
      const result = parseGame(raw)
      expect(result.ok).toBe(false)
    }
  })
})

describe('contentHash', () => {
  const base = {
    title: 'T',
    categories: Array.from({ length: 5 }, (_, c) => ({
      name: `K${c}`,
      clues: [100, 200, 300, 400, 500].map((value) => ({ value, question: 'q', answer: 'a' })),
    })),
  }
  const hashOf = (raw: unknown) => {
    const r = parseGame(raw)
    if (!r.ok) throw new Error('invalid fixture')
    return contentHash(r.game)
  }

  test('is stable and changes when any text changes', () => {
    expect(hashOf(base)).toBe(hashOf(structuredClone(base)))
    const edited = structuredClone(base)
    edited.categories[2].clues[3].answer = 'b'
    expect(hashOf(edited)).not.toBe(hashOf(base))
  })
})
