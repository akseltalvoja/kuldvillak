import { z } from 'zod'
import { SOUND_KINDS } from '../audio/sounds'
import { PhaseSchema, TeamSchema } from '../game/types'
import { THEMES } from '../theme/themes'

/** TV pings this often; the host treats the TV as gone after TV_TIMEOUT_MS of silence. */
export const HEARTBEAT_MS = 2000
export const TV_TIMEOUT_MS = 5000
/** How long a chosen tile is highlighted (host and TV) before the clue opens. Matches the CSS animation. */
export const HIGHLIGHT_MS = 650

const PublicClueSchema = z.object({
  /** Board position, so the TV can zoom out of the right tile. */
  categoryIndex: z.number().int().min(0),
  clueIndex: z.number().int().min(0),
  categoryName: z.string(),
  value: z.number().int().positive(),
  question: z.string(),
  image: z.string().optional(),
  lockedOut: z.array(z.string()),
  correctTeamId: z.string().optional(),
  /** Present only once the host has revealed it. The TV must never receive it earlier. */
  answer: z.string().optional(),
})

const PublicCategorySchema = z.object({
  name: z.string(),
  values: z.array(z.number()),
  used: z.array(z.boolean()),
})

/** Everything the TV may render. Built by the host; contains no answers unless public. */
export const PublicViewSchema = z.object({
  phase: PhaseSchema,
  title: z.string(),
  categories: z.array(PublicCategorySchema),
  teams: z.array(TeamSchema),
  active: PublicClueSchema.nullable(),
  muted: z.boolean(),
  theme: z.enum(THEMES),
})

export const HostMessageSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('snapshot'), view: PublicViewSchema }),
  /** One-off event (not part of the state), so undo and reloads never replay a sound. */
  z.object({ type: z.literal('sound'), kind: z.enum(SOUND_KINDS) }),
  /** One-off too: the host is about to open this clue, so the TV highlights the tile. Carries no answer. */
  z.object({ type: z.literal('highlight'), categoryIndex: z.number().int().min(0), clueIndex: z.number().int().min(0) }),
])
export const TvMessageSchema = z.object({ type: z.enum(['hello', 'ping']) })

export type PublicView = z.infer<typeof PublicViewSchema>
export type TileRef = { categoryIndex: number; clueIndex: number }
export type PublicClue = z.infer<typeof PublicClueSchema>
export type HostMessage = z.infer<typeof HostMessageSchema>
export type TvMessage = z.infer<typeof TvMessageSchema>
