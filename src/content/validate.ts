import type { z } from 'zod'
import { et } from '../strings/et'
import { CATEGORY_COUNT, CLUE_VALUES, GameSchema, MAX_CATEGORY_COUNT, type Game } from './schema'

export type LoadResult = { ok: true; game: Game } | { ok: false; errors: string[] }

type Issue = z.core.$ZodIssue

const T = et.content

function categoryName(raw: unknown, index: number): string | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined
  const categories = (raw as { categories?: unknown }).categories
  if (!Array.isArray(categories)) return undefined
  const name = (categories[index] as { name?: unknown } | undefined)?.name
  return typeof name === 'string' && name.trim() ? name.trim() : undefined
}

function fieldLabel(field: PropertyKey): string {
  const known = T.field as Record<string, string>
  return known[String(field)] ?? String(field)
}

function describeLocation(path: readonly PropertyKey[], raw: unknown): string {
  const [first, index, section, clueIndex, field] = path
  if (first === undefined) return T.where.root
  if (first === 'title') return T.where.title
  if (first !== 'categories' || typeof index !== 'number') return T.where.categories

  const parts = [T.where.category(index + 1, categoryName(raw, index))]
  if (section === 'name') parts.push(T.field.name)
  if (section === 'clues') {
    if (typeof clueIndex !== 'number') parts.push(T.where.clues)
    else parts.push(T.where.clue(clueIndex + 1))
    if (field !== undefined) parts.push(fieldLabel(field))
  }
  return parts.join(', ')
}

function describeProblem(issue: Issue, path: readonly PropertyKey[]): string {
  switch (issue.code) {
    case 'invalid_type':
      return T.problem.missing
    case 'too_small':
    case 'too_big':
      if (issue.origin === 'array') {
        return path[0] === 'categories' && path.length === 1
          ? T.problem.categoryCount(CATEGORY_COUNT, MAX_CATEGORY_COUNT)
          : T.problem.count(CLUE_VALUES.length)
      }
      return T.problem.empty
    default:
      return issue.message
  }
}

export function formatIssues(issues: readonly Issue[], raw: unknown): string[] {
  return issues.map((issue) => `${describeLocation(issue.path, raw)}: ${describeProblem(issue, issue.path)}`)
}

export function parseGame(raw: unknown): LoadResult {
  const result = GameSchema.safeParse(raw)
  if (result.success) return { ok: true, game: result.data }
  return { ok: false, errors: formatIssues(result.error.issues, raw) }
}
