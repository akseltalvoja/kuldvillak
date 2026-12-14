import { useEffect, useRef, useState } from 'react'
import { ThemeSwitch } from '../components/ThemeSwitch'
import { TvStatus } from '../components/TvStatus'
import { ContentError } from '../components/ContentError'
import { contentHash } from '../content/fingerprint'
import { loadGameList, type GameListEntry } from '../content/gameList'
import { loadGame } from '../content/loader'
import { TEAM_COLORS, validateTeams, type TeamProblem } from '../game/teams'
import { MAX_TEAMS, MIN_TEAMS, type TeamInput } from '../game/types'
import { et } from '../strings/et'

type Row = { key: number; name: string; color: string }

type Props = {
  notice?: string
  tvConnected: boolean
  onStart: (gameId: string, hash: string, categoryCount: number, teams: TeamInput[]) => void
}

function describeProblem(problem: TeamProblem): string {
  const p = et.setup.problems
  switch (problem.code) {
    case 'tooFew':
      return p.tooFew
    case 'tooMany':
      return p.tooMany
    case 'emptyName':
      return p.emptyName(problem.index + 1)
    case 'duplicateName':
      return p.duplicateName(problem.index + 1)
    case 'missingColor':
      return p.missingColor(problem.index + 1)
  }
}

function freeColor(rows: Row[], after?: string): string {
  const used = new Set(rows.map((r) => r.color))
  const start = after ? TEAM_COLORS.indexOf(after as (typeof TEAM_COLORS)[number]) + 1 : 0
  for (let n = 0; n < TEAM_COLORS.length; n++) {
    const color = TEAM_COLORS[(start + n) % TEAM_COLORS.length]
    if (!used.has(color)) return color
  }
  return TEAM_COLORS[start % TEAM_COLORS.length]
}

export function SetupScreen({ notice, tvConnected, onStart }: Props) {
  const nextKey = useRef(3)
  const [rows, setRows] = useState<Row[]>([
    { key: 1, name: et.setup.defaultName(1), color: TEAM_COLORS[0] },
    { key: 2, name: et.setup.defaultName(2), color: TEAM_COLORS[1] },
  ])
  const [games, setGames] = useState<GameListEntry[]>([])
  const [gameListError, setGameListError] = useState<string | null>(null)
  const [gameId, setGameId] = useState('')
  const [problems, setProblems] = useState<TeamProblem[]>([])
  const [contentErrors, setContentErrors] = useState<string[] | null>(null)
  const [checking, setChecking] = useState(false)

  useEffect(() => {
    let cancelled = false
    void loadGameList().then((result) => {
      if (cancelled) return
      if (result.ok) {
        setGames(result.games)
        setGameId((current) => current || result.games[0].id)
      } else {
        setGameListError(result.error)
      }
    })
    return () => {
      cancelled = true
    }
  }, [])

  function update(key: number, patch: Partial<Row>) {
    setRows((r) => r.map((row) => (row.key === key ? { ...row, ...patch } : row)))
  }

  function addTeam() {
    setRows((r) => [...r, { key: nextKey.current++, name: et.setup.defaultName(r.length + 1), color: freeColor(r) }])
  }

  async function start() {
    const found = validateTeams(rows)
    setProblems(found)
    if (found.length > 0) return

    setChecking(true)
    const result = await loadGame(gameId)
    setChecking(false)
    if (!result.ok) {
      setContentErrors(result.errors)
      return
    }
    onStart(gameId, contentHash(result.game), result.game.categories.length, rows.map(({ name, color }) => ({ name, color })))
  }

  if (contentErrors) {
    return (
      <ContentError errors={contentErrors}>
        <button type="button" onClick={() => setContentErrors(null)} className="btn">
          {et.common.back}
        </button>
      </ContentError>
    )
  }

  return (
    <main className="fade-in mx-auto flex h-full max-w-2xl flex-col justify-center gap-6 p-8">
      <h1 className="font-display text-gold text-5xl font-bold tracking-wide uppercase">
        {et.title}: {et.setup.title}
      </h1>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <TvStatus connected={tvConnected} />
        <ThemeSwitch />
      </div>

      {notice && <p className="notice">{notice}</p>}

      <section className="flex flex-col gap-2">
        <label htmlFor="game-id" className="font-semibold">
          {et.setup.gameFile}
        </label>
        <select
          id="game-id"
          value={gameId}
          onChange={(e) => setGameId(e.target.value)}
          disabled={games.length === 0}
          className="field"
        >
          {games.map((g) => (
            <option key={g.id} value={g.id} className="text-black">
              {g.title}
            </option>
          ))}
        </select>
        {gameListError && <span className="text-red-300">{gameListError}</span>}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-semibold">{et.setup.teams}</h2>
        {rows.map((row, i) => (
          <div key={row.key} className="flex items-center gap-2">
            <button
              type="button"
              aria-label={et.setup.changeColor}
              title={et.setup.changeColor}
              onClick={() => update(row.key, { color: freeColor(rows.filter((r) => r.key !== row.key), row.color) })}
              className="h-10 w-10 shrink-0 cursor-pointer rounded-full border-2 border-white/60 transition-transform duration-150 hover:scale-110"
              style={{ backgroundColor: row.color }}
            />
            <input
              aria-label={et.setup.teamName(i + 1)}
              value={row.name}
              onChange={(e) => update(row.key, { name: e.target.value })}
              className="field flex-1"
            />
            <button
              type="button"
              disabled={rows.length <= MIN_TEAMS}
              onClick={() => setRows((r) => r.filter((x) => x.key !== row.key))}
              className="btn px-3 text-sm"
            >
              {et.setup.removeTeam}
            </button>
          </div>
        ))}
        <button
          type="button"
          disabled={rows.length >= MAX_TEAMS}
          onClick={addTeam}
          className="btn self-start px-3 text-sm"
        >
          + {et.setup.addTeam}
        </button>
      </section>

      {problems.length > 0 && (
        <ul className="list-disc space-y-1 pl-6 text-red-300">
          {problems.map((p, i) => (
            <li key={i}>{describeProblem(p)}</li>
          ))}
        </ul>
      )}

      <button
        type="button"
        disabled={checking || !gameId}
        onClick={() => void start()}
        className="btn btn-gold px-6 py-4 font-display text-3xl tracking-wide uppercase disabled:opacity-50"
      >
        {checking ? et.setup.checking : et.setup.start}
      </button>
    </main>
  )
}
