import { allCluesUsed, canUndo } from '../game/selectors'
import type { Action, GameState } from '../game/types'
import { TvStatus } from './TvStatus'
import { et } from '../strings/et'

type Props = {
  title?: string
  game: GameState
  dispatch: (action: Action) => void
  tvConnected: boolean
}

const button = 'cursor-pointer rounded bg-white/15 px-3 py-1.5 text-sm font-semibold hover:bg-white/25 disabled:cursor-default disabled:opacity-30'

export function HostBar({ title, game, dispatch, tvConnected }: Props) {
  const undoable = canUndo(game)
  const done = allCluesUsed(game)

  function finish() {
    const left = 25 - game.usedClues.length
    const message = left > 0 ? et.host.confirmFinishEarly(left) : et.host.confirmFinish
    if (window.confirm(message)) dispatch({ type: 'finishGame' })
  }

  function newGame() {
    if (window.confirm(et.host.confirmNewGame)) dispatch({ type: 'newGame' })
  }

  return (
    <header className="flex flex-wrap items-center gap-3">
      <h1 className="text-gold mr-auto text-2xl font-bold">{title ?? et.title}</h1>
      <TvStatus connected={tvConnected} />
      {done && game.phase === 'board' && <span className="font-semibold text-green-400">{et.host.allUsed}</span>}
      <button type="button" className={button} disabled={!undoable} onClick={() => dispatch({ type: 'undo' })}>
        ↶ {et.host.undo}
      </button>
      <button type="button" className={button} onClick={() => dispatch({ type: 'toggleMute' })}>
        {game.muted ? `🔇 ${et.host.unmute}` : `🔊 ${et.host.mute}`}
      </button>
      {game.phase === 'board' && (
        <button type="button" className={done ? `${button} !bg-gold !text-black` : button} onClick={finish}>
          {et.host.finish}
        </button>
      )}
      <button type="button" className={button} onClick={newGame}>
        {et.host.newGame}
      </button>
    </header>
  )
}
