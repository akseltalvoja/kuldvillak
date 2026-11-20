import { describe, expect, it } from 'vitest'
import { DEFAULT_THEME, loadTheme, parseTheme, saveTheme, THEME_STORAGE_KEY } from '../src/theme/themes'

describe('theme persistence', () => {
  it('defaults to classic when nothing valid is saved', () => {
    expect(DEFAULT_THEME).toBe('classic')
    expect(parseTheme(null)).toBe('classic')
    expect(parseTheme('neon')).toBe('classic')
    expect(parseTheme(42)).toBe('classic')
  })

  it('accepts known themes', () => {
    expect(parseTheme('christmas')).toBe('christmas')
    expect(parseTheme('classic')).toBe('classic')
  })

  it('round-trips through storage', () => {
    const data = new Map<string, string>()
    const storage = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) }
    expect(saveTheme('christmas', storage)).toBe(true)
    expect(data.get(THEME_STORAGE_KEY)).toBe('christmas')
    expect(loadTheme(storage)).toBe('christmas')
  })

  it('survives unavailable storage', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
    }
    expect(loadTheme(broken)).toBe('classic')
    expect(saveTheme('christmas', broken)).toBe(false)
  })
})
