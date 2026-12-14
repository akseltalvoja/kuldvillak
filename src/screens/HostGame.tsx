import { useCallback, useEffect, useMemo, useState } from 'react'
import { Board } from '../components/Board'
import { ClueView } from '../components/ClueView'
import { ContentError } from '../components/ContentError'
import { HostBar } from '../components/HostBar'
import { Scoreboard } from '../components/Scoreboard'
import { WinnerSummary } from '../components/WinnerSummary'
import type { Game } from '../content/schema'
import { useGameContent, type ContentState } from '../content/useGameContent'
import { useGameStore } from '../game/store'
import type { Action, GameState } from '../game/types'
import { buildPublicView } from '../sync/publicView'
import { useHostSync } from '../sync/useHostSync'
import { et } from '../strings/et'
import { SetupScreen } from './SetupScreen'
import { useHostShortcuts } from './useHostShortcuts'
import { assetUrl } from '../content/loader'
import { contentHash } from '../content/fingerprint'
import { useThemeStore } from '../theme/store'

export function HostGame() {
  const game = useGameStore((s) => s.game)
  const restored = useGameStore((s) => s.restored)
  const storeDispatch = useGameStore((s) => s.dispatch)
  const theme = useThemeStore((s) => s.theme)
  const [showDiscardNotice, setShowDiscardNotice] = useState(restored === 'discarded')
  const content = useGameContent(game.phase === 'setup' ? null : game.gameId)
  const readyContent = content.status === 'ready' ? content.game : null
  const view = useMemo(() => buildPublicView(game, readyContent, theme), [game, readyContent, theme])
  const { tvConnected, sendSound, sendHighlight } = useHostSync(view)

  // The TV plays sounds only on real score changes, so undo and reloads stay silent.
  const dispatch = useCallback(
    (action: Action) => {
      const changed = storeDispatch(action)
      if (changed && action.type === 'answerCorrect') sendSound('correct')
      if (changed && action.type === 'answerWrong') sendSound('wrong')
    },
    [storeDispatch, sendSound],
  )
  useHostShortcuts(game, dispatch)

  // Warm the browser cache for the host's clue images.
  useEffect(() => {
    readyContent?.categories.forEach((c) => c.clues.forEach((clue) => clue.image && Object.assign(new Image(), { src: assetUrl(clue.image) })))
  }, [readyContent])

  if (game.phase === 'setup') {
    return (
      <SetupScreen
        notice={showDiscardNotice ? et.setup.discardedSave : undefined}
        tvConnected={tvConnected}
        onStart={(gameId, contentHash, categoryCount, teams) => {
          setShowDiscardNotice(false)
          dispatch({ type: 'startGame', gameId, contentHash, categoryCount, teams })
        }}
      />
    )
  }
  return <RunningGame content={content} game={game} dispatch={dispatch} tvConnected={tvConnected} onHighlight={(categoryIndex, clueIndex) => sendHighlight({ categoryIndex, clueIndex })} />
}

type HighlightHandler = (categoryIndex: number, clueIndex: number) => void
type RunningProps = { content: ContentState; game: GameState; dispatch: (action: Action) => void; tvConnected: boolean; onHighlight: HighlightHandler }

function RunningGame({ content, game, dispatch, tvConnected, onHighlight }: RunningProps) {
  if (content.status === 'loading' || content.status === 'idle') return <main className="p-8 text-2xl">{et.content.loading}</main>
  if (content.status === 'error') {
    return (
      <ContentError errors={[et.host.loadFailed, ...content.errors]}>
        <button type="button" onClick={() => dispatch({ type: 'newGame' })} className="btn">
          {et.host.newGame}
        </button>
      </ContentError>
    )
  }
  return <RunningBoard content={content.game} game={game} dispatch={dispatch} tvConnected={tvConnected} onHighlight={onHighlight} />
}

function RunningBoard({ content, game, dispatch, tvConnected, onHighlight }: { content: Game; game: GameState; dispatch: (action: Action) => void; tvConnected: boolean; onHighlight: HighlightHandler }) {
  const { active } = game
  const [dismissedChange, setDismissedChange] = useState(false)
  const contentChanged = !dismissedChange && game.contentHash !== contentHash(content)
  const clue = active ? content.categories[active.categoryIndex]?.clues[active.clueIndex] : undefined

  return (
    <main className="flex h-full flex-col gap-4 p-4">
      <HostBar title={content.title} game={game} dispatch={dispatch} tvConnected={tvConnected} />
      {contentChanged && (
        <div role="alert" className="notice flex items-center gap-3">
          <span className="flex-1">{et.host.contentChanged}</span>
          <button type="button" onClick={() => setDismissedChange(true)} className="btn px-3 py-1">
            {et.host.continueAnyway}
          </button>
        </div>
      )}

      <div className="min-h-0 flex-1">
        {game.phase === 'board' && (
          <Board game={content} state={game} onHighlight={onHighlight} onSelect={(categoryIndex, clueIndex) => dispatch({ type: 'selectClue', categoryIndex, clueIndex })} />
        )}
        {game.phase === 'clue' && active && clue && (
          <ClueView
            category={content.categories[active.categoryIndex]}
            clue={clue}
            active={active}
            categoryCount={content.categories.length}
            teams={game.teams}
            dispatch={dispatch}
          />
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
