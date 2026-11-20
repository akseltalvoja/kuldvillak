import type { Category, Clue } from '../content/schema'
import { allTeamsLockedOut } from '../game/selectors'
import type { Action, ActiveClue, Team } from '../game/types'
import { et } from '../strings/et'
import { ClueImage } from './ClueImage'

type Props = {
  category: Category
  clue: Clue
  active: ActiveClue
  teams: Team[]
  dispatch: (action: Action) => void
}

/** Host-only clue screen. Shows the answer privately; the TV decides what is public from `active.answerPublic`. */
export function ClueView({ category, clue, active, teams, dispatch }: Props) {
  const everyoneOut = allTeamsLockedOut({ teams, active })

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <div className="text-gold text-sm font-bold uppercase">
        {category.name} · {active.value}
      </div>

      <div className="bg-board flex min-h-0 flex-1 flex-col items-center justify-center gap-4 overflow-auto rounded-lg p-6 text-center">
        <p className="text-3xl leading-snug font-semibold">{clue.question}</p>
        {clue.image && <ClueImage key={clue.image} path={clue.image} className="max-h-[24vh]" />}
      </div>

      <div className="rounded-lg border border-dashed border-amber-300/60 bg-black/30 p-4">
        <div className="mb-1 flex items-center justify-between text-xs font-bold text-amber-300 uppercase">
          <span>
            {et.clue.answer} · {et.clue.hostOnly}
          </span>
          {active.answerPublic && <span className="text-green-400">{et.clue.answerShown}</span>}
        </div>
        <p className="text-2xl font-semibold">{clue.answer}</p>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(11rem,1fr))] gap-3">
        {teams.map((team) => {
          const locked = active.lockedOut.includes(team.id)
          return (
            <div key={team.id} className="rounded-lg border-l-8 bg-black/30 p-3" style={{ borderLeftColor: team.color }}>
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <span className="truncate font-semibold">{team.name}</span>
                <span className={`font-bold tabular-nums ${team.score < 0 ? 'text-red-400' : 'text-gold'}`}>{team.score}</span>
              </div>
              {locked ? (
                <div className="text-sm text-white/50">{et.clue.lockedOut}</div>
              ) : (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => dispatch({ type: 'answerCorrect', teamId: team.id })}
                    className="bg-xmas-green flex-1 cursor-pointer rounded px-2 py-2 font-bold hover:brightness-125"
                  >
                    {et.clue.correct} +{active.value}
                  </button>
                  <button
                    type="button"
                    onClick={() => dispatch({ type: 'answerWrong', teamId: team.id })}
                    className="bg-xmas-red flex-1 cursor-pointer rounded px-2 py-2 font-bold hover:brightness-125"
                  >
                    {et.clue.wrong} −{active.value}
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {everyoneOut && <p className="text-amber-300">{et.clue.allLockedOut}</p>}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={active.answerPublic}
          onClick={() => dispatch({ type: 'revealAnswer' })}
          className="bg-gold cursor-pointer rounded px-4 py-2 font-bold text-black enabled:hover:brightness-110 disabled:cursor-default disabled:opacity-40"
        >
          {et.clue.showAnswer}
        </button>
        <button
          type="button"
          onClick={() => dispatch({ type: 'closeClue' })}
          className={`cursor-pointer rounded px-4 py-2 font-bold hover:brightness-125 ${everyoneOut ? 'bg-gold text-black' : 'bg-white/15'}`}
        >
          {active.answerPublic ? et.clue.done : et.clue.nobody}
        </button>
        <button type="button" onClick={() => dispatch({ type: 'cancelClue' })} className="cursor-pointer rounded px-4 py-2 text-white/70 hover:text-white">
          {et.clue.cancel}
        </button>
      </div>
    </div>
  )
}
