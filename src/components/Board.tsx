import { useEffect, useRef, useState } from 'react'
import type { Game } from '../content/schema'
import { HIGHLIGHT_MS } from '../sync/protocol'
import { isClueUsed } from '../game/selectors'
import type { GameState } from '../game/types'

type Props = {
  game: Game
  state: Pick<GameState, 'usedClues'>
  onSelect: (categoryIndex: number, clueIndex: number) => void
  /** Fired when a tile is chosen, HIGHLIGHT_MS before onSelect, so the TV can highlight it too. */
  onHighlight?: (categoryIndex: number, clueIndex: number) => void
}

type Chosen = { c: number; i: number }

export function Board({ game, state, onSelect, onHighlight }: Props) {
  const [pending, setPending] = useState<Chosen | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  // The game state only changes after the highlight, so host, TV and the saved game stay in step.
  function select(c: number, i: number) {
    if (pending) return
    setPending({ c, i })
    onHighlight?.(c, i)
    timer.current = setTimeout(() => onSelect(c, i), HIGHLIGHT_MS)
  }

  return (
    <div
      className="grid h-full gap-2"
      style={{ gridTemplateColumns: `repeat(${game.categories.length}, minmax(0, 1fr))` }}
    >
      {game.categories.map((category, c) => (
        <div key={c} className="flex flex-col gap-2">
          <div className="tile-header flex min-h-16 items-center justify-center px-2 text-center text-base leading-tight font-bold uppercase">
            {category.name}
          </div>
          {category.clues.map((clue, i) => {
            const used = isClueUsed(state, c, i)
            const chosen = pending?.c === c && pending.i === i
            return (
              <button
                key={i}
                type="button"
                disabled={used}
                aria-busy={chosen || undefined}
                onClick={() => select(c, i)}
                className={`tile tile-value ${chosen ? 'tile-selected' : ''} ${pending && !chosen ? 'pointer-events-none' : ''} flex-1 text-4xl font-bold transition duration-150 ease-out enabled:cursor-pointer enabled:hover:brightness-125 enabled:active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-gold disabled:opacity-15`}
              >
                {used ? '' : clue.value}
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )
}
