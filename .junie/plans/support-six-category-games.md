---
sessionId: session-261130-203753-1f90
---

# Requirements

### Overview & Goals
Allow any validated game with either five or six categories to be played from setup through completion on both host and TV screens.

### Scope
- Keep current five-category games compatible and preserve the five clues per category and 100–500 clue values.
- Validate six-category JSON games and use the selected game’s category count for clue selection, completion, and display.
- Update the documented game-content contract.
- Out of scope: changing clue counts, adding arbitrary category counts, or changing the game-list format.

# Technical Design

### Current Implementation
`src/content/schema.ts` requires exactly five categories. `SetupScreen` validates the selected game, then `HostGame` dispatches `startGame` with only the game ID, content hash, and teams. `src/game/reducer.ts`, `src/game/types.ts`, and `src/game/selectors.ts` rely on the fixed count; `HostBar.tsx` separately assumes 25 clues. `Board.tsx` and `TvBoard.tsx` use five-column grids, and `tileOrigin.ts` positions animations using the global five-category constant. `src/game/persistence.ts` rejects saves from a different `STATE_VERSION`.

### Key Decision
Record the selected game’s validated `categoryCount` in `GameState`. This gives the reducer, completion checks, and persisted session a single authoritative board size, while still allowing existing five-category games. Follow the existing save policy: increment `STATE_VERSION` for the state-shape change, so older saves are discarded rather than migrated.

### Proposed Changes
Accept only category counts five or six; carry the validated count through the `startGame` action into `GameState`. Use that value for reducer index bounds, active-clue/state validation, all-clues-used and early-finish counts. Render host and TV boards with a matching number of columns and pass the actual count to both clue animation origins. Keep the TV’s category count sourced from its existing public view, which already carries the categories. Update validation messages, tests, and `PROJECT_SPEC.md` to document the supported counts and save-version behavior.

```mermaid
graph LR
  JSON["Validated game JSON"] --> SETUP["SetupScreen"]
  SETUP --> ACTION["startGame with count"]
  ACTION --> STATE["GameState categoryCount"]
  STATE --> LOGIC["Reducer and completion"]
  STATE --> SAVE["Versioned save"]
  JSON --> HOST["Host board and clue view"]
  JSON --> PUBLIC["Public view"]
  PUBLIC --> TV["TV board and clue view"]
```

### File Structure
- Content and setup: `src/content/schema.ts`, `src/content/validate.ts`, `src/strings/et.ts`, `src/screens/SetupScreen.tsx`, `src/screens/HostGame.tsx`.
- State and rules: `src/game/types.ts`, `src/game/reducer.ts`, `src/game/selectors.ts`, `src/game/persistence.ts`, `src/components/HostBar.tsx`.
- Display and positioning: `src/components/Board.tsx`, `src/components/ClueView.tsx`, `src/components/tv/TvBoard.tsx`, `src/components/tv/TvClue.tsx`, `src/components/tv/tileOrigin.ts`.
- Tests and documentation: `tests/content.test.ts`, `tests/game.test.ts`, `tests/persistence.test.ts`, `tests/tileorigin.test.ts`, `PROJECT_SPEC.md`.

### Risks
Incrementing the save version intentionally discards existing saved sessions under the project’s current versioning policy; the UI already reports discarded saves.

# Testing

### Validation Approach
- Extend content tests to accept five and six categories while rejecting fewer than five and more than six.
- Verify game-state tests allow the last category in a six-category game, reject indices outside the active game’s count, and report completion only after all clues for that game are used.
- Verify save parsing accepts the new state shape and continues to discard incompatible older versions.
- Check tile-origin placement for category indices at both ends of five- and six-category layouts.
- Run `npm test`, `npm run typecheck`, and `npm run build`.

# Delivery Steps

### ✓ Step 1: Support five- and six-category game content
Game JSON validation accepts exactly five or six categories, retaining five clues per category.
- Update `src/content/schema.ts` and `src/content/validate.ts` to accept the two supported category counts and report a useful validation error for unsupported counts.
- Update the Estonian content-validation message in `src/strings/et.ts` to describe the supported category counts.
- Update `tests/content.test.ts` to cover valid five- and six-category games and reject invalid counts.

### ✓ Step 2: Carry category count through game state and rules
Each started game stores its validated category count, and game rules use that count instead of a fixed five.
- Pass `categories.length` from `SetupScreen` through `HostGame` in the `startGame` action, then store it in `GameState` in `src/game/types.ts` and `src/game/reducer.ts`.
- Use the stored count for clue-index bounds, active-clue/state validation, `allCluesUsed`, and the early-finish remaining-clue calculation in `src/game/selectors.ts` and `src/components/HostBar.tsx`.
- Increment the state version in `src/game/types.ts`; retain the existing policy in `src/game/persistence.ts` of discarding older-version saves.
- Extend `tests/game.test.ts` and `tests/persistence.test.ts` for five- and six-category bounds, completion totals, and save-version handling.

### ✓ Step 3: Render and document variable-width boards
Host and TV screens display five- or six-category boards with clue animations aligned to the selected board.
- Replace fixed five-column layouts in `src/components/Board.tsx` and `src/components/tv/TvBoard.tsx` with columns based on the actual category list.
- Pass the category count into `tileOrigin` from `src/components/ClueView.tsx` and `src/components/tv/TvClue.tsx`; update `src/components/tv/tileOrigin.ts` and its tests for both board widths.
- Update `PROJECT_SPEC.md` to document the five-or-six category contract and run `npm test`, `npm run typecheck`, and `npm run build`.