import { rankedTeams, winners } from '../../game/selectors'
import type { Team } from '../../game/types'
import { et } from '../../strings/et'
import { Confetti } from '../Confetti'
import { AnimatedNumber } from './AnimatedNumber'

export function TvWinner({ teams }: { teams: Team[] }) {
  const top = winners({ teams })
  return (
    <div className="flex h-full flex-col items-center justify-center gap-[3vh]">
      <Confetti />
      <h2 className="text-gold text-tv-title font-bold">{et.tv.winnerTitle}</h2>
      <p className="text-tv-clue">
        {top.length > 1 ? et.winner.tie : et.winner.winner}: <strong>{top.map((t) => t.name).join(', ')}</strong>
      </p>
      <ol className="w-[50vw] space-y-[1vh]">
        {rankedTeams({ teams }).map((team) => (
          <li key={team.id} className="text-tv-score flex justify-between rounded border-l-[0.6vw] bg-black/40 px-[1.5vw] py-[1vh]" style={{ borderLeftColor: team.color }}>
            <span>{team.name}</span>
            <span className={`font-bold tabular-nums ${team.score < 0 ? 'text-red-400' : 'text-gold'}`}><AnimatedNumber value={team.score} /></span>
          </li>
        ))}
      </ol>
    </div>
  )
}
