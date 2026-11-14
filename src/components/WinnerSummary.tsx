import { rankedTeams, winners } from '../game/selectors'
import type { Team } from '../game/types'
import { et } from '../strings/et'

export function WinnerSummary({ teams }: { teams: Team[] }) {
  const top = winners({ teams })
  return (
    <div className="flex h-full flex-col items-center justify-center gap-6">
      <h2 className="text-gold text-5xl font-bold">{et.winner.title}</h2>
      <p className="text-3xl">
        {top.length > 1 ? et.winner.tie : et.winner.winner}: <strong>{top.map((t) => t.name).join(', ')}</strong>
      </p>
      <ol className="w-full max-w-md space-y-2">
        {rankedTeams({ teams }).map((team) => (
          <li key={team.id} className="flex justify-between rounded border-l-8 bg-black/30 px-4 py-2 text-xl" style={{ borderLeftColor: team.color }}>
            <span>{team.name}</span>
            <span className={`font-bold tabular-nums ${team.score < 0 ? 'text-red-400' : 'text-gold'}`}>{team.score}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
