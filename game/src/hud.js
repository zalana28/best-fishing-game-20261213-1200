// Heads-up display and overlay screens for Lantern Pier: the right-hand
// ledger panel (coins, catch log, gear), the prompt banner, the tension
// meter, and the title / shop / help / catch-card / day-end screens.

import { VIEW, panel, roundedRect, drawCoin, drawFish, drawStar } from './art.js';
import { RARITIES, UPGRADES, SPECIES } from './species.js';

const INK = '#f6ecd8';
const DIM = '#c8bfa8';
const GOLD = '#ffc857';

function text(ctx, str, x, y, size, colour = INK, align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function clockLabel(dayFraction) {
  const minutes = 6 * 60 + dayFraction * 13 * 60;
  const hh = Math.floor(minutes / 60);
  const mm = Math.floor(minutes % 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function drawLedger(ctx, g) {
  const x = VIEW.panelX + 12;
  const w = VIEW.w - VIEW.panelX - 24;
  panel(ctx, VIEW.panelX + 6, 10, VIEW.w - VIEW.panelX - 12, VIEW.h - 20, 'rgba(18,28,44,0.92)');

  text(ctx, 'LANTERN PIER', x + w / 2, 38, 25, GOLD, 'center');
  text(ctx, `${clockLabel(g.dayT)}  ·  ${g.weather.label}`, x + w / 2, 66, 17, DIM, 'center', 'normal');

  // Day progress: a sun travelling its little track.
  const trackY = 92;
  ctx.strokeStyle = 'rgba(246,236,216,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x + 8, trackY); ctx.lineTo(x + w - 8, trackY); ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(x + 8 + (w - 16) * Math.min(1, g.dayT), trackY, 7, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, '06:00', x + 8, trackY + 17, 12, DIM, 'left', 'normal');
  text(ctx, '19:00', x + w - 8, trackY + 17, 12, DIM, 'right', 'normal');

  // Coins, catches, streak.
  drawCoin(ctx, x + 20, 140, 13);
  text(ctx, `${g.coins}`, x + 42, 141, 30, GOLD);
  text(ctx, 'coins', x + 42 + ctx.measureText(`${g.coins}`).width + 8, 146, 15, DIM, 'left', 'normal');
  text(ctx, `Caught  ${g.catches.length}`, x + w - 6, 132, 19, INK, 'right');
  if (g.streak >= 2) {
    text(ctx, `Streak x${g.streak}`, x + w - 6, 158, 17, '#ff9a5a', 'right');
  } else {
    text(ctx, `Best  ${g.best ? `${g.best.kg.toFixed(1)} kg` : '—'}`, x + w - 6, 158, 16, DIM, 'right', 'normal');
  }

  ctx.strokeStyle = 'rgba(255,214,150,0.3)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(x, 182); ctx.lineTo(x + w, 182); ctx.stroke();

  text(ctx, "TODAY'S CATCH LOG", x, 202, 16, GOLD);
  const rows = g.catches.slice(-7).reverse();
  if (rows.length === 0) {
    text(ctx, 'Nothing yet. The water', x, 232, 16, DIM, 'left', 'normal');
    text(ctx, 'is keeping its secrets.', x, 254, 16, DIM, 'left', 'normal');
  }
  rows.forEach((c, i) => {
    const y = 230 + i * 34;
    const rarity = RARITIES[c.species.rarity];
    ctx.fillStyle = rarity.colour;
    ctx.beginPath(); ctx.arc(x + 7, y, 5.5, 0, Math.PI * 2); ctx.fill();
    text(ctx, c.species.name, x + 20, y - 6, 16.5, INK);
    text(ctx, `${c.kg.toFixed(2)} kg · ${rarity.label}`, x + 20, y + 12, 12.5, DIM, 'left', 'normal');
    text(ctx, `+${c.paid}`, x + w - 2, y, 18, GOLD, 'right');
  });

  const logBottom = 230 + Math.max(rows.length, 2) * 34 + 6;
  ctx.strokeStyle = 'rgba(255,214,150,0.3)';
  ctx.beginPath(); ctx.moveTo(x, logBottom); ctx.lineTo(x + w, logBottom); ctx.stroke();
  text(ctx, 'Day so far', x, logBottom + 20, 16, DIM, 'left', 'normal');
  text(ctx, `${g.earned} coins`, x + w - 2, logBottom + 20, 19, GOLD, 'right');

  // A rotating scrap of pier wisdom fills the ledger's quiet stretch.
  const wisdomY = logBottom + 48;
  if (wisdomY + 88 < 520) {
    text(ctx, 'PIER WISDOM', x, wisdomY, 14.5, GOLD);
    const tips = g.dayT < 0.14
      ? ['Dawn is a golden hour:', 'rare fish bite boldly now.']
      : g.dayT > 0.78
        ? ['Dusk is a golden hour:', 'a lantern makes it pay.']
        : g.weather.id === 'rain'
          ? ['Rain rings on the water:', 'bites come quicker today.']
          : ['Cast deep past the headland', 'shadow for rarer fish.'];
    text(ctx, tips[0], x, wisdomY + 26, 15.5, DIM, 'left', 'normal');
    text(ctx, tips[1], x, wisdomY + 48, 15.5, DIM, 'left', 'normal');
    text(ctx, `Weather: ${g.weather.note}.`, x, wisdomY + 76, 14.5, '#9fb4c4', 'left', 'normal');
  }

  // Gear summary and the shop invitation.
  const gearY = Math.max(logBottom + 52, 520);
  text(ctx, 'GEAR  ·  press S for the shop', x, gearY, 14.5, GOLD);
  UPGRADES.forEach((up, i) => {
    const y = gearY + 26 + i * 27;
    text(ctx, up.levels[g.upgrades[up.id]], x, y, 15, INK, 'left', 'normal');
    for (let pip = 0; pip < 3; pip++) {
      ctx.fillStyle = pip < g.upgrades[up.id] ? GOLD : 'rgba(246,236,216,0.25)';
      ctx.beginPath();
      ctx.arc(x + w - 34 + pip * 15, y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  text(ctx, 'H help · P pause · M sound', x + w / 2, VIEW.h - 28, 13.5, DIM, 'center', 'normal');
}

export function drawPrompt(ctx, g) {
  if (!g.prompt) return;
  ctx.font = 'bold 24px Georgia, serif';
  const w = ctx.measureText(g.prompt).width + 52;
  const x = (VIEW.panelX - w) / 2;
  panel(ctx, x, 16, w, 48, 'rgba(16,26,40,0.78)');
  text(ctx, g.prompt, VIEW.panelX / 2, 41, 24, g.promptColour || INK, 'center');
}

export function drawPowerMeter(ctx, g) {
  const x = 330, y = 640, w = 360, h = 22;
  panel(ctx, x - 14, y - 34, w + 28, 74, 'rgba(16,26,40,0.8)');
  text(ctx, 'CAST POWER', x, y - 16, 15, GOLD);
  roundedRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = 'rgba(246,236,216,0.18)';
  ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fd4c1');
  grad.addColorStop(0.65, '#ffc857');
  grad.addColorStop(1, '#e2603f');
  roundedRect(ctx, x, y, Math.max(14, w * g.power), h, 10);
  ctx.fillStyle = grad;
  ctx.fill();
}

export function drawTension(ctx, g) {
  const x = 250, y = 636, w = 500, h = 26;
  panel(ctx, x - 18, y - 58, w + 36, 118, 'rgba(16,26,40,0.85)');
  const label = g.surgePhase === 'surge' ? 'IT RUNS!  Ease off!' :
    g.surgePhase === 'warn' ? 'It is gathering itself…' :
    g.reeling ? 'Reeling — keep the needle in the green' : 'Hold SPACE / mouse to reel';
  text(ctx, label, x + w / 2, y - 36, 21, g.surgePhase === 'surge' ? '#ff9a5a' : INK, 'center');

  // The bar: slack (blue), safe (green), danger (red).
  const [lo, hi] = g.tensionZone;
  const segments = [
    [0, lo, '#4a7fb5'], [lo, hi, '#58b368'], [hi, 88, '#e0a83c'], [88, 100, '#d64541'],
  ];
  for (const [a, b, colour] of segments) {
    ctx.fillStyle = colour;
    ctx.fillRect(x + (w * a) / 100, y, (w * (b - a)) / 100, h);
  }
  roundedRect(ctx, x, y, w, h, 8);
  ctx.strokeStyle = 'rgba(246,236,216,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'SLACK', x + (w * lo) / 200, y + h / 2, 13, '#eaf4ff', 'center');
  text(ctx, 'SAFE', x + (w * (lo + hi)) / 200, y + h / 2, 14, '#0f2c18', 'center');
  text(ctx, 'SNAP!', x + w * 0.94, y + h / 2, 13, '#fff0f0', 'center');

  const needleX = x + (w * Math.min(100, Math.max(0, g.tension))) / 100;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(needleX, y - 9);
  ctx.lineTo(needleX - 8, y - 22);
  ctx.lineTo(needleX + 8, y - 22);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(needleX - 2, y - 4, 4, h + 8);

  if (g.breakMeter > 0.02 || g.slackMeter > 0.02) {
    const danger = Math.max(g.breakMeter, g.slackMeter);
    text(ctx, g.breakMeter >= g.slackMeter ? 'THE LINE IS SCREAMING…' : 'TOO SLACK — IT WILL SPIT THE HOOK…',
      x + w / 2, y + h + 18, 16, `rgba(255,${Math.round(180 - danger * 120)},90,1)`, 'center');
  } else {
    text(ctx, `Fish ${Math.max(0, Math.round(100 - g.progress))} m out`, x + w / 2, y + h + 18, 16, DIM, 'center', 'normal');
  }
  // Landing progress.
  roundedRect(ctx, x, y + h + 30, w, 9, 4);
  ctx.fillStyle = 'rgba(246,236,216,0.2)';
  ctx.fill();
  roundedRect(ctx, x, y + h + 30, Math.max(9, (w * g.progress) / 100), 9, 4);
  ctx.fillStyle = GOLD;
  ctx.fill();
}

export function drawTitle(ctx, g) {
  ctx.fillStyle = 'rgba(10,18,32,0.42)';
  ctx.fillRect(0, 0, VIEW.panelX, VIEW.h);
  const cx = VIEW.panelX / 2;
  text(ctx, 'LANTERN PIER', cx, 128, 76, '#fff3d6', 'center');
  text(ctx, 'one day, one rod, whatever the water gives you', cx, 178, 23, '#ffe2ae', 'center', 'normal');

  const cardX = cx - 330, cardY = 216, cardW = 660, cardH = 252;
  panel(ctx, cardX, cardY, cardW, cardH, 'rgba(16,26,40,0.88)');
  const lines = [
    ['Aim with the mouse, hold to charge, release to cast.', ''],
    ['When the bobber plunges and “!” flashes, strike fast —', 'a perfect hook pays a bonus.'],
    ['Then reel: hold to wind in, ease off when it runs,', 'and keep the tension needle in the green.'],
    ['Sell the day to the ledger, spend coins in the shop (S),', 'and be home by 19:00 with a story.'],
  ];
  lines.forEach(([a, b], i) => {
    text(ctx, a, cx, cardY + 42 + i * 56, 21, INK, 'center', 'normal');
    if (b) text(ctx, b, cx, cardY + 66 + i * 56, 21, INK, 'center', 'normal');
  });

  // A parade of what might be down there.
  const parade = ['minnow', 'perch', 'trout', 'koi', 'lantern'];
  parade.forEach((id, i) => {
    const species = SPECIES.find((s) => s.id === id);
    drawFish(ctx, species, cx - 300 + i * 150, 528 + Math.sin(g.t * 2 + i * 1.4) * 6, 104, 1, g.t * 7 + i * 2);
  });

  const pulse = 0.75 + Math.sin(g.t * 3.4) * 0.25;
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, 'Click or press SPACE to start the day', cx, 618, 27, GOLD, 'center');
  ctx.restore();
  if (g.bestDay > 0) {
    text(ctx, `Best day so far: ${g.bestDay} coins`, cx, 656, 18, DIM, 'center', 'normal');
  }
}

export function drawShop(ctx, g) {
  ctx.fillStyle = 'rgba(8,14,26,0.62)';
  ctx.fillRect(0, 0, VIEW.panelX, VIEW.h);
  const cx = VIEW.panelX / 2;
  panel(ctx, 78, 74, VIEW.panelX - 156, 540, 'rgba(18,28,44,0.96)');
  text(ctx, 'THE PIER SHOP', cx, 122, 40, GOLD, 'center');
  text(ctx, 'Old Marta sells gear and unsolicited advice.', cx, 158, 19, DIM, 'center', 'normal');
  drawCoin(ctx, cx - 70, 192, 12);
  text(ctx, `${g.coins} coins to spend`, cx - 48, 193, 21, INK);

  UPGRADES.forEach((up, i) => {
    const y = 232 + i * 88;
    const level = g.upgrades[up.id];
    const maxed = level >= 3;
    const price = maxed ? null : up.prices[level];
    const afford = !maxed && g.coins >= price;
    roundedRect(ctx, 118, y, VIEW.panelX - 236, 76, 12);
    ctx.fillStyle = afford ? 'rgba(255,200,87,0.13)' : 'rgba(246,236,216,0.06)';
    ctx.fill();
    ctx.strokeStyle = afford ? 'rgba(255,200,87,0.55)' : 'rgba(246,236,216,0.18)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    text(ctx, `${i + 1}`, 148, y + 38, 26, GOLD, 'center');
    text(ctx, up.name, 182, y + 24, 23, INK);
    text(ctx, `${up.levels[level]}${maxed ? '' : `  →  ${up.levels[level + 1]}`}`, 182, y + 52, 16, DIM, 'left', 'normal');
    text(ctx, up.blurb, 470, y + 38, 16, DIM, 'left', 'normal');
    for (let pip = 0; pip < 3; pip++) {
      ctx.fillStyle = pip < level ? GOLD : 'rgba(246,236,216,0.25)';
      ctx.beginPath(); ctx.arc(760 + pip * 18, y + 24, 6, 0, Math.PI * 2); ctx.fill();
    }
    if (maxed) {
      text(ctx, 'FINEST', 838, y + 52, 18, '#7fd4c1', 'center');
    } else {
      drawCoin(ctx, 812, y + 52, 10);
      text(ctx, `${price}`, 828, y + 53, 21, afford ? GOLD : '#e07a6a');
    }
  });
  text(ctx, 'Press 1–4 or click a row to buy · S or ESC to close', cx, 592, 18, DIM, 'center', 'normal');
  if (g.shopNote) text(ctx, g.shopNote, cx, 560, 19, '#ffcf87', 'center');
}

export function drawHelp(ctx, g) {
  ctx.fillStyle = 'rgba(8,14,26,0.62)';
  ctx.fillRect(0, 0, VIEW.panelX, VIEW.h);
  const cx = VIEW.panelX / 2;
  panel(ctx, 128, 96, VIEW.panelX - 256, 470, 'rgba(18,28,44,0.96)');
  text(ctx, 'HOW TO FISH THE PIER', cx, 142, 32, GOLD, 'center');
  const rows = [
    ['Mouse / ← →', 'choose where the cast lands'],
    ['Hold SPACE or mouse', 'charge the cast, release to throw'],
    ['SPACE / click on “!”', 'strike — fast strikes pay a bonus'],
    ['Hold to reel', 'wind in; ease off when the fish runs'],
    ['Tension needle', 'green is safe, red snaps, blue goes slack'],
    ['S', 'the pier shop — rod, bait, line, lantern'],
    ['P / ESC', 'pause        M — sound on or off'],
    ['Deeper casts', 'reach rarer fish; dawn and dusk pay best'],
  ];
  rows.forEach(([key, what], i) => {
    const y = 196 + i * 42;
    text(ctx, key, 190, y, 19, '#ffe2ae');
    text(ctx, what, 452, y, 19, INK, 'left', 'normal');
  });
  text(ctx, 'H or ESC to close', cx, 540, 17, DIM, 'center', 'normal');
}

export function drawCatchCard(ctx, g) {
  const c = g.lastCatch;
  if (!c) return;
  const rarity = RARITIES[c.species.rarity];
  const cx = 470, cy = 300, w = 560, h = 356;
  ctx.fillStyle = 'rgba(8,14,26,0.38)';
  ctx.fillRect(0, 0, VIEW.panelX, VIEW.h);
  panel(ctx, cx - w / 2, cy - h / 2, w, h, 'rgba(18,28,44,0.95)');
  ctx.save();
  roundedRect(ctx, cx - w / 2, cy - h / 2, w, h, 14);
  ctx.clip();
  const glow = ctx.createRadialGradient(cx, cy - 40, 10, cx, cy - 40, 300);
  glow.addColorStop(0, rarity.glow);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
  ctx.restore();

  text(ctx, c.perfect ? 'PERFECT HOOK!' : 'CAUGHT!', cx, cy - 146, 34, c.perfect ? GOLD : INK, 'center');
  drawFish(ctx, c.species, cx, cy - 62, 248, 1, g.t * 8);
  text(ctx, c.species.name, cx, cy + 30, 38, rarity.colour, 'center');
  text(ctx, `${rarity.label} · ${c.kg.toFixed(2)} kg`, cx, cy + 66, 21, DIM, 'center', 'normal');
  text(ctx, `“${c.species.blurb}”`, cx, cy + 96, 18, '#ffe2ae', 'center', 'normal');
  drawCoin(ctx, cx - 58, cy + 134, 12);
  text(ctx, `+${c.paid} coins`, cx - 34, cy + 135, 26, GOLD);
  if (c.bonusNote) text(ctx, c.bonusNote, cx + 128, cy + 135, 16, '#7fd4c1');
  text(ctx, 'SPACE / click to cast again · S for the shop', cx, cy + h / 2 + 34, 19, INK, 'center');
}

export function gradeFor(earned, count) {
  if (earned >= 900) return ['S', 'The pier will talk about today for years.'];
  if (earned >= 600) return ['A', 'A haul Marta pretends not to envy.'];
  if (earned >= 400) return ['B', 'A good day, honestly earned.'];
  if (earned >= 220) return ['C', 'Supper, and a little over.'];
  if (count > 0) return ['D', 'The fish mostly won. The sunset did not.'];
  return ['—', 'Not a nibble. The water keeps its counsel.'];
}

export function drawSummary(ctx, g) {
  ctx.fillStyle = 'rgba(8,12,28,0.55)';
  ctx.fillRect(0, 0, VIEW.panelX, VIEW.h);
  const cx = VIEW.panelX / 2;
  panel(ctx, 108, 62, VIEW.panelX - 216, 560, 'rgba(18,28,44,0.96)');
  text(ctx, 'THE DAY IS DONE', cx, 112, 42, '#fff3d6', 'center');
  text(ctx, 'Lantern lit, ledger closed, home by dark.', cx, 150, 19, DIM, 'center', 'normal');

  const [grade, verdict] = gradeFor(g.earned, g.catches.length);
  ctx.save();
  ctx.translate(cx + 262, 212);
  ctx.rotate(-0.12);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(0, 0, 46, 0, Math.PI * 2); ctx.stroke();
  text(ctx, grade, 0, 2, 50, GOLD, 'center');
  ctx.restore();
  text(ctx, verdict, cx - 52, 212, 22, '#ffe2ae', 'center', 'normal');

  const speciesSeen = new Set(g.catches.map((c) => c.species.id)).size;
  const stats = [
    ['Fish caught', `${g.catches.length}`],
    ['Species found', `${speciesSeen} of ${SPECIES.length}`],
    ['Coins earned', `${g.earned}`],
    ['Coins in pocket', `${g.coins}`],
    ['Best catch', g.best ? `${g.best.species.name}, ${g.best.kg.toFixed(2)} kg (+${g.best.paid})` : '—'],
    ['Longest streak', `${g.bestStreak}`],
  ];
  stats.forEach(([label, value], i) => {
    const y = 272 + i * 36;
    text(ctx, label, 200, y, 20, DIM, 'left', 'normal');
    text(ctx, value, 796, y, 21, INK, 'right');
  });

  const top = [...g.catches].sort((a, b) => b.paid - a.paid).slice(0, 3);
  if (top.length) {
    text(ctx, 'PRIZE CATCHES', cx, 496, 16, GOLD, 'center');
    top.forEach((c, i) => {
      const y = 524 + i * 28;
      const rarity = RARITIES[c.species.rarity];
      ctx.fillStyle = rarity.colour;
      ctx.beginPath(); ctx.arc(300, y, 5.5, 0, Math.PI * 2); ctx.fill();
      text(ctx, `${c.species.name} · ${c.kg.toFixed(2)} kg`, 318, y, 18, INK);
      text(ctx, `+${c.paid}`, 680, y, 18, GOLD, 'right');
    });
  }
  if (g.newBestDay) {
    ctx.fillStyle = GOLD;
    drawStar(ctx, cx - 196, 602, 12);
    text(ctx, 'A new best day for this pier!', cx + 6, 602, 20, GOLD, 'center');
  }
  text(ctx, 'SPACE / click to fish another day', cx, VIEW.h - 34, 20, INK, 'center');
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(8,14,26,0.55)';
  ctx.fillRect(0, 0, VIEW.panelX, VIEW.h);
  text(ctx, 'PAUSED', VIEW.panelX / 2, 320, 54, '#fff3d6', 'center');
  text(ctx, 'P or ESC to keep fishing', VIEW.panelX / 2, 372, 21, DIM, 'center', 'normal');
}
