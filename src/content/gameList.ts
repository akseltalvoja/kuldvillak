import { z } from 'zod'
import { et } from '../strings/et'

const GameListSchema = z
  .array(z.object({ id: z.string().regex(/^[\w-]+(?:\.[\w-]+)*$/), title: z.string().trim().min(1) }))
  .min(1)

export type GameListEntry = z.infer<typeof GameListSchema>[number]
export type GameListResult = { ok: true; games: GameListEntry[] } | { ok: false; error: string }

export function parseGameList(raw: unknown): GameListResult {
  const result = GameListSchema.safeParse(raw)
  return result.success ? { ok: true, games: result.data } : { ok: false, error: et.setup.gameListInvalid }
}

export async function loadGameList(): Promise<GameListResult> {
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}games/index.json`)
    if (!response.ok) return { ok: false, error: et.setup.gameListInvalid }
    return parseGameList(await response.json())
  } catch {
    return { ok: false, error: et.setup.gameListInvalid }
  }
}
