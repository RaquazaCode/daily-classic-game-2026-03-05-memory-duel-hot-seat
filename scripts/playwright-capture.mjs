import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { chromium } from 'playwright';

const root = process.cwd();
const outDir = path.join(root, 'artifacts', 'playwright');
mkdirSync(outDir, { recursive: true });

const server = spawn('pnpm', ['dev', '--host', '127.0.0.1', '--port', '4173'], {
  cwd: root,
  stdio: ['ignore', 'pipe', 'pipe'],
});

let ready = false;
const logs = [];
function collect(chunk) {
  const line = chunk.toString();
  logs.push(line);
  if (line.includes('http://127.0.0.1:4173')) ready = true;
}
server.stdout.on('data', collect);
server.stderr.on('data', collect);

async function waitReady(timeoutMs = 30000) {
  const start = Date.now();
  while (!ready) {
    if (Date.now() - start > timeoutMs) {
      throw new Error('dev server did not become ready in time');
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
}

function choosePairs(cards) {
  const groups = new Map();
  for (const card of cards) {
    if (!groups.has(card.symbol)) groups.set(card.symbol, []);
    groups.get(card.symbol).push(card.index);
  }
  const symbols = [...groups.keys()];
  return {
    mismatch: [groups.get(symbols[0])[0], groups.get(symbols[1])[0]],
    match: groups.get(symbols[2]),
  };
}

(async () => {
  try {
    await waitReady();
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await page.goto('http://127.0.0.1:4173', { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);

    await page.screenshot({ path: path.join(outDir, 'clip-01-opening.png'), fullPage: true });

    const before = await page.evaluate(() => JSON.parse(window.render_game_to_text()));
    const pairs = choosePairs(before.cards);

    await page.evaluate((payload) => {
      window.__memoryDuel.selectCard(payload.mismatch[0]);
      window.__memoryDuel.selectCard(payload.mismatch[1]);
      window.advanceTime(850);
    }, pairs);

    const afterMismatch = await page.evaluate(() => JSON.parse(window.render_game_to_text()));
    await page.screenshot({ path: path.join(outDir, 'clip-02-turn-swap.png'), fullPage: true });

    await page.evaluate((payload) => {
      window.__memoryDuel.selectCard(payload.match[0]);
      window.__memoryDuel.selectCard(payload.match[1]);
      window.advanceTime(100);
    }, pairs);

    const afterMatch = await page.evaluate(() => JSON.parse(window.render_game_to_text()));
    await page.screenshot({ path: path.join(outDir, 'clip-03-scoring.png'), fullPage: true });

    writeFileSync(path.join(outDir, 'render-start.json'), JSON.stringify(before, null, 2));
    writeFileSync(path.join(outDir, 'render-after-mismatch.json'), JSON.stringify(afterMismatch, null, 2));
    writeFileSync(path.join(outDir, 'render-after-match.json'), JSON.stringify(afterMatch, null, 2));
    writeFileSync(path.join(outDir, 'dev-server.log'), logs.join(''));

    await browser.close();
    server.kill('SIGTERM');
    console.log('playwright capture complete');
  } catch (error) {
    server.kill('SIGTERM');
    writeFileSync(path.join(outDir, 'dev-server.log'), logs.join(''));
    console.error(error);
    process.exit(1);
  }
})();
