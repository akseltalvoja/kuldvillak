import { CLUE_VALUES } from '../../content/schema'

/** CSS transform-origin that points at a board tile, so the clue appears to zoom out of it. */
export function tileOrigin(categoryIndex: number, clueIndex: number, categoryCount: number): string {
  const x = ((categoryIndex + 0.5) / categoryCount) * 100
  // Row 0 of the board is the category header, so clue rows are shifted down by one.
  const y = ((clueIndex + 1.5) / (CLUE_VALUES.length + 1)) * 100
  return `${x.toFixed(1)}% ${y.toFixed(1)}%`
}
