import assert from 'node:assert/strict';
import { createGame } from '../src/game-core.js';

function sameBoard(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function testDeterministicShuffle() {
  const one = createGame({ seed: 20260305 });
  const two = createGame({ seed: 20260305 });
  assert.equal(sameBoard(one.getState().cards, two.getState().cards), true, 'same seed should yield same board');
}

function testTurnScoringAndMismatch() {
  const game = createGame({ seed: 123 });
  const state = game.getState();
  const pairs = new Map();
  state.cards.forEach((card, idx) => {
    if (!pairs.has(card.symbol)) pairs.set(card.symbol, []);
    pairs.get(card.symbol).push(idx);
  });
  const pairLists = [...pairs.values()].filter((list) => list.length === 2);
  const firstPair = pairLists[0];
  const mismatchPair = [pairLists[0][0], pairLists[1][0]];

  game.flipCard(mismatchPair[0]);
  game.flipCard(mismatchPair[1]);
  game.advance(900);
  assert.equal(game.getState().currentPlayer, 2, 'mismatch should hand turn to player 2');

  game.flipCard(firstPair[0]);
  game.flipCard(firstPair[1]);
  game.advance(100);
  assert.equal(game.getState().scores[1], 1, 'player 2 match increments score');
}

function testPauseAndReset() {
  const game = createGame({ seed: 9, turnTimeMs: 3000 });
  game.togglePause();
  game.advance(1000);
  assert.equal(game.getState().timers[0], 3000, 'paused game should not tick timer');

  game.togglePause();
  game.advance(500);
  assert.equal(game.getState().timers[0], 2500, 'active game should tick timer');

  game.reset();
  const resetState = game.getState();
  assert.equal(resetState.currentPlayer, 1, 'reset should restore player 1 turn');
  assert.equal(resetState.scores[0], 0, 'reset should clear score');
}

function run() {
  testDeterministicShuffle();
  testTurnScoringAndMismatch();
  testPauseAndReset();
  console.log('game-core tests passed');
}

run();
