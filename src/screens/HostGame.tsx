import { useState } from 'react'
import { Board } from '../components/Board'
import { ClueView } from '../components/ClueView'
import { ContentError } from '../components/ContentError'
import { HostBar } from '../components/HostBar'
import { Scoreboard } from '../components/Scoreboard'
import { WinnerSummary } from '../components/WinnerSummary'
import type { Game } from '../content/schema'
import { useGameContent } from '../content/useGameContent'
import { useGameStore } from '../game/store'
import type { Action, GameState } from '../game/types'
import { et } from '../strings/et'
import { SetupScreen } from './SetupScreen'

export function HostGame() {
  const game = useGameStore((s) => s.game)
  const restored = useGameStore((s) => s.restored)
  const dispatch = useGameStore((s) => s.dispatch)
  const [showDiscardNotice, setShowDiscardNotice] = useState(restored === 'discarded')

  if (game.phase === 'setup') {
    return (
      <SetupScreen
        notice={showDiscardNotice ? et.setup.discardedSave : undefined}
        onStart={(gameId, teams) => {
          setShowDiscardNotice(false)
          dispatch({ type: 'startGame', gameId, teams })
        }}
      />
    )
  }
  return <RunningGame game={game} dispatch={dispatch} />
}

function RunningGame({ game, dispatch }: { game: GameState; dispatch: (action: Action) => void }) {
  const content = useGameContent(game.gameId)

  if (content.status === 'loading') return <main className="p-8 text-2xl">{et.content.loading}</main>
  if (content.status === 'error') {
    return (
      <ContentError errors={[et.host.loadFailed, ...content.errors]}>
        <button type="button" onClick={() => dispatch({ type: 'newGame' })} className="cursor-pointer rounded bg-white/15 px-4 py-2 font-semibold hover:bg-white/25">
          {et.host.newGame}
        </button>
      </ContentError>
    )
  }
  return <RunningBoard content={content.game} game={game} dispatch={dispatch} />
}

function RunningBoard({ content, game, dispatch }: { content: Game; game: GameState; dispatch: (action: Action) => void }) {
  const { active } = game
  const clue = active ? content.categories[active.categoryIndex]?.clues[active.clueIndex] : undefined

  return (
    <main className="flex h-full flex-col gap-4 p-4">
      <HostBar title={content.title} game={game} dispatch={dispatch} />

      <div className="min-h-0 flex-1">
        {game.phase === 'board' && (
          <Board game={content} state={game} onSelect={(categoryIndex, clueIndex, value) => dispatch({ type: 'selectClue', categoryIndex, clueIndex, value })} />
        )}
        {game.phase === 'clue' && active && clue && (
          <ClueView category={content.categories[active.categoryIndex]} clue={clue} active={active} teams={game.teams} dispatch={dispatch} />
        )}
        {game.phase === 'winner' && <WinnerSummary teams={game.teams} />}
      </div>

      {game.phase !== 'clue' && (
        <section aria-label={et.host.scoreboard}>
          <Scoreboard teams={game.teams} />
        </section>
      )}
    </main>
  )
}
