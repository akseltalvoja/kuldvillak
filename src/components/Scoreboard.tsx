import type { Team } from '../game/types'

type Props = {
  teams: Team[]
  /** Team ids that cannot answer the current clue. */
  lockedOut?: string[]
}

export function Scoreboard({ teams, lockedOut = [] }: Props) {
  return (
    <ul className="flex flex-wrap gap-3">
      {teams.map((team) => (
        <li
          key={team.id}
          className={`min-w-40 flex-1 rounded-lg border-l-8 bg-black/30 px-4 py-2 ${lockedOut.includes(team.id) ? 'opacity-50' : ''}`}
          style={{ borderLeftColor: team.color }}
        >
          <div className="truncate text-sm font-semibold text-white/80">{team.name}</div>
          <div className={`text-3xl font-bold tabular-nums ${team.score < 0 ? 'text-red-400' : 'text-gold'}`}>{team.score}</div>
        </li>
      ))}
    </ul>
  )
}
