// Automated playtest: drives Lantern Pier with real keyboard and mouse
// events through the whole loop — start, charge a cast, wait for the
// bite, strike, fight the tension needle home, open the shop, pause —
// and fails on any console error or a loop that never lands a catch.
//   node tools/playtest.mjs

import { serveGame, launchChromium } from './harness.mjs';

const { server, base } = await serveGame();
const browser = await launchChromium();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

const errors = [];
page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
page.on('pageerror', (err) => errors.push(String(err)));

const snap = () => page.evaluate(() => window.__lantern.snapshot());
const waitMode = async (modes, timeoutMs) => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const s = await snap();
    if (modes.includes(s.mode)) return s;
    await page.waitForTimeout(60);
  }
  throw new Error(`timed out waiting for ${modes.join('/')}; last=${JSON.stringify(await snap())}`);
};

await page.goto(`${base}/index.html?demo=1&seed=3`, { waitUntil: 'load' });
await page.waitForTimeout(400);
console.log('title:', JSON.stringify(await snap()));

await page.keyboard.press('Space'); // start the day
await waitMode(['aim'], 3000);
await page.mouse.move(820, 300);

let caught = false;
for (let attempt = 1; attempt <= 4 && !caught; attempt++) {
  await page.keyboard.down('Space'); // charge
  await page.waitForTimeout(520);
  await page.keyboard.up('Space'); // cast
  const waiting = await waitMode(['waiting', 'bite'], 6000);
  console.log(`attempt ${attempt} cast ->`, waiting.mode, JSON.stringify(waiting));
  const bite = await waitMode(['bite'], 9000);
  console.log('bite!', JSON.stringify(bite));
  await page.keyboard.press('Space'); // strike
  const fight = await waitMode(['fight', 'aim'], 3000);
  if (fight.mode !== 'fight') { console.log('missed the strike, recasting'); continue; }
  console.log('fight:', JSON.stringify(fight));

  // Reel with the needle: hold under 60, ease off above it.
  let holding = false;
  const deadline = Date.now() + 45000;
  while (Date.now() < deadline) {
    const s = await snap();
    if (s.mode !== 'fight') break;
    if (!holding && s.tension < 58) { await page.keyboard.down('Space'); holding = true; }
    if (holding && s.tension > 66) { await page.keyboard.up('Space'); holding = false; }
    await page.waitForTimeout(70);
  }
  if (holding) await page.keyboard.up('Space');
  const after = await snap();
  console.log('after fight:', JSON.stringify(after));
  if (after.mode === 'caught') {
    caught = true;
    await page.keyboard.press('Space'); // back to aiming
    await waitMode(['aim'], 3000);
  }
}
if (!caught) throw new Error('never landed a catch in 4 attempts');

await page.keyboard.press('s'); // shop
await page.waitForTimeout(250);
let s = await snap();
console.log('shop open:', JSON.stringify(s));
if (!s.shopOpen) throw new Error('shop did not open');
await page.keyboard.press('1'); // try to buy the rod upgrade
await page.waitForTimeout(200);
console.log('after buy attempt:', JSON.stringify(await snap()));
await page.keyboard.press('Escape');
await page.keyboard.press('p'); // pause
await page.waitForTimeout(200);
await page.keyboard.press('p'); // resume
await page.keyboard.press('h'); // help
await page.waitForTimeout(200);
await page.keyboard.press('h');

s = await snap();
console.log('final:', JSON.stringify(s));
await browser.close();
server.close();

if (errors.length) {
  console.error('console errors:', errors);
  process.exitCode = 1;
} else {
  console.log('PLAYTEST PASS: full loop landed a catch, zero console errors');
}
