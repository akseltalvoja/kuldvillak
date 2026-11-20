import { rankedTeams, winners } from '../game/selectors'
import type { Team } from '../game/types'
import { et } from '../strings/et'

export function WinnerSummary({ teams }: { teams: Team[] }) {
  const top = winners({ teams })
  return (
    <div className="fade-in flex h-full flex-col items-center justify-center gap-6">
      <h2 className="font-display text-gold text-6xl font-bold tracking-wide uppercase">{et.winner.title}</h2>
      <p className="text-3xl">
        {top.length > 1 ? et.winner.tie : et.winner.winner}: <strong>{top.map((t) => t.name).join(', ')}</strong>
      </p>
      <ol className="w-full max-w-md space-y-2">
        {rankedTeams({ teams }).map((team) => (
          <li key={team.id} className="flex justify-between panel border-l-8 px-4 py-2 text-xl" style={{ borderLeftColor: team.color }}>
            <span>{team.name}</span>
            <span className={`font-bold tabular-nums ${team.score < 0 ? 'text-red-400' : 'text-gold'}`}>{team.score}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
