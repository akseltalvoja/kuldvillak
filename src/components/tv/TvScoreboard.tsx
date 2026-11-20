import type { Team } from '../../game/types'
import { AnimatedNumber } from './AnimatedNumber'

export function TvScoreboard({ teams, lockedOut = [] }: { teams: Team[]; lockedOut?: string[] }) {
  return (
    <ul className="flex gap-[1vw]">
      {teams.map((team) => (
        <li
          key={team.id}
          className={`min-w-0 flex-1 panel border-l-[0.6vw] bg-black/40 px-[1vw] py-[0.8vh] transition-opacity duration-300 ${lockedOut.includes(team.id) ? 'opacity-40' : ''}`}
          style={{ borderLeftColor: team.color }}
        >
          <div className="text-tv-label truncate font-semibold text-white/80">{team.name}</div>
          <div className={`font-display text-tv-score font-bold tabular-nums ${team.score < 0 ? 'text-red-400' : 'text-gold'}`}><AnimatedNumber value={team.score} /></div>
        </li>
      ))}
    </ul>
  )
}
