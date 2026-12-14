import { MotionConfig } from 'framer-motion'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createSoundPlayer, type SoundKind } from '../audio/sounds'
import { ThemeDecor } from '../components/ThemeDecor'
import { TvBoard } from '../components/tv/TvBoard'
import { TvClue } from '../components/tv/TvClue'
import { TvControls } from '../components/tv/TvControls'
import { TvScoreboard } from '../components/tv/TvScoreboard'
import { TvWinner } from '../components/tv/TvWinner'
import { et } from '../strings/et'
import { HIGHLIGHT_MS, type TileRef } from '../sync/protocol'
import { useTvSync } from '../sync/useTvSync'
import { useThemeStore } from '../theme/store'

/** Read-only audience display. It never dispatches game actions. */
export function TvGame() {
  const [player] = useState(createSoundPlayer)
  const [soundOn, setSoundOn] = useState(false)
  const mutedRef = useRef(false)

  const onSound = useCallback(
    (kind: SoundKind) => {
      if (!mutedRef.current) player.play(kind)
    },
    [player],
  )
  const [highlight, setHighlight] = useState<TileRef | null>(null)
  const view = useTvSync(onSound, setHighlight)

  // The board unmounts when the clue opens; this timeout only covers a highlight that never led to one.
  useEffect(() => {
    if (!highlight) return
    const timer = setTimeout(() => setHighlight(null), HIGHLIGHT_MS * 2)
    return () => clearTimeout(timer)
  }, [highlight])

  useEffect(() => {
    mutedRef.current = view?.muted ?? false
  }, [view?.muted])

  useEffect(() => {
    if (view?.theme) useThemeStore.setState({ theme: view.theme })
  }, [view?.theme])

  async function enableSound() {
    await player.enable()
    setSoundOn(true)
    player.play('correct') // audible confirmation that the TV speakers work
  }

  const waiting = !view || view.phase === 'setup'

  return (
    <MotionConfig reducedMotion="user">
      <ThemeDecor snow />
      <TvControls soundOn={soundOn} onEnableSound={() => void enableSound()} />
      {waiting ? (
        <main className="flex h-full flex-col items-center justify-center gap-[3vh]">
          <h1 className="font-display text-gold text-tv-title font-bold tracking-wide uppercase">{et.title}</h1>
          <p className="text-tv-clue text-white/70">{view ? et.tv.waiting : et.tv.connecting}</p>
        </main>
      ) : (
        <main className="px-safe-x py-safe-y flex h-full flex-col gap-[2vh]">
          <div className="min-h-0 flex-1">
            {view.phase === 'board' && <TvBoard categories={view.categories} highlight={highlight} />}
            {view.phase === 'clue' && view.active && <TvClue clue={view.active} categoryCount={view.categories.length} />}
            {view.phase === 'winner' && <TvWinner teams={view.teams} />}
          </div>
          {view.phase !== 'winner' && <TvScoreboard teams={view.teams} lockedOut={view.active?.lockedOut} correctTeamId={view.active?.correctTeamId} />}
        </main>
      )}
    </MotionConfig>
  )
}
