import { TvBoard } from '../components/tv/TvBoard'
import { TvClue } from '../components/tv/TvClue'
import { TvScoreboard } from '../components/tv/TvScoreboard'
import { TvWinner } from '../components/tv/TvWinner'
import { et } from '../strings/et'
import { useTvSync } from '../sync/useTvSync'

/** Read-only audience display. It never dispatches game actions. */
export function TvGame() {
  const view = useTvSync()

  if (!view || view.phase === 'setup') {
    return (
      <main className="flex h-full flex-col items-center justify-center gap-[3vh]">
        <h1 className="text-gold text-tv-title font-bold">{et.title}</h1>
        <p className="text-tv-clue text-white/70">{view ? et.tv.waiting : et.tv.connecting}</p>
      </main>
    )
  }

  return (
    <main className="px-safe-x py-safe-y flex h-full flex-col gap-[2vh]">
      <div className="min-h-0 flex-1">
        {view.phase === 'board' && <TvBoard categories={view.categories} />}
        {view.phase === 'clue' && view.active && <TvClue clue={view.active} />}
        {view.phase === 'winner' && <TvWinner teams={view.teams} />}
      </div>
      {view.phase !== 'winner' && <TvScoreboard teams={view.teams} lockedOut={view.active?.lockedOut} />}
    </main>
  )
}
