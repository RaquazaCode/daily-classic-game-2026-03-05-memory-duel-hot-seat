import assert from 'node:assert/strict';
import { createGame } from '../src/game-core.js';

const game = createGame({ seed: 20260305, turnTimeMs: 40000 });
const first = game.getState();
assert.equal(first.cards.length, 16, 'expected 16 cards');

const groups = new Map();
for (const card of first.cards) {
  if (!groups.has(card.symbol)) groups.set(card.symbol, []);
  groups.get(card.symbol).push(card.id);
}

const symbols = [...groups.keys()];
const mismatch = [groups.get(symbols[0])[0], groups.get(symbols[1])[0]];
const match = groups.get(symbols[2]);

game.flipCard(mismatch[0]);
game.flipCard(mismatch[1]);
game.advance(810);
let state = game.getState();
assert.equal(state.currentPlayer, 2, 'turn should swap after mismatch');

game.flipCard(match[0]);
game.flipCard(match[1]);
state = game.getState();
assert.equal(state.scores[1], 1, 'player 2 score should increment on match');

game.togglePause();
game.advance(1000);
state = game.getState();
assert.equal(state.timers[1], 40000, 'paused state should not consume timer');

game.togglePause();
game.advance(500);
state = game.getState();
assert.equal(state.timers[1], 39500, 'unpaused state should consume timer');

console.log('self-check passed');
