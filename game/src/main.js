// Lantern Pier — a one-day fishing game. Aim and charge a cast, watch the
// bobber, strike on the bite, then fight the fish home against a tension
// needle. Every catch lands in the ledger; coins buy better gear; the day
// runs 06:00 to 19:00 through dawn, noon, weather and dusk.
//
// Demo scenes for screenshots: ?shot=cast|fight|catch|summary&seed=N
// renders one fixed, seeded moment. ?demo=1 shortens the waits so an
// automated playtest can run the whole loop quickly.

import { makeRng, seedFromQuery } from './rng.js';
import { SPECIES, UPGRADES, WEATHERS, rollCatch } from './species.js';
import { PierAudio } from './audio.js';
import {
  VIEW, paletteAt, drawSky, drawWater, drawPier, drawAngler,
  drawFish, drawBobber,
} from './art.js';
import {
  drawLedger, drawPrompt, drawPowerMeter, drawTension, drawTitle,
  drawShop, drawHelp, drawCatchCard, drawSummary, drawPaused,
} from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
const demoFast = params.get('demo') === '1';
const rng = makeRng(seedFromQuery(location.search));
const audio = new PierAudio();

const DAY_SECONDS = demoFast ? 90 : 240;
const DECK_Y = VIEW.surface - 16;

const g = {
  mode: 'title',
  t: 0,
  dayT: 0.04,
  coins: 40,
  earned: 0,
  catches: [],
  streak: 0,
  bestStreak: 0,
  best: null,
  upgrades: { rod: 0, bait: 0, line: 0, lantern: 0 },
  weather: WEATHERS[0],
  weatherTimer: 50,
  prompt: '',
  promptColour: null,
  aimX: 700,
  charging: false,
  power: 0,
  powerDir: 1,
  castAnim: null,
  bobber: null,
  waitTimer: 0,
  nibbleAt: [],
  biteWindow: 0,
  biteAt: 0,
  hooked: null,
  tension: 0,
  tensionZone: [30, 72],
  progress: 0,
  reeling: false,
  surgePhase: 'calm',
  surgeTimer: 0,
  breakMeter: 0,
  slackMeter: 0,
  lastCatch: null,
  shopOpen: false,
  shopNote: '',
  helpOpen: false,
  paused: false,
  particles: [],
  floaters: [],
  ambient: [],
  interested: null,
  messageTimer: 0,
  bestDay: 0,
  newBestDay: false,
  reelClickTimer: 0,
  birdTimer: 6,
};

try {
  g.bestDay = Number.parseInt(localStorage.getItem('lantern-pier-best-day') || '0', 10) || 0;
} catch { g.bestDay = 0; }

// ---- ambient fish: the water is never empty ------------------------------
function spawnAmbient() {
  g.ambient = [];
  for (let i = 0; i < 7; i++) {
    const species = SPECIES[rng.int(0, 6)];
    g.ambient.push({
      species,
      x: rng.range(360, 950),
      y: VIEW.surface + 60 + species.depth * 190 + rng.range(-16, 16),
      dir: rng.chance(0.5) ? 1 : -1,
      speed: rng.range(14, 34),
      size: rng.range(46, 84),
      phase: rng.range(0, 9),
    });
  }
}
spawnAmbient();

function say(prompt, colour = null, seconds = 0) {
  g.prompt = prompt;
  g.promptColour = colour;
  g.messageTimer = seconds;
}

function splash(x, y, count, colour = 'rgba(235,248,255,0.9)', spread = 90) {
  for (let i = 0; i < count; i++) {
    g.particles.push({
      x, y,
      vx: rng.range(-spread, spread),
      vy: rng.range(-190, -40),
      life: rng.range(0.35, 0.8),
      age: 0,
      r: rng.range(1.6, 3.6),
      colour,
      gravity: 520,
    });
  }
}

function sparkle(x, y, count, colour = 'rgba(255,214,140,0.95)') {
  for (let i = 0; i < count; i++) {
    g.particles.push({
      x: x + rng.range(-70, 70), y: y + rng.range(-40, 40),
      vx: rng.range(-24, 24), vy: rng.range(-52, -14),
      life: rng.range(0.6, 1.3), age: 0,
      r: rng.range(1.8, 3.4), colour, gravity: -30,
    });
  }
}

function floater(x, y, str, colour = '#ffc857') {
  g.floaters.push({ x, y, str, colour, age: 0 });
}

// ---- the day --------------------------------------------------------------
function startDay() {
  g.dayT = 0.02;
  g.coins = 40;
  g.earned = 0;
  g.catches = [];
  g.streak = 0;
  g.bestStreak = 0;
  g.best = null;
  g.upgrades = { rod: 0, bait: 0, line: 0, lantern: 0 };
  g.weather = WEATHERS[0];
  g.weatherTimer = demoFast ? 18 : 52;
  g.newBestDay = false;
  g.lastCatch = null;
  g.hooked = null;
  g.bobber = null;
  g.mode = 'aim';
  say('Aim with the mouse — hold to charge, release to cast');
  spawnAmbient();
}

function endDay() {
  g.mode = 'summary';
  g.bobber = null;
  g.hooked = null;
  say('');
  audio.bell();
  if (g.earned > g.bestDay) {
    g.bestDay = g.earned;
    g.newBestDay = true;
    try { localStorage.setItem('lantern-pier-best-day', String(g.earned)); } catch { /* private mode */ }
  }
}

// ---- casting ---------------------------------------------------------------
function castTarget() {
  // Power decides how far past the aim point the bobber carries; a full
  // charge from a far aim reaches the deep, rare water by the headland.
  const reach = 360 + g.power * 600;
  return Math.min(962, Math.max(372, Math.min(g.aimX + g.power * 130, reach)));
}

function beginCharge() {
  if (g.mode !== 'aim') return;
  g.charging = true;
  g.power = 0;
  g.powerDir = 1;
}

function releaseCast() {
  if (g.mode !== 'aim' || !g.charging) return;
  g.charging = false;
  const targetX = castTarget();
  g.castAnim = {
    t: 0,
    dur: 0.55 + g.power * 0.45,
    fromX: 300, fromY: DECK_Y - 190,
    toX: targetX, toY: VIEW.surface,
    peak: 130 + g.power * 130,
  };
  g.mode = 'casting';
  audio.cast();
  say('');
}

function landBobber(x) {
  g.bobber = { x, y: VIEW.surface, dip: 0 };
  g.mode = 'waiting';
  const depthBonus = (x - 372) / 590; // deeper casts wait a touch longer
  const base = demoFast ? rng.range(0.7, 1.4) :
    rng.range(2.6, 6.2) * g.weather.biteFactor * (1 - g.upgrades.bait * 0.16) * (1 + depthBonus * 0.25);
  g.waitTimer = base;
  g.nibbleAt = [base * rng.range(0.35, 0.55), base * rng.range(0.68, 0.85)];
  // One fish takes an interest and drifts over to inspect the bait.
  const species = SPECIES[rng.int(0, 7)];
  g.interested = {
    species,
    x: Math.min(950, x + rng.range(120, 220)),
    y: VIEW.surface + 74 + species.depth * 130,
    dir: -1, size: rng.range(58, 88), phase: rng.range(0, 9),
  };
  splash(x, VIEW.surface, 16);
  audio.plop();
  say(depthBonus > 0.62 ? 'Deep water. Something rare could be down there…' : 'Bobber down. Now we wait…');
}

// ---- bite and fight ---------------------------------------------------------
function startBite() {
  g.mode = 'bite';
  g.biteWindow = 0.95 + g.upgrades.rod * 0.14;
  g.biteAt = g.t;
  if (g.bobber) splash(g.bobber.x, VIEW.surface, 22);
  audio.bite();
  say('!', '#ffc857');
}

function strike() {
  if (g.mode !== 'bite') return;
  const reaction = g.t - g.biteAt;
  const perfect = reaction <= 0.28;
  const deep = g.bobber ? (g.bobber.x - 372) / 590 : 0;
  const baitBonus = g.upgrades.bait + (deep > 0.62 ? 1 : 0);
  const rolled = rollCatch(rng, baitBonus, g.dayT);
  g.hooked = {
    ...rolled,
    perfect,
    x: g.bobber ? g.bobber.x : 700,
    y: VIEW.surface + 96,
    size: 74 + Math.min(70, rolled.kg * 13),
    phase: rng.range(0, 9),
  };
  g.mode = 'fight';
  g.tension = 46;
  g.tensionZone = [30 - g.upgrades.rod * 3, 72 + g.upgrades.rod * 3];
  g.progress = perfect ? 26 : 12;
  g.breakMeter = 0;
  g.slackMeter = 0;
  g.surgePhase = 'calm';
  g.surgeTimer = rng.range(1.4, 2.4) / Math.max(0.4, rolled.species.fight);
  g.interested = null;
  audio.hookSet(perfect);
  if (g.bobber) splash(g.bobber.x, VIEW.surface, 30);
  say(perfect ? 'PERFECT HOOK! Reel it home!' : 'Hooked! Hold to reel — mind the needle', perfect ? '#ffc857' : null);
}

function missBite() {
  g.mode = 'aim';
  g.bobber = null;
  g.interested = null;
  g.streak = 0;
  audio.escape();
  say('Too slow — it spat the hook and left.', '#ffb59a', 2.6);
}

function landFish() {
  const h = g.hooked;
  let paid = h.value;
  const notes = [];
  if (h.perfect) { paid = Math.round(paid * 1.25); notes.push('perfect hook +25%'); }
  if (g.streak + 1 >= 3) { paid = Math.round(paid * 1.1); notes.push(`streak x${g.streak + 1} +10%`); }
  if (g.upgrades.lantern > 0 && g.dayT > 0.78) {
    paid = Math.round(paid * (1 + g.upgrades.lantern * 0.12));
    notes.push('lantern dusk bonus');
  }
  const record = { species: h.species, kg: h.kg, paid, perfect: h.perfect, bonusNote: notes.join(' · ') };
  g.catches.push(record);
  g.coins += paid;
  g.earned += paid;
  g.streak += 1;
  g.bestStreak = Math.max(g.bestStreak, g.streak);
  if (!g.best || record.kg > g.best.kg) g.best = record;
  g.lastCatch = record;
  g.hooked = null;
  g.bobber = null;
  g.mode = 'caught';
  splash(330, VIEW.surface, 42);
  sparkle(470, 250, h.species.rarity === 'legendary' || h.species.rarity === 'epic' ? 46 : 20);
  floater(470, 150, `+${paid}`, '#ffc857');
  audio.splash(true);
  audio.fanfare(h.species.rarity);
  audio.coin();
  say('');
}

function loseFish(reason) {
  const name = g.hooked ? g.hooked.species.name : 'It';
  g.hooked = null;
  g.bobber = null;
  g.streak = 0;
  g.mode = 'aim';
  if (reason === 'snap') {
    audio.snap();
    say(`SNAP! The line parted — the ${name} keeps the hook.`, '#ffb59a', 3);
  } else {
    audio.escape();
    say(`Slack line — the ${name} shook free.`, '#ffb59a', 3);
  }
}

function updateFight(dt) {
  const h = g.hooked;
  if (!h) return;
  const fight = h.species.fight;

  g.surgeTimer -= dt;
  if (g.surgeTimer <= 0) {
    if (g.surgePhase === 'calm') { g.surgePhase = 'warn'; g.surgeTimer = 0.55; }
    else if (g.surgePhase === 'warn') {
      g.surgePhase = 'surge';
      g.surgeTimer = rng.range(0.7, 1.2) * Math.min(1.5, fight);
      splash(h.x, VIEW.surface, 18);
      audio.splash();
    } else {
      g.surgePhase = 'calm';
      g.surgeTimer = rng.range(1.5, 2.6) / Math.max(0.4, fight);
    }
  }

  const surging = g.surgePhase === 'surge';
  if (g.reeling) {
    g.tension += dt * (13 + fight * 9 + (surging ? 30 : 0));
    const inZone = g.tension >= g.tensionZone[0] && g.tension <= g.tensionZone[1];
    g.progress += dt * Math.max(4.4, 13.5 - fight * 3.1) * (inZone ? 1.35 : 0.75);
    g.reelClickTimer -= dt;
    if (g.reelClickTimer <= 0) { audio.reelClick(); g.reelClickTimer = 0.09; }
  } else {
    g.tension -= dt * 34;
    g.progress -= dt * (surging ? 4.6 : 1.1);
  }
  if (surging && !g.reeling) g.tension += dt * 7;
  g.tension = Math.max(0, Math.min(112, g.tension));
  g.progress = Math.max(0, Math.min(100, g.progress));

  if (g.tension > 88) g.breakMeter += dt / (1.05 + g.upgrades.line * 0.75);
  else g.breakMeter = Math.max(0, g.breakMeter - dt * 0.8);
  if (g.tension < 10) g.slackMeter += dt / 1.5;
  else g.slackMeter = Math.max(0, g.slackMeter - dt * 0.8);

  const homeX = 348;
  const startX = g.bobber ? g.bobber.x : 720;
  h.x = startX + (homeX - startX) * (g.progress / 100) + Math.sin(g.t * (surging ? 13 : 6)) * (surging ? 15 : 6);
  h.y = VIEW.surface + 96 - (g.progress / 100) * 58 + Math.sin(g.t * 5.2) * 13;
  if (g.progress > 72 && rng.chance(dt * 7)) splash(h.x, VIEW.surface, 7);

  if (g.breakMeter >= 1) loseFish('snap');
  else if (g.slackMeter >= 1) loseFish('slack');
  else if (g.progress >= 100) landFish();
}

// ---- shop -------------------------------------------------------------------
function buy(index) {
  const up = UPGRADES[index];
  if (!up) return;
  const level = g.upgrades[up.id];
  if (level >= 3) { g.shopNote = `${up.name} is already the finest Marta stocks.`; audio.denied(); return; }
  const price = up.prices[level];
  if (g.coins < price) {
    g.shopNote = `Not yet — ${up.levels[level + 1]} costs ${price}, you have ${g.coins}.`;
    audio.denied();
    return;
  }
  g.coins -= price;
  g.upgrades[up.id] = level + 1;
  g.shopNote = `Yours: ${up.levels[level + 1]}. Marta nods, once.`;
  audio.buy();
}

// ---- input ------------------------------------------------------------------
function press() {
  audio.wake();
  if (g.helpOpen) { g.helpOpen = false; return; }
  if (g.shopOpen) return;
  if (g.paused) { g.paused = false; return; }
  if (g.mode === 'title') { startDay(); return; }
  if (g.mode === 'summary') { startDay(); return; }
  if (g.mode === 'aim') beginCharge();
  else if (g.mode === 'bite') strike();
  else if (g.mode === 'fight') g.reeling = true;
  else if (g.mode === 'caught') advanceFromCatch();
}

function release() {
  if (g.mode === 'aim' && g.charging) releaseCast();
  g.reeling = false;
}

function advanceFromCatch() {
  if (g.dayT >= 1) { endDay(); return; }
  g.mode = 'aim';
  say('Aim with the mouse — hold to charge, release to cast');
}

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW.w,
    y: ((event.clientY - rect.top) / rect.height) * VIEW.h,
  };
}

canvas.addEventListener('mousemove', (event) => {
  const pos = canvasPos(event);
  if (pos.x < VIEW.panelX) g.aimX = Math.max(380, Math.min(960, pos.x));
});
canvas.addEventListener('mousedown', (event) => {
  const pos = canvasPos(event);
  audio.wake();
  if (g.shopOpen) {
    for (let i = 0; i < UPGRADES.length; i++) {
      const y = 232 + i * 88;
      if (pos.x >= 118 && pos.x <= VIEW.panelX - 118 && pos.y >= y && pos.y <= y + 76) { buy(i); return; }
    }
    return;
  }
  press();
});
window.addEventListener('mouseup', release);
canvas.addEventListener('touchstart', (event) => { event.preventDefault(); press(); }, { passive: false });
window.addEventListener('touchend', (event) => { event.preventDefault(); release(); }, { passive: false });

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === ' ' || key === 'arrowleft' || key === 'arrowright') event.preventDefault();
  if (event.repeat) return;
  audio.wake();
  if (key === 'm') { say(audio.toggleMute() ? 'Sound off' : 'Sound on', null, 1.6); return; }
  if (key === 'h') { g.helpOpen = !g.helpOpen; return; }
  if (key === 'escape') {
    if (g.helpOpen) g.helpOpen = false;
    else if (g.shopOpen) g.shopOpen = false;
    else if (g.mode !== 'title' && g.mode !== 'summary') g.paused = !g.paused;
    return;
  }
  if (key === 'p') {
    if (g.mode !== 'title' && g.mode !== 'summary') g.paused = !g.paused;
    return;
  }
  if (key === 's') {
    if (['aim', 'waiting', 'caught'].includes(g.mode)) {
      g.shopOpen = !g.shopOpen;
      g.shopNote = '';
    }
    return;
  }
  if (g.shopOpen && ['1', '2', '3', '4'].includes(key)) { buy(Number(key) - 1); return; }
  if (key === 'arrowleft') g.aimX = Math.max(380, g.aimX - 26);
  if (key === 'arrowright') g.aimX = Math.min(960, g.aimX + 26);
  if (key === ' ' || key === 'enter') press();
});
window.addEventListener('keyup', (event) => {
  if (event.key === ' ') release();
});

// ---- simulation ---------------------------------------------------------------
function update(dt) {
  g.t += dt;
  const frozen = g.paused || g.shopOpen || g.helpOpen;
  if (frozen) return;

  const fishing = ['aim', 'casting', 'waiting', 'bite', 'fight', 'caught'].includes(g.mode);
  if (fishing) {
    g.dayT = Math.min(1.02, g.dayT + dt / DAY_SECONDS);
    g.weatherTimer -= dt;
    if (g.weatherTimer <= 0 && g.mode !== 'fight') {
      g.weather = rng.pick(WEATHERS);
      g.weatherTimer = demoFast ? 16 : rng.range(42, 64);
      if (['aim', 'waiting'].includes(g.mode)) {
        say(`Weather turns: ${g.weather.label.toLowerCase()} — ${g.weather.note}.`, null, 3.2);
      }
    }
    g.birdTimer -= dt;
    if (g.birdTimer <= 0) { audio.bird(); g.birdTimer = rng.range(5, 13); }
  }
  if (g.messageTimer > 0) {
    g.messageTimer -= dt;
    if (g.messageTimer <= 0 && g.mode === 'aim') {
      say('Aim with the mouse — hold to charge, release to cast');
    }
  }

  for (const fish of g.ambient) {
    fish.x += fish.dir * fish.speed * dt;
    fish.phase += dt * 6;
    if (fish.x > 965) fish.dir = -1;
    if (fish.x < 345) fish.dir = 1;
  }
  if (g.interested && g.bobber) {
    const f = g.interested;
    const tx = g.bobber.x + 34;
    const ty = VIEW.surface + 82;
    f.x += (tx - f.x) * Math.min(1, dt * 0.85);
    f.y += (ty - f.y) * Math.min(1, dt * 0.85);
    f.dir = tx >= f.x ? 1 : -1;
    f.phase += dt * 7;
  }

  if (g.mode === 'aim' && g.charging) {
    g.power += g.powerDir * dt * 1.15;
    if (g.power >= 1) { g.power = 1; g.powerDir = -1; }
    if (g.power <= 0) { g.power = 0; g.powerDir = 1; }
  }

  if (g.mode === 'casting' && g.castAnim) {
    g.castAnim.t += dt;
    if (g.castAnim.t >= g.castAnim.dur) {
      const x = g.castAnim.toX;
      g.castAnim = null;
      landBobber(x);
    }
  }

  if (g.mode === 'waiting') {
    g.waitTimer -= dt;
    if (g.nibbleAt.length && g.waitTimer <= g.nibbleAt[0]) {
      g.nibbleAt.shift();
      if (g.bobber) { g.bobber.dip = 7; splash(g.bobber.x, VIEW.surface, 5); }
      audio.nibble();
      say('A nibble… not yet. Wait for the plunge.', null, 1.8);
    }
    if (g.bobber) g.bobber.dip = Math.max(0, g.bobber.dip - dt * 26);
    if (g.waitTimer <= 0) startBite();
  }

  if (g.mode === 'bite') {
    if (g.bobber) g.bobber.dip = 16 + Math.sin(g.t * 26) * 4;
    if (g.t - g.biteAt > g.biteWindow) missBite();
  }

  if (g.mode === 'fight') updateFight(dt);

  if (g.dayT >= 1 && ['aim', 'waiting'].includes(g.mode)) endDay();

  for (const p of g.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.gravity * dt;
  }
  g.particles = g.particles.filter((p) => p.age < p.life);
  for (const f of g.floaters) { f.age += dt; f.y -= dt * 34; }
  g.floaters = g.floaters.filter((f) => f.age < 1.6);
}

// ---- drawing ------------------------------------------------------------------
function drawLine(tipX, tipY, endX, endY, sag) {
  ctx.strokeStyle = 'rgba(250,252,255,0.85)';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.quadraticCurveTo((tipX + endX) / 2, Math.max(tipY, endY) + sag, endX, endY);
  ctx.stroke();
}

function draw() {
  const pal = paletteAt(g.dayT);
  drawSky(ctx, pal, g.dayT, g.t, g.weather.id);
  drawWater(ctx, pal, g.t, g.weather.id);

  for (const fish of g.ambient) {
    drawFish(ctx, fish.species, fish.x, fish.y + Math.sin(fish.phase * 0.6) * 5,
      fish.size, fish.dir, fish.phase, 0.82);
  }
  if (g.interested && (g.mode === 'waiting' || g.mode === 'bite')) {
    const f = g.interested;
    drawFish(ctx, f.species, f.x, f.y, f.size, f.dir, f.phase, 0.96);
  }

  drawPier(ctx, g.t, g.upgrades.lantern, g.dayT);

  // Aim guide: dotted arc and a landing ring, deeper water labelled.
  if (g.mode === 'aim') {
    const targetX = g.charging ? castTarget() : Math.min(962, Math.max(372, g.aimX));
    ctx.save();
    ctx.strokeStyle = 'rgba(255,243,214,0.75)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([3, 9]);
    ctx.beginPath();
    ctx.moveTo(312, DECK_Y - 196);
    ctx.quadraticCurveTo((312 + targetX) / 2, DECK_Y - 330, targetX, VIEW.surface);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#ffc857';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(targetX, VIEW.surface + 4, 30 + Math.sin(g.t * 4) * 4, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillStyle = 'rgba(255,243,214,0.95)';
    ctx.textAlign = 'center';
    const depth = (targetX - 372) / 590;
    ctx.fillText(depth > 0.62 ? 'deep water — rarer fish' : depth > 0.3 ? 'mid water' : 'the shallows',
      targetX, VIEW.surface - 26);
    ctx.restore();
  }

  const bend = g.mode === 'fight' ? Math.min(1, g.tension / 95) :
    g.mode === 'bite' ? 0.55 : g.charging ? g.power * 0.3 : 0.06;
  const swing = g.mode === 'casting' && g.castAnim ?
    Math.sin((g.castAnim.t / g.castAnim.dur) * Math.PI) * 0.9 - 0.3 :
    g.charging ? -0.35 - g.power * 0.3 : 0;
  const rod = drawAngler(ctx, 218, DECK_Y, g.t, bend, swing, g.mode === 'fight' && g.reeling);

  if (g.mode === 'casting' && g.castAnim) {
    const a = g.castAnim;
    const k = Math.min(1, a.t / a.dur);
    const x = a.fromX + (a.toX - a.fromX) * k;
    const y = a.fromY + (a.toY - a.fromY) * k - Math.sin(k * Math.PI) * a.peak;
    drawLine(rod.tipX, rod.tipY, x, y, 26 * (1 - k));
    drawBobber(ctx, x, y, g.t);
  }

  if (g.bobber && ['waiting', 'bite', 'fight'].includes(g.mode)) {
    const dip = g.mode === 'fight' ? 20 : g.bobber.dip;
    const bobY = drawBobber(ctx, g.bobber.x, g.bobber.y, g.t, dip);
    if (g.mode === 'fight' && g.hooked) {
      drawLine(rod.tipX, rod.tipY, g.hooked.x + g.hooked.size * 0.42, g.hooked.y - 6, 4);
      ctx.strokeStyle = 'rgba(250,252,255,0.5)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(g.bobber.x, bobY);
      ctx.lineTo(g.hooked.x + g.hooked.size * 0.42, g.hooked.y - 6);
      ctx.stroke();
    } else {
      drawLine(rod.tipX, rod.tipY, g.bobber.x, bobY - 14, 30);
      // Leader down to the hook, bait and all.
      ctx.strokeStyle = 'rgba(250,252,255,0.55)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(g.bobber.x, bobY + 6);
      ctx.quadraticCurveTo(g.bobber.x + 8, bobY + 44, g.bobber.x + 4, bobY + 78);
      ctx.stroke();
      ctx.fillStyle = '#e8d9a8';
      ctx.beginPath(); ctx.arc(g.bobber.x + 4, bobY + 80, 4.5, 0, Math.PI * 2); ctx.fill();
    }
  }

  if (g.mode === 'fight' && g.hooked) {
    const h = g.hooked;
    const dir = h.x > 420 ? -1 : 1;
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.rotate(Math.sin(g.t * 7) * 0.16 * (g.surgePhase === 'surge' ? 1.8 : 1));
    ctx.translate(-h.x, -h.y);
    drawFish(ctx, h.species, h.x, h.y, h.size, dir, g.t * 13);
    ctx.restore();
    if (g.surgePhase === 'warn') {
      ctx.font = 'bold 34px Georgia, serif';
      ctx.fillStyle = '#ffb59a';
      ctx.textAlign = 'center';
      ctx.fillText('…', h.x, h.y - 64);
    }
  }

  if (g.mode === 'bite' && g.bobber) {
    const pop = 1 + Math.sin(g.t * 18) * 0.14;
    ctx.save();
    ctx.translate(g.bobber.x, VIEW.surface - 74);
    ctx.scale(pop, pop);
    ctx.fillStyle = '#d64541';
    ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff3d6';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.font = 'bold 40px Georgia, serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, 2);
    ctx.restore();
  }

  for (const p of g.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.colour;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of g.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1.6);
    ctx.font = 'bold 30px Georgia, serif';
    ctx.fillStyle = f.colour;
    ctx.textAlign = 'center';
    ctx.fillText(f.str, f.x, f.y);
  }
  ctx.globalAlpha = 1;

  // Dusk fireflies once the light goes.
  if (g.dayT > 0.8) {
    ctx.fillStyle = 'rgba(255,230,150,0.9)';
    for (let i = 0; i < 16; i++) {
      const fx = 120 + ((i * 173) % 820) + Math.sin(g.t * 0.9 + i * 2.4) * 26;
      const fy = 300 + ((i * 89) % 150) + Math.cos(g.t * 1.2 + i) * 16;
      ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(g.t * 1.7 + i * 1.9));
      ctx.beginPath(); ctx.arc(fx, fy, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawLedger(ctx, g);
  if (g.mode !== 'title' && g.mode !== 'summary') drawPrompt(ctx, g);
  if (g.mode === 'aim' && g.charging) drawPowerMeter(ctx, g);
  if (g.mode === 'fight') drawTension(ctx, g);
  if (g.mode === 'title') drawTitle(ctx, g);
  if (g.mode === 'caught') drawCatchCard(ctx, g);
  if (g.mode === 'summary') drawSummary(ctx, g);
  if (g.shopOpen) drawShop(ctx, g);
  if (g.helpOpen) drawHelp(ctx, g);
  if (g.paused) drawPaused(ctx);
}

// ---- screenshot scenes ---------------------------------------------------------
// Each scene is the real game state, arranged at a fixed moment with a
// seeded ledger, so screenshots show the loop exactly as a player sees it.
function seedLedger() {
  const mk = (id, kg, paid) => ({ species: SPECIES.find((s) => s.id === id), kg, paid, perfect: false, bonusNote: '' });
  g.catches = [mk('perch', 0.82, 13), mk('sunfin', 1.05, 16), mk('trout', 1.94, 31), mk('carp', 3.1, 38)];
  g.earned = 98;
  g.coins = 138;
  g.streak = 3;
  g.bestStreak = 3;
  g.best = g.catches[3];
  g.upgrades = { rod: 1, bait: 1, line: 0, lantern: 1 };
}

function setupShot(name) {
  g.t = 12.4;
  seedLedger();
  if (name === 'cast') {
    g.mode = 'waiting';
    g.dayT = 0.16;
    g.weather = WEATHERS[1];
    g.bobber = { x: 742, y: VIEW.surface, dip: 3 };
    const species = SPECIES.find((s) => s.id === 'trout');
    g.interested = { species, x: 806, y: VIEW.surface + 84, dir: -1, size: 86, phase: 2.2 };
    say('A Copper Trout is circling your bobber…');
  } else if (name === 'fight') {
    g.mode = 'fight';
    g.dayT = 0.58;
    g.weather = WEATHERS[0];
    g.bobber = { x: 690, y: VIEW.surface, dip: 20 };
    const species = SPECIES.find((s) => s.id === 'koi');
    g.hooked = { species, kg: 3.84, value: 148, perfect: true, x: 586, y: VIEW.surface + 52, size: 124, phase: 1 };
    g.tension = 61;
    g.tensionZone = [27, 75];
    g.progress = 57;
    g.reeling = true;
    g.surgePhase = 'calm';
    splash(586, VIEW.surface, 26);
    say('PERFECT HOOK! Reel it home!', '#ffc857');
  } else if (name === 'catch') {
    g.mode = 'caught';
    g.dayT = 0.83;
    g.weather = WEATHERS[0];
    const species = SPECIES.find((s) => s.id === 'koi');
    g.lastCatch = { species, kg: 3.84, paid: 185, perfect: true, bonusNote: 'perfect hook +25%' };
    g.catches.push(g.lastCatch);
    g.earned += 185;
    g.coins += 185;
    g.streak = 4;
    g.best = g.lastCatch;
    sparkle(470, 250, 40);
    say('');
  } else if (name === 'summary') {
    g.mode = 'summary';
    g.dayT = 1;
    g.weather = WEATHERS[0];
    const extra = [
      { species: SPECIES.find((s) => s.id === 'eel'), kg: 2.2, paid: 57, perfect: false, bonusNote: '' },
      { species: SPECIES.find((s) => s.id === 'koi'), kg: 3.84, paid: 185, perfect: true, bonusNote: '' },
      { species: SPECIES.find((s) => s.id === 'catfish'), kg: 6.41, paid: 98, perfect: false, bonusNote: '' },
      { species: SPECIES.find((s) => s.id === 'lantern'), kg: 4.27, paid: 310, perfect: true, bonusNote: '' },
      { species: SPECIES.find((s) => s.id === 'perch'), kg: 0.64, paid: 10, perfect: false, bonusNote: '' },
    ];
    g.catches.push(...extra);
    g.earned = 758;
    g.coins = 798;
    g.best = extra[3];
    g.bestStreak = 6;
    g.newBestDay = true;
    say('');
  }
}

// Hooks for automated playtests: read state, and drive the same press /
// release path a player's hands use.
window.__lantern = {
  snapshot() {
    return {
      mode: g.mode, coins: g.coins, earned: g.earned, catches: g.catches.length,
      streak: g.streak, tension: Math.round(g.tension), progress: Math.round(g.progress),
      dayT: Number(g.dayT.toFixed(3)), shopOpen: g.shopOpen, prompt: g.prompt,
    };
  },
  press, release, buy,
  openShop() { g.shopOpen = true; },
  closeShop() { g.shopOpen = false; },
};

if (shotMode) {
  setupShot(shotMode);
  draw();
  // Keep redrawing the arranged moment so a screenshot can be taken any
  // time after load; the state itself never advances.
  const still = () => { draw(); requestAnimationFrame(still); };
  requestAnimationFrame(still);
} else {
  say('');
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
