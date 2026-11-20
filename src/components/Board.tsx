import type { Game } from '../content/schema'
import { isClueUsed } from '../game/selectors'
import type { GameState } from '../game/types'

type Props = {
  game: Game
  state: Pick<GameState, 'usedClues'>
  onSelect: (categoryIndex: number, clueIndex: number) => void
}

export function Board({ game, state, onSelect }: Props) {
  return (
    <div className="grid h-full grid-cols-5 gap-2">
      {game.categories.map((category, c) => (
        <div key={c} className="flex flex-col gap-2">
          <div className="tile-header flex min-h-16 items-center justify-center px-2 text-center text-base leading-tight font-bold uppercase">
            {category.name}
          </div>
          {category.clues.map((clue, i) => {
            const used = isClueUsed(state, c, i)
            return (
              <button
                key={i}
                type="button"
                disabled={used}
                onClick={() => onSelect(c, i)}
                className="tile tile-value flex-1 text-4xl font-bold transition duration-150 ease-out enabled:cursor-pointer enabled:hover:brightness-125 enabled:active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-gold disabled:opacity-15"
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
