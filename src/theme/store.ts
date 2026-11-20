import { create } from 'zustand'
import { loadTheme, parseTheme, saveTheme, THEME_STORAGE_KEY, type ThemeId } from './themes'

type ThemeStore = { theme: ThemeId; setTheme: (theme: ThemeId) => void }

const FADE_MS = 350
let fadeTimer: ReturnType<typeof setTimeout> | undefined

function apply(theme: ThemeId, fade: boolean) {
  const root = document.documentElement
  if (fade) {
    root.classList.add('theme-fade')
    clearTimeout(fadeTimer)
    fadeTimer = setTimeout(() => root.classList.remove('theme-fade'), FADE_MS)
  }
  root.dataset.theme = theme
}

/** UI preference only: deliberately not part of GameState, so switching never touches the game or its save. */
export const useThemeStore = create<ThemeStore>((set) => ({
  theme: loadTheme(),
  setTheme: (theme) => {
    saveTheme(theme)
    set({ theme })
  },
}))

// Set before first render to avoid a flash of the wrong theme.
apply(useThemeStore.getState().theme, false)

useThemeStore.subscribe((state, prev) => {
  if (state.theme !== prev.theme) apply(state.theme, true)
})

// The host and TV are separate windows on one origin: a change in one reaches the other here.
window.addEventListener('storage', (e) => {
  if (e.key === THEME_STORAGE_KEY) useThemeStore.setState({ theme: parseTheme(e.newValue) })
})
