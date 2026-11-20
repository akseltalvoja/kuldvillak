import { useEffect, useState } from 'react'
import { et } from '../../strings/et'

const HINT_MS = 12000

/** Setup aids for the person at the TV: enable sound (needs a click) and the F11 reminder. */
export function TvControls({ soundOn, onEnableSound }: { soundOn: boolean; onEnableSound: () => void }) {
  const [showHint, setShowHint] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => setShowHint(false), HINT_MS)
    return () => clearTimeout(timer)
  }, [])

  // innerHeight equals the screen height in F11 fullscreen, so the hint is pointless then.
  const fullscreen = typeof window !== 'undefined' && window.innerHeight >= window.screen.height
  if (soundOn && (!showHint || fullscreen)) return null

  return (
    <div className="text-tv-label fixed bottom-[0.6vh] left-[1vw] z-40 flex items-center gap-[1vw]">
      {!soundOn && (
        <button type="button" onClick={onEnableSound} className="bg-gold cursor-pointer rounded px-[1vw] py-[0.4vh] font-bold text-black hover:brightness-110">
          {et.tv.enableSound}
        </button>
      )}
      {showHint && !fullscreen && <span className="text-white/70">{et.tv.fullscreenHint}</span>}
    </div>
  )
}
