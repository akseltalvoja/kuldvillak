import { useThemeStore } from '../theme/store'
import { Lights } from './Lights'
import { Snow } from './Snow'

/** Per-theme ambient decoration. Classic has none; Christmas adds lights (and snow on the TV only). */
export function ThemeDecor({ compact = false, snow = false }: { compact?: boolean; snow?: boolean }) {
  const theme = useThemeStore((s) => s.theme)
  if (theme !== 'christmas') return null
  return (
    <>
      <Lights compact={compact} />
      {snow && <Snow />}
    </>
  )
}
