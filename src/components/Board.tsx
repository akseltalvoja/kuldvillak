import type { Game } from '../content/schema'
import { isClueUsed } from '../game/selectors'
import type { GameState } from '../game/types'

type Props = {
  game: Game
  state: Pick<GameState, 'usedClues'>
  onSelect: (categoryIndex: number, clueIndex: number, value: number) => void
}

export function Board({ game, state, onSelect }: Props) {
  return (
    <div className="grid h-full grid-cols-5 gap-2">
      {game.categories.map((category, c) => (
        <div key={c} className="flex flex-col gap-2">
          <div className="bg-board flex min-h-16 items-center justify-center rounded px-2 text-center text-sm font-bold uppercase">
            {category.name}
          </div>
          {category.clues.map((clue, i) => {
            const used = isClueUsed(state, c, i)
            return (
              <button
                key={i}
                type="button"
                disabled={used}
                onClick={() => onSelect(c, i, clue.value)}
                className="bg-board text-gold flex-1 rounded text-3xl font-bold transition enabled:cursor-pointer enabled:hover:brightness-125 disabled:opacity-15"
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
