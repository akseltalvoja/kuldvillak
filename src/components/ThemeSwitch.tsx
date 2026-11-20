import { useThemeStore } from '../theme/store'
import { THEMES } from '../theme/themes'
import { et } from '../strings/et'

/** Segmented control; the active theme is highlighted. Switching never touches game state. */
export function ThemeSwitch() {
  const theme = useThemeStore((s) => s.theme)
  const setTheme = useThemeStore((s) => s.setTheme)

  return (
    <div role="radiogroup" aria-label={et.theme.label} className="inline-flex items-center gap-2 text-sm">
      <span className="text-white/60">{et.theme.label}</span>
      <div className="inline-flex rounded-lg bg-black/30 p-0.5 ring-1 ring-white/10">
        {THEMES.map((id) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={theme === id}
            onClick={() => setTheme(id)}
            className={`cursor-pointer rounded-md px-3 py-1 font-semibold transition duration-150 focus-visible:outline-2 focus-visible:outline-gold ${theme === id ? 'bg-gold text-black' : 'text-white/70 hover:bg-white/10 hover:text-white'}`}
          >
            {et.theme[id]}
          </button>
        ))}
      </div>
    </div>
  )
}
