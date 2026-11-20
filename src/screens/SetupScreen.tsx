import { useEffect, useRef, useState } from 'react'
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
  onStart: (gameId: string, hash: string, teams: TeamInput[]) => void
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
    onStart(gameId, contentHash(result.game), rows.map(({ name, color }) => ({ name, color })))
  }

  if (contentErrors) {
    return (
      <ContentError errors={contentErrors}>
        <button type="button" onClick={() => setContentErrors(null)} className="cursor-pointer rounded bg-white/15 px-4 py-2 font-semibold hover:bg-white/25">
          {et.common.back}
        </button>
      </ContentError>
    )
  }

  return (
    <main className="mx-auto flex h-full max-w-2xl flex-col justify-center gap-6 p-8">
      <h1 className="text-gold text-5xl font-bold">
        {et.title}: {et.setup.title}
      </h1>
      <TvStatus connected={tvConnected} />

      {notice && <p className="rounded bg-amber-400/20 px-4 py-2 text-amber-200">{notice}</p>}

      <section className="flex flex-col gap-2">
        <label htmlFor="game-id" className="font-semibold">
          {et.setup.gameFile}
        </label>
        <select
          id="game-id"
          value={gameId}
          onChange={(e) => setGameId(e.target.value)}
          disabled={games.length === 0}
          className="rounded bg-black/40 px-3 py-2 text-lg"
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
              className="h-10 w-10 shrink-0 cursor-pointer rounded-full border-2 border-white/60"
              style={{ backgroundColor: row.color }}
            />
            <input
              aria-label={et.setup.teamName(i + 1)}
              value={row.name}
              onChange={(e) => update(row.key, { name: e.target.value })}
              className="flex-1 rounded bg-black/40 px-3 py-2 text-lg"
            />
            <button
              type="button"
              disabled={rows.length <= MIN_TEAMS}
              onClick={() => setRows((r) => r.filter((x) => x.key !== row.key))}
              className="cursor-pointer rounded bg-white/10 px-3 py-2 text-sm hover:bg-white/20 disabled:cursor-default disabled:opacity-30"
            >
              {et.setup.removeTeam}
            </button>
          </div>
        ))}
        <button
          type="button"
          disabled={rows.length >= MAX_TEAMS}
          onClick={addTeam}
          className="cursor-pointer self-start rounded bg-white/10 px-3 py-2 text-sm hover:bg-white/20 disabled:cursor-default disabled:opacity-30"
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
        className="bg-xmas-red cursor-pointer rounded-lg px-6 py-4 text-2xl font-bold hover:brightness-125 disabled:opacity-50"
      >
        {checking ? et.setup.checking : et.setup.start}
      </button>
    </main>
  )
}
