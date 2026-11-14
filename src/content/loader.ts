import { et } from '../strings/et'
import { parseGame, type LoadResult } from './validate'

export function gameUrl(gameId: string): string {
  return `${import.meta.env.BASE_URL}games/${gameId}.json`
}

export async function loadGame(gameId: string): Promise<LoadResult> {
  const url = gameUrl(gameId)

  let response: Response
  try {
    response = await fetch(url)
  } catch {
    return { ok: false, errors: [et.content.fetchFailed(url)] }
  }
  if (!response.ok) return { ok: false, errors: [et.content.badStatus(url, response.status)] }

  let raw: unknown
  try {
    raw = await response.json()
  } catch {
    // Vite serves index.html for unknown paths, so a missing file also lands here.
    return { ok: false, errors: [et.content.invalidJson(url)] }
  }
  return parseGame(raw)
}

/** Resolves a clue image path (relative to public/) to a URL. */
export function assetUrl(path: string): string {
  return `${import.meta.env.BASE_URL}${path}`
}
