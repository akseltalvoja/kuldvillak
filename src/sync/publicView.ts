import type { Game } from '../content/schema'
import { isClueUsed } from '../game/selectors'
import type { GameState } from '../game/types'
import { DEFAULT_THEME, type ThemeId } from '../theme/themes'
import type { PublicClue, PublicView } from './protocol'

/**
 * Pure: the only place that decides what the TV may see. Without content (setup, loading,
 * load error) the TV gets the 'setup' phase, which it renders as a waiting screen.
 */
export function buildPublicView(game: GameState, content: Game | null, theme: ThemeId = DEFAULT_THEME): PublicView {
  if (!content || game.phase === 'setup') {
    return { phase: 'setup', title: '', categories: [], teams: game.teams, active: null, muted: game.muted, theme }
  }

  const categories = content.categories.map((category, c) => ({
    name: category.name,
    values: category.clues.map((clue) => clue.value),
    used: category.clues.map((_, i) => isClueUsed(game, c, i)),
  }))

  return {
    phase: game.phase,
    title: content.title,
    categories,
    teams: game.teams,
    active: game.phase === 'clue' ? publicClue(game, content) : null,
    muted: game.muted,
    theme,
  }
}

function publicClue(game: GameState, content: Game): PublicClue | null {
  const { active } = game
  if (!active) return null
  const category = content.categories[active.categoryIndex]
  const clue = category?.clues[active.clueIndex]
  if (!category || !clue) return null

  const result: PublicClue = {
    categoryIndex: active.categoryIndex,
    clueIndex: active.clueIndex,
    categoryName: category.name,
    value: active.value,
    question: clue.question,
    lockedOut: active.lockedOut,
  }
  if (active.correctTeamId) result.correctTeamId = active.correctTeamId
  if (clue.image) result.image = clue.image
  if (active.answerPublic) result.answer = clue.answer
  return result
}
