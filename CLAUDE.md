# CLAUDE.md — Kuldvillak

Browser-based Jeopardy-style quiz game (Estonian UI) for local play on a laptop plus TV. Read `PROJECT_SPEC.md` first; it is the source of truth for requirements. If code and spec disagree, ask before changing either.

## Stack
React + TypeScript (strict) + Vite + Tailwind CSS + Zustand + Zod + Framer Motion + Vitest.
Do not add dependencies without a clear reason. Prefer the platform (BroadcastChannel, Web Audio, CSS) over libraries.

## Commands
- `npm run dev` — dev server (development only)
- `npm run build && npm run preview` — production build; this is how the game is run on game night
- `npm run build && npm run preview -- --host --strictPort` — production build for two computers on the same network
- `npm test` — Vitest
- `npm run lint` / `npm run typecheck`

Before finishing any task: typecheck, lint and tests must pass.

## Architecture rules
1. **Game logic lives in `src/game/` and must not import React or touch the DOM.** UI components only read state and dispatch actions.
2. **The Host window is the only writer of game state.** The TV window is read-only and renders snapshots received through `src/sync/`. Never add logic to the TV that mutates state.
3. **Never leak the answer.** The TV renders only fields the snapshot marks public (`answerPublic`). Answers are shown in host-only components.
4. **Views are selected with `?view=host|tv`.** The Vite relay forwards messages between the views and the host browser owns the game state.
5. **Content is data.** Questions live in `public/games/*.json` and are validated with the Zod schema in `src/content/`. Types are derived from the schema (`z.infer`).
6. **Persisted state is versioned.** Any change to the shape of `GameState` bumps `version`, and a mismatched saved state must fall back gracefully, never crash.
7. **Everything works offline.** No CDN fonts, scripts or images.
8. **All user-facing text is Estonian and lives in `src/strings/et.ts`.** No hardcoded UI strings in components.

## Coding conventions
- TypeScript `strict`; no `any` (use `unknown` and narrow). Prefer discriminated unions for phases and actions.
- Function components and hooks only. Small components, one per file, named exports.
- Pure functions for scoring and state transitions; side effects (sync, audio, storage) are isolated in their own modules.
- Tailwind for styling; theme colors and sizes as tokens in the Tailwind config, not magic values. TV text sized with `clamp()`/`vw`.
- Respect `prefers-reduced-motion` for all animations.
- Keep files short and names descriptive. Comments explain why, not what.
- Tests: unit-test everything in `src/game/` and `src/content/`. Do not write UI snapshot tests.

## Working agreements
- Work in small steps following the roadmap in `PROJECT_SPEC.md` section 8; keep the app runnable after each step.
- Ask before: adding dependencies, changing the state shape, changing the content format, or deviating from the spec.
- Do not implement "Later" features (Daily Doubles, Final Jeopardy, timer, music, editor) unless asked.
- Commit only when asked. Use short imperative commit messages.
- Test on the real two-window setup (or two browser windows on the same origin) for anything touching sync.

## Key decisions (and why)
- **Local Vite relay:** the host sends public snapshots and the relay forwards them to the audience display over the local network.
- **Zustand over Redux/Context:** minimal boilerplate and built-in `persist`.
- **Zod for content:** typos in hand-written JSON should fail loudly with a readable message, not mid-game.
- **Synthesized sound effects (Web Audio):** no asset files to find or license. The TV window needs one user click to enable audio.
- **Production build on game night:** the dev server adds HMR and failure modes we don't want live.
