export const THEMES = ['classic', 'christmas'] as const
export type ThemeId = (typeof THEMES)[number]

/** Used when nothing (valid) has been saved. */
export const DEFAULT_THEME: ThemeId = 'classic'

export const THEME_STORAGE_KEY = 'kuldvillak-theme'

/** Pure: anything that is not a known theme id (old, corrupt, missing) falls back to the default. */
export function parseTheme(raw: unknown): ThemeId {
  return THEMES.find((id) => id === raw) ?? DEFAULT_THEME
}

export function loadTheme(storage: Pick<Storage, 'getItem'> = localStorage): ThemeId {
  try {
    return parseTheme(storage.getItem(THEME_STORAGE_KEY))
  } catch {
    return DEFAULT_THEME // storage unavailable
  }
}

/** Never throws: a blocked storage must not break the game. */
export function saveTheme(theme: ThemeId, storage: Pick<Storage, 'setItem'> = localStorage): boolean {
  try {
    storage.setItem(THEME_STORAGE_KEY, theme)
    return true
  } catch {
    return false
  }
}
