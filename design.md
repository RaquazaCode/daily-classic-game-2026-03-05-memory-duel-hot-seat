# Design - Memory Duel: Hot-Seat Competition

## Core Loop
- Two players share one keyboard and alternate turns.
- Move cursor over a 4x4 board, flip two cards, and score on matches.
- On mismatch, turn passes to the other player.

## Twist
- Hot-seat competition: each player has a 40-second clock; game ends when both clocks expire or board clears.

## Determinism
- Seeded shuffle guarantees deterministic board layout for a given seed.
- Main update loop accepts fixed-step advancement through `window.advanceTime(ms)`.

## Hooks
- `window.advanceTime(ms)` to drive simulation in tests.
- `window.render_game_to_text()` for snapshot-friendly state output.
