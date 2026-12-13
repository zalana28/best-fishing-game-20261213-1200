// Renders the four entry screenshots from the game's own seeded demo
// scenes (shots.json) at 1280x720, and reports each file's size.
//   node tools/shots.mjs

import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serveGame, launchChromium, shotsDir } from './harness.mjs';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const shots = JSON.parse(await readFile(join(repoRoot, 'shots.json'), 'utf8'));

const { server, base } = await serveGame();
const browser = await launchChromium();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

const errors = [];
page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
page.on('pageerror', (err) => errors.push(String(err)));

for (const shot of shots) {
  await page.goto(`${base}/index.html${shot.query}`, { waitUntil: 'load' });
  await page.waitForTimeout(700);
  const path = join(shotsDir, shot.name);
  await page.screenshot({ path, type: 'jpeg', quality: 86 });
  const info = await stat(path);
  console.log(`${shot.name}: ${info.size} bytes`);
}

await browser.close();
server.close();
if (errors.length) {
  console.error('console errors:', errors);
  process.exitCode = 1;
} else {
  console.log('no console errors');
}
