import './style.css';
import { createGame } from './game-core.js';

const TURN_TIME_MS = 40000;
const STEP_MS = 1000 / 60;
const app = document.querySelector('#app');
const game = createGame({ seed: 20260305, turnTimeMs: TURN_TIME_MS });
let cursorIndex = 0;
let lastTs = performance.now();
let accumulator = 0;

app.innerHTML = `
  <main class="shell">
    <header>
      <h1>Memory Duel</h1>
      <p>Hot-seat competition: match pairs before your clock burns out.</p>
    </header>
    <section class="hud">
      <div class="player player-1"><strong>P1</strong><span id="score-1">0</span><small id="time-1">40.0s</small></div>
      <div class="status">
        <strong id="turn">Turn: Player 1</strong>
        <span id="message">Arrows move, Enter flips, P pauses, R resets.</span>
      </div>
      <div class="player player-2"><strong>P2</strong><span id="score-2">0</span><small id="time-2">40.0s</small></div>
    </section>
    <section id="board" class="board" aria-label="memory duel board"></section>
  </main>
`;

const boardEl = document.querySelector('#board');
const score1El = document.querySelector('#score-1');
const score2El = document.querySelector('#score-2');
const time1El = document.querySelector('#time-1');
const time2El = document.querySelector('#time-2');
const turnEl = document.querySelector('#turn');
const msgEl = document.querySelector('#message');

function clampCursor(index) {
  const cardCount = game.getState().cards.length;
  cursorIndex = ((index % cardCount) + cardCount) % cardCount;
}

function moveCursor(dx, dy) {
  const row = Math.floor(cursorIndex / 4);
  const col = cursorIndex % 4;
  const nextRow = (row + dy + 4) % 4;
  const nextCol = (col + dx + 4) % 4;
  clampCursor(nextRow * 4 + nextCol);
}

function updateMessage(state) {
  if (state.gameOver) {
    if (state.winner === 0) {
      msgEl.textContent = 'Draw game. Press R to reset.';
      return;
    }
    msgEl.textContent = `Player ${state.winner} wins. Press R to reset.`;
    return;
  }

  if (state.paused) {
    msgEl.textContent = 'Paused. Press P to continue.';
    return;
  }

  if (state.pendingMismatchMs > 0) {
    msgEl.textContent = 'Mismatch! turn will switch.';
    return;
  }

  msgEl.textContent = 'Arrows move, Enter flips, P pauses, R resets.';
}

function renderBoard(state) {
  boardEl.innerHTML = '';
  state.cards.forEach((card, idx) => {
    const cell = document.createElement('button');
    cell.className = 'card';
    if (card.faceUp || card.matched) {
      cell.classList.add('revealed');
      cell.textContent = card.symbol;
    } else {
      cell.textContent = '?';
    }
    if (card.matched) cell.classList.add('matched');
    if (idx === cursorIndex) cell.classList.add('cursor');
    cell.dataset.index = String(idx);
    cell.setAttribute('aria-label', `Card ${idx + 1}`);
    cell.addEventListener('click', () => {
      clampCursor(idx);
      game.flipCard(idx);
      render();
    });
    boardEl.appendChild(cell);
  });
}

function render() {
  const state = game.getState();
  score1El.textContent = String(state.scores[0]);
  score2El.textContent = String(state.scores[1]);
  time1El.textContent = `${(state.timers[0] / 1000).toFixed(1)}s`;
  time2El.textContent = `${(state.timers[1] / 1000).toFixed(1)}s`;
  turnEl.textContent = `Turn: Player ${state.currentPlayer}${state.paused ? ' (Paused)' : ''}`;
  updateMessage(state);
  renderBoard(state);
}

function step(ms = STEP_MS) {
  game.advance(ms);
  render();
}

function tick(ts) {
  const delta = Math.min(ts - lastTs, 120);
  lastTs = ts;
  accumulator += delta;
  while (accumulator >= STEP_MS) {
    step(STEP_MS);
    accumulator -= STEP_MS;
  }
  requestAnimationFrame(tick);
}

window.addEventListener('keydown', (event) => {
  if (event.code === 'ArrowLeft') moveCursor(-1, 0);
  if (event.code === 'ArrowRight') moveCursor(1, 0);
  if (event.code === 'ArrowUp') moveCursor(0, -1);
  if (event.code === 'ArrowDown') moveCursor(0, 1);
  if (event.code === 'Enter' || event.code === 'Space') game.flipCard(cursorIndex);
  if (event.code === 'KeyP') game.togglePause();
  if (event.code === 'KeyR') {
    game.reset();
    cursorIndex = 0;
  }
  render();
});

window.advanceTime = (ms) => {
  const frames = Math.max(1, Math.round(ms / STEP_MS));
  for (let i = 0; i < frames; i += 1) {
    step(STEP_MS);
  }
};

window.render_game_to_text = () => {
  const state = game.getState();
  return JSON.stringify({
    game: 'memory-duel-hot-seat',
    paused: state.paused,
    game_over: state.gameOver,
    winner: state.winner,
    current_player: state.currentPlayer,
    scores: { player1: state.scores[0], player2: state.scores[1] },
    timers_ms: { player1: state.timers[0], player2: state.timers[1] },
    cursor_index: cursorIndex,
    matched_pairs: state.totalMatches,
    pending_mismatch_ms: state.pendingMismatchMs,
    cards: state.cards.map((card, idx) => ({
      index: idx,
      symbol: card.symbol,
      matched: card.matched,
      face_up: card.faceUp,
    })),
  });
};

window.__memoryDuel = {
  selectCard(index) {
    clampCursor(index);
    game.flipCard(index);
    render();
  },
  getState() {
    return game.getState();
  },
};

render();
requestAnimationFrame(tick);
