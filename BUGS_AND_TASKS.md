# Kuldvillak: Audit Report and Implementation Roadmap

Audit date: 2026-11-20. **Status: P0, P1 and P2 complete (same day); P3 not started.** Findings in sections 1–7 describe the state at audit time unless marked "resolved". No application files were modified. The only change was this report and a regenerated `dist/` (git-ignored) from the build check.

Method: read all of `src/` (about 1150 lines), `tests/`, `PROJECT_SPEC.md`, `CLAUDE.md`, config and the three game JSON files. Ran typecheck, lint, tests and the production build. I did **not** drive the UI in a browser, so rendering and interaction claims are based on code reading and are marked accordingly.

---

## 1. Executive summary

The app is roughly **spec roadmap steps 1–4 of 11**: scaffold, content layer, game logic and a functional single-window host UI. These parts are solid and well tested. Typecheck, lint, 52 tests and the production build all pass.

**[Update: P0 has since added the TV window and sync, see Progress.] At audit time the game could not be played as the spec defines it.** There is no TV window, no sync layer, no sound, no animation or theme, no keyboard shortcuts and no images. The `?view=tv` route renders a placeholder heading. Without the TV window the central product requirement is unmet: a host-private answer panel plus a separate audience display.

What exists works logically (scoring, lock-outs, undo, ties, persistence, content validation). One person on one screen could play a game, but it would be a plain functional prototype with no audience view.

Nothing is dangerously broken. The problems are almost all **missing features**, plus a few real but small defects and spec gaps listed below.

---

## 2. Architecture

```
public/games/*.json ──fetch──► content/loader ► Zod GameSchema (content/schema, validate)
                                                     │ (errors → Estonian messages)
Host window (?view=host)                              ▼
  HostGame ── SetupScreen ──startGame──►  game/store (Zustand)
     │                                        │ dispatch(Action) → game/reducer.reduce (pure)
     │                                        │ subscribe → persistence.saveState (localStorage 'kuldvillak-game')
     ├─ HostBar (undo / mute / finish / new game)
     ├─ Board → selectClue
     ├─ ClueView (answer panel, per-team Correct/Wrong, reveal, nobody, cancel)
     ├─ Scoreboard, WinnerSummary
TV window (?view=tv)  ──► <Placeholder/>   (NOTHING implemented)
Launcher (no query)   ──► two links opening named windows kv-host / kv-tv
```

Layering follows the CLAUDE.md rules: `src/game/` has no React imports, the state is immutable and discriminated by phase, and strings are in `et.ts`. Content is data validated by Zod, and the saved state is versioned and Zod-validated with a consistency check.

**Game flow (implemented):** setup (2–6 teams, free-text game file name) → board (25 tiles) → clue (reveal / correct / wrong / nobody / cancel) → board → … → finish (confirmation) → winner. Undo is multi-level (50). New game needs a confirmation.

**Missing directories from the spec:** `src/sync/`, `src/audio/`, `public/images/`, TV screens, `Tile`, `Snow` and `Lights` components.

---

## 3. Feature-by-feature audit

Status key: WORKING (W), BROKEN (B), PARTIAL (P), NOT IMPLEMENTED (N), NEEDS VERIFICATION (V). "W" means verified by tests or by reading the logic. UI rendering was not browser-tested.

### Game
| Feature | Status | Notes |
|---|---|---|
| Start new game | W | `startGame` validates teams. SetupScreen also pre-validates the game file. |
| Board display | W/V | 5×5 grid, used tiles dimmed and disabled. Logic fine, layout unverified. |
| Select clue | W | Range-checked and phase-checked; used tiles rejected in the reducer, not only in the UI. |
| Show question and answer (host) | W | The answer is in a host-only panel. |
| Reveal / hide answer | P | Reveal now reaches the TV (P0). `revealAnswer` is one-way There is no "hide". The spec doesn't ask for hide, and the user's prompt does. |
| Prevent re-selecting used clue | W | Reducer-level and tested. |
| Return to board | W | Via close, correct or cancel. |
| End game | W | Confirmation, early-finish warning, winner screen with ties. |
| Restart / new game | W | Confirmation. Mute preference is kept. |
| Undo | W | Multi-level, tested. Works from the winner screen too. |

### Teams and scoring
| Feature | Status | Notes |
|---|---|---|
| Create teams 2–6, names, colors | W | Duplicates are rejected case-insensitively. |
| Edit team name / color after start | N | Not in the spec. The prompt lists it. Only setup can name teams. |
| Add/subtract points | P | Only via Correct/Wrong on an active clue. There is no manual score adjustment for a host dispute or mistake outside a clue (undo only). |
| Negative scores | W | Allowed and shown red. |
| Score consistency | W | Pure reducer, integer scores, schema-enforced. |
| Score count-up animation | W (resolved in P2) | TV scoreboard and winner screen; jumps straight to the value with reduced motion. |

### Persistence
| Feature | Status | Notes |
|---|---|---|
| Auto-save | W | Every state change. Failures are swallowed so the game continues. |
| Resume after refresh | W (verified in P1) | Verified in headless Chrome: mid-clue reload restores the game and re-syncs the TV. |
| Invalid / old / corrupt save | W | Falls back to a fresh state with a notice. |
| Saved game vs changed content | W (resolved in P1) | Value is derived from the row; a content fingerprint is stored and the host warns if the file changed. |

### UI and sync
| Feature | Status | Notes |
|---|---|---|
| TV window | W (resolved in P0) | Board, clue, answer, scoreboard and winner screens. Verified in headless Chrome. Winner screen and a real second display not yet visually checked. |
| BroadcastChannel sync, `hello` handshake, "TV not connected" indicator | W (resolved in P0) | `src/sync/`. The indicator shows only once a game has started, not on the setup screen. |
| Launcher | W (resolved in P2) | Explains same browser/profile, moving the TV window with F11, and the sound button. |
| Keyboard shortcuts (Space, Esc, Ctrl/Cmd+Z) | W (resolved in P1) | `src/game/shortcuts.ts` (pure, unit-tested) plus `useHostShortcuts`. Verified in the browser. |
| Sound effects, mute | W (resolved in P2) | Web Audio effects played by the TV only; mute button restored on the host. |
| Christmas theme: snow, lights, tile zoom, confetti | W (resolved in P2) | Lights on host (compact) and TV; snow, tile zoom and confetti on the TV. |
| `prefers-reduced-motion` | W (resolved in P2) | Snow, confetti and twinkle are off, and framer-motion transforms are disabled. Verified in the browser. |
| Images in clues | W (resolved in P1) | `public/images/lumehelves.svg` on one sample clue. Shown on host and TV; the missing-image fallback was verified on both. |
| Image preload | P | The host preloads all clue images into the shared HTTP cache. The TV does not preload separately. |
| Responsive / TV typography | N/V | Host layout only. No `clamp()` / `vw` sizing. |
| Game selection | W (resolved in P1) | Dropdown fed by `public/games/index.json`; a test keeps the index in sync with the game files. |

### Other
Timer, Final Jeopardy, Daily Doubles, editor: not implemented. They are "Later" in the spec and must not be built unless asked.

---

## 4. Confirmed bugs and defects

Severity is judged against the spec's definition of done.

**B1 — High — ✅ RESOLVED in P0 — TV window and sync missing.** `src/App.tsx:15` renders `Placeholder` for `?view=tv`, and there is no `src/sync/`. *Why it matters:* the definition of done requires two synced windows, the host-only answer, and recovery when the TV window is reloaded. *Fix:* roadmap P0-1 to P0-3 (done).

**B2 — High — ✅ RESOLVED (button removed in P1, sound and button added in P2) — Sound mute is a dead control.** `HostBar.tsx` toggles `muted`, but no audio module exists. The UI suggests a feature that doesn't exist. *Fix:* roadmap P2-1 (build audio), or hide the button until then.

**M1 — Medium — ACCEPTED (no action, per your decision) — Unhandled concurrent host windows.** `store.ts` writes localStorage on every change, but nothing prevents or detects a second `?view=host` tab. Each tab holds its own in-memory state and overwrites the other's saves. This breaks the "Host is the single writer" rule and could silently corrupt a game night. *Fix:* detect a second host via BroadcastChannel presence or the `storage` event and show a warning or read-only mode. Confirm with the user before choosing.

**M2 — Medium — ✅ RESOLVED in P1 — Saved state is not reconciled with content.** `active.value` is copied from the UI at select time, and `selectClue` trusts the `value` it is given (`reducer.ts:65-80`). If a game JSON is edited between save and resume (likely when authoring real questions), a resumed clue can have a stale value, or a content file that no longer matches yields wrong or invalid scoring. *Fix:* take the value from the content, or store a content fingerprint and warn on mismatch. Changing the state shape needs your approval.

**M3 — Medium — ✅ RESOLVED in P0 — Answer-leak risk was undefined for the TV design.** The TV will need the question text. If it fetches the game JSON itself (the obvious implementation), all answers sit in the TV's memory, and CLAUDE.md rule 3 only holds by convention. Today `answerPublic` is just a boolean. *Fix:* the host broadcasts a *public view* (question and image always, answer only when `answerPublic`). **Needs your decision** before the sync work (see section 9).

**L1 — Low — Hardcoded `25` in `HostBar.tsx:18`.** It should come from `CATEGORY_COUNT * CLUE_VALUES.length`.

**L2 — Low — Unused prop and dependency.** `Scoreboard.lockedOut` is never passed. `framer-motion` is an unused dependency (it is planned for animation).

**L3 — Low — Fonts.** Only Inter weight 400 is imported (`@import '@fontsource/inter'`), so bold text is browser-synthesized faux bold. The build also bundles Cyrillic/Greek/Vietnamese subsets that an Estonian UI doesn't need. Import the latin and latin-ext subsets and weights 600/700.

**L4 — Low — Early finish with all-zero scores** shows "Viik" listing every team. Technically correct, but odd. Product decision.

**L5 — Low — ✅ RESOLVED in P1 — Setup game-file input.** An empty or odd name hits `games/.json`. In dev, Vite's SPA fallback returns HTML, and the loader maps that to "file missing or not valid JSON" (this is handled, and documented in a comment). Free text also allows typed paths. This is low risk on a local laptop. A dropdown fixes it (see P1-6).

**L6 — Low — `persistence.isConsistent` is shallow.** It does not check for duplicate or malformed `usedClues` keys, an active clue that is already in `usedClues`, or duplicate team ids. Unlikely to occur, since saves are only written by the reducer.

**L7 — Low — Unverified UX points in the host window:** `window.confirm` dialogs, the `h-full` layout with a 5×5 grid at small sizes, and no scrolling when many teams appear in ClueView. They need a browser pass.

**Found and fixed during P1:**

- **L8 — High (fixed) — Host clue screen overflowed at laptop sizes.** At 1280×720 with six teams and an image clue, the "Show answer" and "Nobody got it" buttons fell below the screen. The image was capped at a fixed 288 px and the question panel could not shrink. Fixed in `ClueView.tsx`; verified fitting at 1280×720, 1366×768 and 1440×900.
- **L9 — High (fixed before it shipped) — Shortcuts crashed on every key press.** `useHostShortcuts` spread the `KeyboardEvent` (`{...event}`), which copies none of its prototype getters, so `key` was `undefined`. Unit tests of the pure function could not catch this. It was found by the browser pass, and the hook now builds the input explicitly.

No crash bugs, type errors or lint warnings were found at audit time.

---

## 5. Partially implemented and missing functionality

Ordered by the roadmap below.

1. ~~TV window, TV board, TV clue view, TV scoreboard, TV winner screen.~~ Done in P0.
2. ~~BroadcastChannel sync: host broadcasts snapshots, `hello` handshake, connection indicator on the host.~~ Done in P0.
3. ~~Sound (Web Audio) and the TV "Enable sound" button.~~ Done in P2.
4. ~~Keyboard shortcuts.~~ Done in P1.
5. ~~Theme and animations: snow, lights, tile zoom, score count-up, confetti, reduced-motion support.~~ Done in P2.
6. ~~Images: directory, preload, TV display.~~ Done in P1 (one sample clue).
7. ~~Launcher explanation text, TV fullscreen (F11) hint, "TV not connected" indicator.~~ Done in P0 and P2.
8. ~~Game picker instead of free text.~~ Done in P1.
9. ~~Manual score correction and team rename during play~~ Dropped by decision.
10. Real question content (the three games are sample content, for example the title says "näidismäng").

---

## 6. Technical debt and architecture concerns

- Architecture is clean and matches CLAUDE.md. No rewrite is needed. **Do not refactor the existing code.**
- Persistence is hand-rolled rather than Zustand `persist` as the spec states. It is better tested and adequate, so keep it. Update the spec wording only if you want.
- No Prettier or ESLint exists, although the spec mentions them. `oxlint` runs with a minimal config. Optional.
- `RunningGame` re-fetches the content on every mount, and the TV will need the same data. Plan one shared content source when doing sync.
- There are no component or integration tests. CLAUDE.md forbids UI snapshot tests, so the gap is sync and store behavior. Add unit tests for the sync protocol and a pure snapshot-to-public-view function.
- Dependency versions are very new (TypeScript 7, Vite 8, Vitest 5). Everything builds and runs, so no action is needed. Pin them if you rehearse on a different machine.
- No production run was exercised (`npm run preview`), and no offline or two-window test was done. The build output contains no external URLs by inspection of the config, but this should be confirmed by loading with the network off.

---

## 7. Testing results

Baseline at audit time. After P2: 69 tests in 7 files (new `tests/tileorigin.test.ts`; protocol and message tests extended); typecheck, lint and build pass. Production bundle grew from 333 kB to 501 kB (158 kB gzip) because `framer-motion` is now used. After P1: 68 tests in 6 files (new `tests/gamelist.test.ts`; shortcuts, clue-value derivation and content hash added to existing files); typecheck, lint and build pass. After P0: 58 tests in 5 files (new `tests/sync.test.ts`, 6 tests), and typecheck, lint and build still pass. Two-window sync and the TV layout were checked in headless Chrome against the production build. A real second display and an offline run have still not been tested.

| Check | Result |
|---|---|
| `npm run typecheck` | Pass, no errors |
| `npm run lint` | Pass, no warnings |
| `npm test` | 52 / 52 pass (4 files: game, content, persistence, smoke) |
| `npm run build` | Pass. JS 327 kB (100 kB gzip), CSS 19 kB. |
| Browser / two-window / offline | **Not performed** |

Coverage by area:
- Reducer, scoring, lock-outs, undo, finish, ties, team validation: well covered.
- Content schema and error messages: covered.
- Persistence parse and fallback: covered.
- Not covered: `store.ts` (module-level load plus subscribe), selectors `allCluesUsed`, any UI, and all of sync, audio and TV (they don't exist).

---

## 8. Recommended improvements and implementation roadmap

Priorities: P0 blocks the basic purpose, P1 is core game function, P2 is important, P3 is polish. "Dep" lists the tasks that must come first.

### P0 — Critical (the game's basic purpose: a TV that shows the game)
| # | Task | Dep |
|---|---|---|
| ✅ P0-0 | Decide the public-view and answer-leak design (see section 9, Q1) | none |
| ✅ P0-1 | `src/sync/`: message types, host broadcaster (snapshot on every change, reply to `hello`), TV receiver hook. Pure snapshot-to-public-view function with unit tests, including a test that the answer is absent until `answerPublic`. | P0-0 |
| ✅ P0-2 | TV screen: board, clue (question and image), answer only when public, scoreboard, winner. TV-scale typography with safe margins. Read-only. | P0-1 |
| ✅ P0-3 | Host "TV connected" indicator, and re-broadcast on host reload. Test with two real windows including reloading either one. | P0-1, P0-2 |

### P1 — Essential
| # | Task | Dep |
|---|---|---|
| ✅ P1-1 | Keyboard shortcuts (Space = reveal, Esc = back with confirm, Ctrl/Cmd+Z = undo). | none |
| P1-2 | ~~Guard against a second host window~~ (dropped, see section 9) | |
| ✅ P1-3 | Reconcile saved state with content (M2). Approved. Implemented as: value derived from the row, `contentHash` in the state, `STATE_VERSION` 2, and a dismissible warning banner on mismatch. | none |
| ✅ P1-4 | Browser pass on the host window: board at laptop sizes, ClueView with 6 teams, resume after refresh, discarded-save notice. | none |
| ✅ P1-5 | Images: add `public/images/`, one sample clue with an image, test the missing-image fallback and TV display. | P0-2 |
| ✅ P1-6 | Game picker: list of available games instead of free text. It needs a way to list games without a backend, for example a `public/games/index.json`. Approved. Implemented as `public/games/index.json`. | none |
| ✅ P1-7 | Fix the dead mute button: build audio (P2-1) or hide the button until then. | none |

### P2 — Important
| # | Task | Dep |
|---|---|---|
| ✅ P2-1 | Web Audio correct/wrong sounds, played by the TV window only. "Enable sound" button on the TV. | P0-2 |
| ✅ P2-2 | Christmas theme: snow (throttled), string lights, deep-blue board on the TV and host. | P0-2 |
| ✅ P2-3 | Animations: tile zoom, score count-up, winner confetti. All respect `prefers-reduced-motion`. | P2-2 |
| ✅ P2-4 | Launcher text (same browser/profile), F11 hint on the TV. | P0-2 |
| P2-5 | ~~Manual score adjustment and team rename~~ (dropped, see section 9) | |

### P3 — Optional
| # | Task | Dep |
|---|---|---|
| P3-1 | Fonts: latin and latin-ext subsets only, weights 600/700 (L3). | none |
| P3-2 | Small cleanups: `25` constant, unused `Scoreboard.lockedOut`, deeper `isConsistent`. | none |
| P3-3 | Replace sample content with the real questions. Can happen any time. | none |
| P3-4 | Rehearsal on the real laptop and TV with a full dummy game: production build, offline, overscan, readability. | all above |

### Recommended order
P0-0 → P0-1 → P0-2 → P0-3 → (P1-1, P1-4, P1-5, P1-2 in parallel) → P1-3 and P1-6 after approval → P2-1 → P2-2 → P2-3 → P2-4 → P3 items → P3-4 rehearsal.

Each step should leave the app runnable and finish with typecheck, lint and tests passing.

---

## Progress

- **P0 done (2026-11-20).** Public-view builder (`src/sync/publicView.ts`, 6 new tests, including "answer absent from the serialized view until revealed"), BroadcastChannel protocol with Zod-validated messages, `hello` handshake plus 2 s heartbeat, TV screens (board, clue, answer, scoreboard, winner), and a TV-connected indicator in the host bar.
- Verified in headless Chrome against the production build (two pages, same profile): the TV waits before the game starts; board and clue appear on the TV; the answer is not on the TV until revealed; reloading the TV mid-clue restores it; reloading the host re-broadcasts; the indicator goes green within about 2 s and amber about 5 s after the TV closes. 1080p screenshots checked.
- Files added: `src/sync/{protocol,publicView,useHostSync,useTvSync}.ts`, `src/screens/TvGame.tsx`, `src/components/tv/*`, `tests/sync.test.ts`. Changed: `App.tsx`, `HostGame.tsx`, `HostBar.tsx`, `useGameContent.ts` (adds an `idle` state and no longer shows the previous game's content while a new one loads), `ClueImage.tsx` (optional `className`), `et.ts`, `index.css` (TV type scale and safe-margin tokens).
- Not covered: a real second display and an overscan check (P3-4), the connection indicator on the setup screen (it only appears once a game has started), and the winner screen on the TV (not screenshotted).
- **Next: P1 (waiting for your go-ahead).** Open item to fold into P1-4: show the TV indicator on the setup screen.

- **P1 done (2026-11-20).**
  - **P1-1 shortcuts:** Space reveals, Esc goes back to the board (confirms only if scores already changed on that clue), Ctrl/Cmd+Z undoes. Ignored while typing in a field. A focused button is blurred so Space cannot also click it.
  - **P1-3 state:** `STATE_VERSION` is now 2. `selectClue` no longer takes a `value`; it is derived from the row. `contentHash` is stored at start, and a mismatch on resume shows a dismissible warning. Older saves fall back to setup with the existing notice (verified with a v1 save and a corrupt save).
  - **P1-4 browser pass:** setup, 6 teams, resume, notices, and a full 25-clue game to the TV winner screen all passed with zero page errors. It found L8 and L9 (see section 4), both fixed. The TV indicator now also shows on the setup screen.
  - **P1-5 images:** `public/images/lumehelves.svg` on the "snowflake rays" clue in `christmas-2026.json` (the only content edit); host preloads images; fallback verified on host and TV.
  - **P1-6 picker:** dropdown from `public/games/index.json`, with a test that keeps it in sync.
  - **P1-7 mute:** button removed until P2-1 (the `muted` state field and `et` strings are kept).
  - P1-2 stays dropped.
- **Still unverified:** a real second display and overscan, offline run (P3-4), and the TV winner screen was only checked as text, not visually.
- **Next: P2 (waiting for your go-ahead):** sound, theme, animations, launcher text and F11 hint.

- **P2 done (2026-11-20).**
  - **P2-1 sound:** `src/audio/sounds.ts` synthesizes a four-note chime (correct) and a falling buzz (wrong). The host sends an explicit `sound` message only when `answerCorrect` or `answerWrong` actually changes the state (`store.dispatch` now returns whether it did). The TV plays it. Undo, reloads and a muted game are silent. The TV shows an "Enable sound" button until clicked (browsers block audio before a click) and plays the chime once as confirmation. The host mute button is back.
  - **P2-2 theme:** `Lights` (host compact, TV full), `Snow` (canvas, 20 fps cap, TV only), tokens in `index.css`.
  - **P2-3 animations:** tile zoom out of the real tile position (`PublicClue` now carries `categoryIndex` and `clueIndex`, which are not secret), score count-up, winner confetti. A shared `useCanvasAnimation` hook runs the canvas effects.
  - **P2-4 launcher and F11:** launcher instructions; the TV shows an F11 hint for 12 s unless already fullscreen.
  - **Browser verification (headless Chrome):** oscillator counts per event (enable 4, correct 4, wrong 1, undo 0, muted 0); no sound before enabling; count-up sampled (0 → 100 → 232 → 343 → 500); snow and confetti draw pixels; reduced motion gives no snow and no twinkle; no page errors; screenshots of the board, mid-zoom, winner and launcher checked.
  - **Not verified:** actual audio output through speakers (only that the audio nodes are created and scheduled), performance on the real TV (P3-4), and the F11 hint only in an emulated windowed screen.
  - **Cost to know about:** bundle is about 170 kB larger because of `framer-motion`. Fine for local play; it could be trimmed with `LazyMotion` if ever needed.
- **Next: P3 (waiting for your go-ahead):** font subsets and weights, small cleanups, real questions, and the rehearsal.

## 9. Decisions (answered 2026-11-20)

1. **Public view for the TV: approved.** The host broadcasts only the public view: question and image always, the answer only when `answerPublic`. The TV never fetches the game JSON.
2. **State-shape change in P1-3: approved.** Bump `STATE_VERSION` to 2.
3. **`public/games/index.json` for the game picker (P1-6): approved.**
4. **Manual score edits and team rename: not wanted.** P2-5 is dropped.
5. **Second host window (M1): no warning and no blocking.** P1-2 is dropped, and M1 is accepted as a known risk.
