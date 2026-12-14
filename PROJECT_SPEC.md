# Kuldvillak — Project Specification

A browser-based, Jeopardy-style quiz game for friends on Christmas Eve.
Runs locally with the TV as an extended display or with a second computer on the same local network. No internet required.

## 1. Agreed requirements

| Topic | Decision |
|---|---|
| Control | One host controls everything. No buzzers. |
| Displays | A **Host window** and a **TV window**, on an extended display or a second computer on the same network. |
| Language | Estonian only. All UI strings live in one file. |
| Title | "Kuldvillak" |
| Board | 1 round, 5 or 6 categories x 5 clues, values 100/200/300/400/500 |
| Teams | 2-6 named teams, set up at start. Scores may go negative. |
| Turn order | Not tracked. The host decides who picks next. |
| Answering | Any team may answer. After a wrong answer, other teams may try. |
| Answer reveal | Host sees the answer first; host then chooses "show to everyone" on the TV. |
| Media | Text and images (images on the clue side). No audio or video clips. |
| Sound | Short correct/wrong effects, mutable. |
| Theme | Christmas: snow, lights, red/green/gold on a deep-blue board. Animated. |
| Persistence | Auto-save and resume (localStorage). |
| Content | JSON files in the repo, validated on load. |

## 2. Scope

### v1 (must have)
- Setup screen: 2-6 teams, name and color each, pick a game file.
- Board with 25 or 30 tiles; used tiles are dimmed and disabled.
- Clue flow (see section 4).
- Scoreboard always visible on both windows.
- Undo of the last score action.
- Winner screen, with ties handled.
- Auto-save and resume; "new game" with confirmation.
- Host and TV windows synced through the local Vite server.
- Correct/wrong sound effects with a mute toggle.
- Christmas theme and animations (tile zoom, score count-up, snow, winner celebration).
- Content validation with readable errors.

### Later (only if time allows)
Daily Doubles, Final Jeopardy, countdown timer, background music, CSV import, in-app editor, audio/video clues.

### Non-goals
Online play, phone buzzers, user accounts, a database, multiple rounds.

## 3. Architecture

- **SPA.** React + TypeScript + Vite + Tailwind CSS. The view is selected by query string (`/?view=host` or `/?view=tv`). The default URL shows a launcher with two buttons to open each window.
- **Single source of truth — the Host window.** It owns the game store, persists to localStorage, and sends public snapshots over the Vite message relay on every change. The relay forwards messages over server-sent events.
- **The TV window is read-only.** It renders the latest snapshot. On load it sends a `hello` message and the host replies with the current snapshot. If the TV is closed and reopened mid-game, it recovers automatically.
- **Pure game logic** in `src/game/` (reducer-style functions and a Zustand store). It has no React or DOM imports and is unit-tested.
- **Content is data.** Boards in `public/games/*.json`, images in `public/images/`.
- **Run on game night with a production build** (`npm run build && npm run preview`). For two computers on the same network, run `npm run build && npm run preview -- --host --strictPort` on the host computer. Open `http://localhost:4173/?view=host` there. On the second computer, open the `Network` URL printed by Vite and select **Ava telekaaken**, or append `?view=tv` to the URL.

### Stack
React 18+, TypeScript (strict), Vite, Tailwind CSS, Zustand (with persist), Zod, Framer Motion, Vitest. Fonts bundled locally (e.g. via `@fontsource`), with full Estonian character support (õ ä ö ü š ž).

## 4. Game state and clue flow

Phases: `setup -> board -> clue -> board ... -> winner`.

Clue stages: `question -> answerRevealed`. A flag `answerPublic` controls whether the TV shows the answer.

1. Host clicks a tile. The TV zooms into the clue (question text plus optional image). The host window shows the same, plus the **answer in a private panel**.
2. The host marks teams as they respond:
   - **Correct** for team X: add the value, mark the clue as done, return to the board.
   - **Wrong** for team X: subtract the value, and X is locked out for this clue. Other teams may still answer.
   - **Nobody got it** (or all teams locked out): close the clue with no change.
3. At any point the host may press **Show answer to everyone**. The TV displays it. After awarding or closing, the host returns to the board.
4. Rule: once the answer is public, further wrong/correct awards are still allowed (the host may be settling a dispute), but the clue closes only on an explicit "Done" or a Correct award.
5. **Undo** reverts the most recent score or clue-state change (single level in v1, multi-level if cheap).
6. When all tiles are used (25 or 30, depending on the game), the host sees a "Finish game" prompt that leads to the winner screen. The host may also end early, with confirmation.

### Data model (implemented in `src/game/types.ts`)
```ts
type Team = { id: string; name: string; color: string; score: number };
type ActiveClue = {
  categoryIndex: number; clueIndex: number;
  value: number;            // copied from content when the clue is selected
  lockedOut: string[];      // team ids that answered wrongly
  answerPublic: boolean;    // TV may show the answer
};
type GameState = {
  version: number;          // bump on schema change; mismatched saves are discarded
  phase: 'setup' | 'board' | 'clue' | 'winner';
  gameId: string;
  categoryCount: 5 | 6;     // validated board size for clue bounds and completion
  teams: Team[];
  usedClues: string[];      // keys like "2-3" (category-clue)
  active: ActiveClue | null;
  history: Snapshot[];      // multi-level undo, capped at 50
  muted: boolean;           // not undoable
};
```
Actions: `startGame, selectClue, revealAnswer, answerCorrect, answerWrong, closeClue, cancelClue, finishGame, undo, toggleMute, newGame`.
Invalid actions are no-ops. A wrong answer never auto-closes the clue; when every team is locked out the host closes it with "Nobody got it". `cancelClue` returns to the board with the clue unused (score changes already made stay; use undo).

### Content format (sketch)
```json
{
  "title": "Jõulukuldvillak 2026",
  "categories": [
    {
      "name": "Jõulutraditsioonid",
      "clues": [
        { "value": 100, "question": "…", "answer": "…", "image": "images/x.jpg" }
      ]
    }
  ]
}
```
Validated by a Zod schema: exactly 5 or 6 categories, 5 clues each, values 100-500 ascending, non-empty strings, image path optional. Errors name the category and clue, for example `Category 3 "Filmid", clue 2: answer is missing`.

## 5. UX and design

- **TV window:** 16:9, 1080p target, text sized with `clamp()`/`vw` so it is readable from a couch, with a safe margin for TV overscan. Fullscreen via F11 (a small hint is shown on first load). No controls or private info.
- **Host window:** dense and practical. Board, current clue plus answer, team buttons (Correct/Wrong per team), scoreboard, undo, mute, new game.
- **Theme:** deep-blue board, gold values, festive red/green accents, string lights along the top, light snowfall (CSS/canvas, throttled so it never lags the UI).
- **Animation:** tile zooms into the clue, score counts up or down, winner confetti. Respect `prefers-reduced-motion`.
- **Sound:** short correct/wrong effects, generated with the Web Audio API (no asset files). Played by the TV window only, to avoid doubling. Browsers block audio until a user gesture, so the TV window shows an **"Enable sound"** button on load.
- **Host keyboard shortcuts:** Space = show answer to everyone, Esc = back to board (with confirm if scoring is incomplete), Ctrl/Cmd+Z = undo.

## 6. Edge cases and risks

| Risk | Mitigation |
|---|---|
| Players see the answer too early | The TV only renders what the snapshot marks public; answer is in a host-only component. |
| Refresh or crash mid-game | Auto-save plus version number. Mismatched version offers "start new game" instead of crashing. |
| TV window closed or reloaded | `hello` handshake restores it from the host. |
| Host window reloaded | State restored from localStorage, re-broadcast to the TV. |
| Game state shape changes | The state version is incremented; saves from older versions are discarded rather than migrated. |
| TV computer cannot reach the host computer | Use the server's Network URL on the same local network and check the connection indicator on the host. |
| Malformed content JSON | Zod validation with readable error screen. |
| Missing or huge image | Placeholder on error, `object-fit: contain`, preload on board load. |
| No internet | No CDN assets; fonts bundled. |
| Accidental clicks | Undo plus confirmations on destructive actions. |
| Ties at the end | Winner screen shows all tied teams. |
| Negative scores | Fully supported and styled distinctly. |
| Audio autoplay block | "Enable sound" button on the TV window. |
| Duplicate team names | Rejected or auto-suffixed at setup. |

## 7. Folder structure

```
kuldvillak/
├── CLAUDE.md
├── PROJECT_SPEC.md
├── public/
│   ├── games/           # board JSON (christmas-2026.json)
│   └── images/          # clue images
├── src/
│   ├── game/            # types, reducer/actions, store, selectors (no React)
│   ├── sync/            # host/tv sync client
│   ├── content/         # Zod schema, loader, validation errors
│   ├── audio/           # Web Audio sound effects
│   ├── components/      # Board, Tile, ClueView, Scoreboard, Snow, Lights, ...
│   ├── screens/         # Launcher, Setup, HostGame, TvGame, Winner
│   ├── strings/et.ts    # all Estonian UI text
│   ├── styles/          # Tailwind layers, theme tokens
│   └── main.tsx
└── tests/               # Vitest: game logic, content validation
```

## 8. Implementation roadmap

Each step ends with a working, committable state.

1. **Scaffold.** Vite + React + TS (strict) + Tailwind, ESLint/Prettier, Vitest, folder structure, local fonts.
2. **Content layer.** Zod schema, loader, sample `christmas-2026.json`, readable error screen, tests.
3. **Game logic.** Types, actions (select clue, correct, wrong, nobody, reveal, undo, finish), store with persist and versioning. Unit tests for scoring, lockouts, undo, ties.
4. **Host UI (functional, unstyled-ish).** Setup, board, clue view with controls, scoreboard. Playable end to end on one window.
5. **Sync.** Local relay and host/TV protocol, TV view, `hello` handshake, connection indicator.
6. **TV UI.** Board, clue and answer display, scoreboard, winner screen, with TV-scale typography.
7. **Theme and animation.** Christmas styling, snow, lights, tile zoom, score count-up, winner celebration, reduced-motion support.
8. **Sound.** Web Audio effects, enable-sound button, mute toggle.
9. **Hardening.** Edge-case pass from section 6, keyboard shortcuts, image preload and fallbacks, resume testing.
10. **Rehearsal.** Production build, test on the real laptop and TV with a full dummy game, fix readability and overscan issues.
11. **Content.** Write the real questions (can run in parallel from step 2).

## 9. Definition of done (v1)
A full 25- or 30-clue game can be played from setup to winner using both windows on an extended display. Refreshing either window mid-game loses nothing. The answer never appears on the TV before the host reveals it. It works offline from a production build.
