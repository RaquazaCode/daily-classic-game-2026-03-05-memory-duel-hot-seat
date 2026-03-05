# daily-classic-game-2026-03-05-memory-duel-hot-seat

<p align="center"><strong>Memory Duel: Hot-Seat Competition</strong><br/>Two players share one keyboard, race the clock, and duel for matching pairs.</p>
<p align="center"><img alt="Gameplay still" src="./artifacts/playwright/clip-01-opening.png" width="700"/></p>

## Quick Start (pnpm only)

```bash
pnpm install
pnpm dev
```

## How To Play

- Player on turn uses Arrow keys to move the cursor.
- Press `Enter` or `Space` to flip the highlighted card.
- Match two cards to score and keep the turn.
- Mismatch passes control after the reveal delay.
- Press `P` to pause/unpause.
- Press `R` to reset the duel.

## Rules

- Board size is fixed at 4x4 (8 symbol pairs).
- Each player starts with 40 seconds of personal clock time.
- Active player's clock ticks down in real time.
- If both clocks expire, winner is highest score (or draw).
- If all pairs are matched early, winner is highest score.

## Scoring

- +1 point per matched pair.
- No bonus multipliers.
- Matches do not consume turn; mismatches force a turn swap.

## Twist

Hot-seat competition: both players share one keyboard, but each has an independent countdown clock, adding pressure and tactical pace control.

## Verification

```bash
pnpm test
node scripts/self-check.mjs
pnpm build
pnpm capture
```

### GIF Captures

- Opening board setup: `clip-01-opening`
- Forced mismatch and turn handoff: `clip-02-turn-swap`
- Deterministic match and score increase: `clip-03-scoring`

## Project Layout

- `src/` game core and rendering
- `scripts/` self-check and Playwright capture
- `artifacts/playwright/` action payloads and capture outputs
- `docs/plans/` implementation plan
- `assets/` static assets
