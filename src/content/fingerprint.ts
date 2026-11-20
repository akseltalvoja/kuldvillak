import type { Game } from './schema'

/** FNV-1a over the canonical JSON. Not security-related: it only detects "the file changed since this game started". */
export function contentHash(game: Game): string {
  const text = JSON.stringify(game)
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(16)
}
