import { MAX_TEAMS, MIN_TEAMS, type TeamInput } from './types'

/** Six distinct, festive team colors. Order is the default assignment order. */
export const TEAM_COLORS = ['#e63946', '#2a9d5c', '#f5c542', '#4dabf7', '#c77dff', '#ff9f43'] as const

export type TeamProblem =
  | { code: 'tooFew' }
  | { code: 'tooMany' }
  | { code: 'emptyName'; index: number }
  | { code: 'duplicateName'; index: number }
  | { code: 'missingColor'; index: number }

export function validateTeams(teams: readonly TeamInput[]): TeamProblem[] {
  const problems: TeamProblem[] = []
  if (teams.length < MIN_TEAMS) problems.push({ code: 'tooFew' })
  if (teams.length > MAX_TEAMS) problems.push({ code: 'tooMany' })

  const seen = new Set<string>()
  teams.forEach((team, index) => {
    const name = team.name.trim()
    if (!name) problems.push({ code: 'emptyName', index })
    else if (seen.has(name.toLowerCase())) problems.push({ code: 'duplicateName', index })
    else seen.add(name.toLowerCase())
    if (!team.color.trim()) problems.push({ code: 'missingColor', index })
  })
  return problems
}
