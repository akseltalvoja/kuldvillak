import { allCluesUsed, canUndo } from '../game/selectors'
import type { Action, GameState } from '../game/types'
import { CLUE_VALUES } from '../content/schema'
import { ThemeSwitch } from './ThemeSwitch'
import { TvStatus } from './TvStatus'
import { et } from '../strings/et'

type Props = {
  title?: string
  game: GameState
  dispatch: (action: Action) => void
  tvConnected: boolean
}

const button = 'btn px-3 py-1.5 text-sm'

export function HostBar({ title, game, dispatch, tvConnected }: Props) {
  const undoable = canUndo(game)
  const done = allCluesUsed(game)

  function finish() {
    const left = game.categoryCount * CLUE_VALUES.length - game.usedClues.length
    const message = left > 0 ? et.host.confirmFinishEarly(left) : et.host.confirmFinish
    if (window.confirm(message)) dispatch({ type: 'finishGame' })
  }

  function newGame() {
    if (window.confirm(et.host.confirmNewGame)) dispatch({ type: 'newGame' })
  }

  return (
    <header className="flex flex-wrap items-center gap-3">
      <h1 className="font-display text-gold mr-auto text-3xl font-bold tracking-wide uppercase">{title ?? et.title}</h1>
      <ThemeSwitch />
      <TvStatus connected={tvConnected} />
      {done && game.phase === 'board' && <span className="font-semibold text-green-400">{et.host.allUsed}</span>}
      <button type="button" className={button} disabled={!undoable} onClick={() => dispatch({ type: 'undo' })}>
        ↶ {et.host.undo}
      </button>
      <button type="button" className={button} onClick={() => dispatch({ type: 'toggleMute' })}>
        {game.muted ? `🔇 ${et.host.unmute}` : `🔊 ${et.host.mute}`}
      </button>
      {game.phase === 'board' && (
        <button type="button" className={done ? `${button} btn-gold` : button} onClick={finish}>
          {et.host.finish}
        </button>
      )}
      <button type="button" className={button} onClick={newGame}>
        {et.host.newGame}
      </button>
    </header>
  )
}
