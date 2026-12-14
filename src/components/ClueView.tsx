import { motion, useReducedMotion } from 'framer-motion'
import type { Category, Clue } from '../content/schema'
import { allTeamsLockedOut } from '../game/selectors'
import type { Action, ActiveClue, Team } from '../game/types'
import { et } from '../strings/et'
import { ClueImage } from './ClueImage'
import { tileOrigin } from './tv/tileOrigin'

type Props = {
  category: Category
  clue: Clue
  active: ActiveClue
  categoryCount: number
  teams: Team[]
  dispatch: (action: Action) => void
}

/** Host-only clue screen. Shows the answer privately; the TV decides what is public from `active.answerPublic`. */
export function ClueView({ category, clue, active, categoryCount, teams, dispatch }: Props) {
  const everyoneOut = allTeamsLockedOut({ teams, active })
  const reduce = useReducedMotion()

  return (
    <motion.div
      // Opens out of the tile that was just highlighted, like the TV does.
      initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.3 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      style={{ transformOrigin: tileOrigin(active.categoryIndex, active.clueIndex, categoryCount) }}
      className="flex h-full min-h-0 flex-col gap-4"
    >
      <div className="font-display text-gold text-lg font-bold tracking-wide uppercase">
        {category.name} · {active.value}
      </div>

      <div className="panel-board flex min-h-0 flex-1 flex-col items-center justify-center gap-4 overflow-auto p-6 text-center">
        <p className="text-4xl leading-snug font-semibold">{clue.question}</p>
        {clue.image && <ClueImage key={clue.image} path={clue.image} className="max-h-[24vh]" />}
      </div>

      <div className="rounded-xl border border-dashed border-amber-300/60 bg-black/30 p-4">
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
          const awarded = active.correctTeamId === team.id
          return (
            <div key={team.id} className={`panel border-l-8 p-3 ${awarded ? 'score-winner' : ''}`} style={{ borderLeftColor: team.color }}>
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <span className="truncate font-semibold">{team.name}</span>
                <span className={`font-display text-xl font-bold tabular-nums ${team.score < 0 ? 'text-red-400' : 'text-gold'}`}>{team.score}</span>
              </div>
              {awarded ? (
                <div className="text-good font-bold">{et.clue.awarded}</div>
              ) : active.correctTeamId ? null : locked ? (
                <div className="text-sm text-white/50">{et.clue.lockedOut}</div>
              ) : (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => dispatch({ type: 'answerCorrect', teamId: team.id })}
                    className="btn btn-good flex-1 px-2 font-bold"
                  >
                    {et.clue.correct} +{active.value}
                  </button>
                  <button
                    type="button"
                    onClick={() => dispatch({ type: 'answerWrong', teamId: team.id })}
                    className="btn btn-bad flex-1 px-2 font-bold"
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
          className="btn btn-gold font-bold"
        >
          {et.clue.showAnswer}
        </button>
        <button
          type="button"
          onClick={() => dispatch({ type: 'closeClue' })}
          className={`btn font-bold ${everyoneOut || active.answerPublic ? 'btn-gold' : ''}`}
        >
          {active.answerPublic ? et.clue.done : et.clue.nobody}
        </button>
        <button type="button" onClick={() => dispatch({ type: 'cancelClue' })} className="btn bg-transparent text-white/70 hover:bg-white/10 hover:text-white">
          {et.clue.cancel}
        </button>
      </div>
    </motion.div>
  )
}
