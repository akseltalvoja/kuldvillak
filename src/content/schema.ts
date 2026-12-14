import { z } from 'zod'
import { et } from '../strings/et'

export const CATEGORY_COUNT = 5
export const MAX_CATEGORY_COUNT = 6
export const CLUE_VALUES = [100, 200, 300, 400, 500] as const

const text = z.string().trim().min(1)

/** Relative path only: no URL scheme, no leading slash, no parent traversal (game must work offline). */
const imagePath = z
  .string()
  .trim()
  .min(1)
  .refine((p) => !/^([a-z][a-z0-9+.-]*:|\/|\\)/i.test(p) && !p.split(/[\\/]/).includes('..'), {
    message: et.content.problem.imagePath,
  })

export const ClueSchema = z.object({
  value: z.number(),
  question: text,
  answer: text,
  image: imagePath.optional(),
})

export const CategorySchema = z
  .object({
    name: text,
    clues: z.array(ClueSchema).length(CLUE_VALUES.length),
  })
  .superRefine((category, ctx) => {
    category.clues.forEach((clue, i) => {
      const expected = CLUE_VALUES[i]
      if (clue.value !== expected) {
        ctx.addIssue({
          code: 'custom',
          path: ['clues', i, 'value'],
          message: et.content.problem.value(expected),
        })
      }
    })
  })

export const GameSchema = z.object({
  title: text,
  categories: z.array(CategorySchema).min(CATEGORY_COUNT).max(MAX_CATEGORY_COUNT),
})

export type Clue = z.infer<typeof ClueSchema>
export type Category = z.infer<typeof CategorySchema>
export type Game = z.infer<typeof GameSchema>
