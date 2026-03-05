const BOARD_SIZE = 16;
const SYMBOLS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

function createRng(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function shuffleDeterministic(items, seed) {
  const rng = createRng(seed);
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function buildCards(seed) {
  const deck = [...SYMBOLS, ...SYMBOLS].map((symbol, idx) => ({
    id: idx,
    symbol,
    matched: false,
    faceUp: false,
  }));

  const shuffled = shuffleDeterministic(deck, seed);
  return shuffled.map((card, index) => ({ ...card, id: index }));
}

function cloneState(state) {
  return {
    ...state,
    timers: [...state.timers],
    scores: [...state.scores],
    cards: state.cards.map((card) => ({ ...card })),
    revealed: [...state.revealed],
  };
}

export function createGame({ seed = 20260305, turnTimeMs = 40000 } = {}) {
  let currentSeed = seed;

  function initialState() {
    return {
      seed: currentSeed,
      paused: false,
      gameOver: false,
      winner: null,
      currentPlayer: 1,
      timers: [turnTimeMs, turnTimeMs],
      scores: [0, 0],
      cards: buildCards(currentSeed),
      revealed: [],
      pendingMismatchMs: 0,
      mismatchPair: [],
      totalMatches: 0,
    };
  }

  let state = initialState();

  function evaluateWinner() {
    if (state.scores[0] > state.scores[1]) state.winner = 1;
    else if (state.scores[1] > state.scores[0]) state.winner = 2;
    else state.winner = 0;
  }

  function nextPlayer() {
    state.currentPlayer = state.currentPlayer === 1 ? 2 : 1;
  }

  function finishIfOutOfTime() {
    const p1Out = state.timers[0] <= 0;
    const p2Out = state.timers[1] <= 0;
    if (p1Out && p2Out) {
      state.gameOver = true;
      evaluateWinner();
      return;
    }

    if (state.currentPlayer === 1 && p1Out && !p2Out) {
      state.currentPlayer = 2;
    } else if (state.currentPlayer === 2 && p2Out && !p1Out) {
      state.currentPlayer = 1;
    }
  }

  function resolveMismatch() {
    for (const index of state.mismatchPair) {
      state.cards[index].faceUp = false;
    }
    state.mismatchPair = [];
    state.revealed = [];
    state.pendingMismatchMs = 0;
    nextPlayer();
    finishIfOutOfTime();
  }

  function maybeComplete() {
    if (state.totalMatches === BOARD_SIZE / 2) {
      state.gameOver = true;
      evaluateWinner();
    }
  }

  function advance(ms) {
    if (state.paused || state.gameOver) return;

    const currentIdx = state.currentPlayer - 1;
    state.timers[currentIdx] = Math.max(0, state.timers[currentIdx] - ms);

    if (state.pendingMismatchMs > 0) {
      state.pendingMismatchMs = Math.max(0, state.pendingMismatchMs - ms);
      if (state.pendingMismatchMs === 0) {
        resolveMismatch();
      }
    }

    finishIfOutOfTime();
    maybeComplete();
  }

  function flipCard(index) {
    if (state.paused || state.gameOver) return false;
    if (state.pendingMismatchMs > 0) return false;
    if (index < 0 || index >= state.cards.length) return false;

    const card = state.cards[index];
    if (card.matched || card.faceUp) return false;
    if (state.revealed.length >= 2) return false;

    card.faceUp = true;
    state.revealed.push(index);

    if (state.revealed.length === 2) {
      const [aIdx, bIdx] = state.revealed;
      const a = state.cards[aIdx];
      const b = state.cards[bIdx];
      if (a.symbol === b.symbol) {
        a.matched = true;
        b.matched = true;
        state.scores[state.currentPlayer - 1] += 1;
        state.totalMatches += 1;
        state.revealed = [];
        maybeComplete();
      } else {
        state.mismatchPair = [aIdx, bIdx];
        state.pendingMismatchMs = 800;
      }
    }

    return true;
  }

  function togglePause() {
    if (state.gameOver) return state.paused;
    state.paused = !state.paused;
    return state.paused;
  }

  function reset() {
    state = initialState();
    return cloneState(state);
  }

  function reseed(newSeed) {
    currentSeed = newSeed >>> 0;
    return reset();
  }

  function getState() {
    return cloneState(state);
  }

  return {
    flipCard,
    advance,
    togglePause,
    reset,
    reseed,
    getState,
  };
}
