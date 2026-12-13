// All of Lantern Pier is drawn with canvas paths at run time: sky, water,
// pier, angler, fish and panels. No image files ship with the game.

export const VIEW = { w: 1280, h: 720, surface: 428, panelX: 996, pierEnd: 300 };

const lerp = (a, b, t) => a + (b - a) * t;

function mixColour(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const a = p(c1), b = p(c2);
  const out = a.map((v, i) => Math.round(lerp(v, b[i], t)));
  return `rgb(${out[0]},${out[1]},${out[2]})`;
}

// Sky and water palettes keyed to the fraction of the fishing day elapsed:
// dawn gold, noon blue, long afternoon, dusk violet.
const SKY_STOPS = [
  { at: 0.00, top: '#7d9cc4', mid: '#f2c48d', low: '#ffd9a3', sun: '#fff0c0', waterTop: '#4e8fa8', waterDeep: '#173f57' },
  { at: 0.22, top: '#5ea9dd', mid: '#a8d8f0', low: '#e8f6fb', sun: '#fffbe8', waterTop: '#3f9db8', waterDeep: '#14425e' },
  { at: 0.55, top: '#4f9fd8', mid: '#9fd0ee', low: '#e2f2f8', sun: '#fffbe8', waterTop: '#3b98b4', waterDeep: '#123c58' },
  { at: 0.80, top: '#6d7fb8', mid: '#e8a06a', low: '#ffc98a', sun: '#ffd27a', waterTop: '#3d7d99', waterDeep: '#14324e' },
  { at: 1.00, top: '#2c2f5e', mid: '#7a4a7e', low: '#e87a5a', sun: '#ff9a5a', waterTop: '#2c5a78', waterDeep: '#0d2438' },
];

export function paletteAt(dayFraction) {
  const f = Math.min(1, Math.max(0, dayFraction));
  for (let i = 0; i < SKY_STOPS.length - 1; i++) {
    const a = SKY_STOPS[i], b = SKY_STOPS[i + 1];
    if (f >= a.at && f <= b.at) {
      const t = (f - a.at) / Math.max(0.0001, b.at - a.at);
      const out = {};
      for (const key of ['top', 'mid', 'low', 'sun', 'waterTop', 'waterDeep']) {
        out[key] = mixColour(a[key], b[key], t);
      }
      return out;
    }
  }
  return { ...SKY_STOPS[SKY_STOPS.length - 1] };
}

export function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, fill = 'rgba(16,26,40,0.82)') {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  roundedRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
  roundedRect(ctx, x, y, w, h, 14);
  ctx.strokeStyle = 'rgba(255,214,150,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export function drawSky(ctx, pal, dayFraction, t, weather) {
  const { w, surface } = VIEW;
  const grad = ctx.createLinearGradient(0, 0, 0, surface);
  grad.addColorStop(0, pal.top);
  grad.addColorStop(0.55, pal.mid);
  grad.addColorStop(1, pal.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, surface + 2);

  // The sun rides an arc from the left rooftops to the right headland.
  const sunX = lerp(150, 900, dayFraction);
  const sunY = surface - 40 - Math.sin(dayFraction * Math.PI) * 300;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  glow.addColorStop(0, 'rgba(255,240,190,0.85)');
  glow.addColorStop(0.25, 'rgba(255,220,150,0.35)');
  glow.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.beginPath();
  ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
  ctx.fillStyle = pal.sun;
  ctx.fill();

  // Slow clouds, three loose puffs each.
  ctx.fillStyle = weather === 'rain' ? 'rgba(90,100,120,0.55)' : 'rgba(255,255,255,0.75)';
  const clouds = [[210, 84, 1], [520, 58, 0.8], [800, 110, 1.15], [80, 150, 0.7]];
  for (const [cx, cy, s] of clouds) {
    const drift = ((cx + t * 4) % 1120) - 60;
    for (const [ox, oy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [8, -14, 26]]) {
      ctx.beginPath();
      ctx.ellipse(drift + ox * s, cy + oy * s, r * s * 1.5, r * s * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Far headlands, two ridges deep, and a striped lighthouse on the right.
  ctx.fillStyle = 'rgba(70,100,130,0.45)';
  ctx.beginPath();
  ctx.moveTo(0, surface);
  ctx.lineTo(0, 330); ctx.lineTo(180, 268); ctx.lineTo(360, 322); ctx.lineTo(560, 282);
  ctx.lineTo(760, 336); ctx.lineTo(996, 300); ctx.lineTo(996, surface);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(48,78,104,0.65)';
  ctx.beginPath();
  ctx.moveTo(560, surface);
  ctx.lineTo(700, 340); ctx.lineTo(850, 312); ctx.lineTo(996, 352); ctx.lineTo(996, surface);
  ctx.closePath(); ctx.fill();

  const lx = 905, ly = 318;
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath();
  ctx.moveTo(lx - 13, ly + 96); ctx.lineTo(lx - 8, ly); ctx.lineTo(lx + 8, ly); ctx.lineTo(lx + 13, ly + 96);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c75146';
  for (const yy of [ly + 18, ly + 48, ly + 78]) ctx.fillRect(lx - 11, yy, 22, 13);
  ctx.fillStyle = '#33404f';
  ctx.fillRect(lx - 10, ly - 16, 20, 16);
  ctx.beginPath();
  ctx.moveTo(lx - 14, ly - 16); ctx.lineTo(lx, ly - 30); ctx.lineTo(lx + 14, ly - 16);
  ctx.closePath(); ctx.fill();
  if (dayFraction > 0.72) {
    const beam = ctx.createRadialGradient(lx, ly - 8, 2, lx, ly - 8, 90);
    beam.addColorStop(0, 'rgba(255,230,160,0.95)');
    beam.addColorStop(1, 'rgba(255,230,160,0)');
    ctx.fillStyle = beam;
    ctx.fillRect(lx - 95, ly - 100, 190, 190);
  }

  // Gulls: two arcs and a body, wheeling over the water.
  ctx.strokeStyle = 'rgba(40,55,75,0.8)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const gx = 380 + i * 190 + Math.sin(t * 0.35 + i * 2.1) * 46;
    const gy = 120 + i * 34 + Math.cos(t * 0.5 + i) * 12;
    const flap = Math.sin(t * 6 + i * 1.7) * 6;
    ctx.beginPath();
    ctx.moveTo(gx - 16, gy - flap);
    ctx.quadraticCurveTo(gx - 6, gy + 5, gx, gy);
    ctx.quadraticCurveTo(gx + 6, gy + 5, gx + 16, gy - flap);
    ctx.stroke();
  }
}

export function drawWater(ctx, pal, t, weather) {
  const { w, h, surface, panelX } = VIEW;
  const grad = ctx.createLinearGradient(0, surface, 0, h);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, surface, w, h - surface);

  // Sun glitter path and drifting light bands under the surface.
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 5; i++) {
    const y = surface + 26 + i * 44;
    const x = ((t * (14 + i * 5) + i * 260) % 1250) - 120;
    ctx.beginPath();
    ctx.ellipse(x, y, 150 - i * 14, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Sandy bottom with stones and weed tufts.
  ctx.fillStyle = 'rgba(214,192,148,0.9)';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h - 26);
  for (let x = 0; x <= panelX; x += 90) {
    ctx.quadraticCurveTo(x + 45, h - 40 - ((x * 7) % 13), x + 90, h - 26);
  }
  ctx.lineTo(panelX, h);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(120,110,95,0.8)';
  for (const [sx, sr] of [[360, 16], [560, 11], [740, 19], [900, 12], [460, 9]]) {
    ctx.beginPath();
    ctx.ellipse(sx, h - 30, sr, sr * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(46,120,90,0.85)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const wx of [330, 520, 700, 860, 950]) {
    for (let blade = -2; blade <= 2; blade++) {
      const sway = Math.sin(t * 1.4 + wx + blade) * 7;
      ctx.beginPath();
      ctx.moveTo(wx + blade * 7, h - 28);
      ctx.quadraticCurveTo(wx + blade * 9 + sway * 0.4, h - 66, wx + blade * 11 + sway, h - 96 - Math.abs(blade) * -8);
      ctx.stroke();
    }
  }

  // Surface line: a bright broken ripple across the fishing water.
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let x = 250; x <= panelX; x += 14) {
    const y = surface + Math.sin(x * 0.045 + t * 2.4) * 2.2;
    if (x === 250) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();

  if (weather === 'rain') {
    ctx.strokeStyle = 'rgba(220,235,250,0.5)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 70; i++) {
      const rx = ((i * 173 + t * 520) % 1000);
      const ry = ((i * 97 + t * 640) % 430);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 5, ry + 16);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    for (let i = 0; i < 12; i++) {
      const rx = 300 + ((i * 211 + Math.floor(t * 2) * 67) % 660);
      const phase = (t * 1.6 + i * 0.37) % 1;
      ctx.beginPath();
      ctx.ellipse(rx, surface + 4 + (i % 3) * 5, 4 + phase * 16, 2 + phase * 4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  if (weather === 'mist') {
    const mist = ctx.createLinearGradient(0, 240, 0, surface + 30);
    mist.addColorStop(0, 'rgba(235,242,248,0)');
    mist.addColorStop(1, 'rgba(235,242,248,0.55)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, 240, panelX, surface - 210);
  }
}

export function drawPier(ctx, t, lanternLevel, dayFraction) {
  const { surface, pierEnd } = VIEW;
  // Posts going down into the water.
  ctx.fillStyle = '#5d4630';
  for (const px of [36, 128, 220, 282]) {
    ctx.fillRect(px, surface - 6, 17, 210);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(px + 11, surface - 6, 6, 210);
    ctx.fillStyle = '#5d4630';
  }
  // Deck planks.
  ctx.fillStyle = '#8a6844';
  ctx.fillRect(0, surface - 16, pierEnd + 14, 18);
  ctx.fillStyle = '#75552f';
  for (let x = 4; x < pierEnd + 10; x += 34) ctx.fillRect(x, surface - 16, 3, 18);
  ctx.fillStyle = 'rgba(255,230,190,0.35)';
  ctx.fillRect(0, surface - 16, pierEnd + 14, 3);

  // A crate, a bucket and a coiled rope: the angler's whole estate.
  ctx.fillStyle = '#a67c4e';
  ctx.fillRect(38, surface - 58, 52, 42);
  ctx.strokeStyle = '#75552f';
  ctx.lineWidth = 3;
  ctx.strokeRect(38, surface - 58, 52, 42);
  ctx.beginPath();
  ctx.moveTo(38, surface - 58); ctx.lineTo(90, surface - 16);
  ctx.moveTo(90, surface - 58); ctx.lineTo(38, surface - 16);
  ctx.stroke();
  ctx.fillStyle = '#7d8b96';
  ctx.beginPath();
  ctx.moveTo(104, surface - 44); ctx.lineTo(138, surface - 44);
  ctx.lineTo(133, surface - 16); ctx.lineTo(109, surface - 16);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#bfe0ea';
  ctx.fillRect(106, surface - 44, 30, 5);
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(262, surface - 20, 24, 8, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(262, surface - 24, 16, 6, 0, 0, Math.PI * 2);
  ctx.stroke();

  // The pier lantern on its post; it earns its keep after dusk.
  const lx = 292, ly = surface - 128;
  ctx.fillStyle = '#4c3823';
  ctx.fillRect(lx - 4, ly + 18, 8, 112);
  const lit = dayFraction > 0.7 || (lanternLevel > 0 && dayFraction > 0.58);
  if (lit) {
    const flicker = 0.85 + Math.sin(t * 9) * 0.08 + Math.sin(t * 23) * 0.05;
    const glow = ctx.createRadialGradient(lx, ly, 3, lx, ly, 86 * flicker + lanternLevel * 22);
    glow.addColorStop(0, 'rgba(255,214,140,0.9)');
    glow.addColorStop(0.4, 'rgba(255,190,110,0.32)');
    glow.addColorStop(1, 'rgba(255,190,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 130, ly - 130, 260, 260);
  }
  ctx.fillStyle = '#33404f';
  ctx.fillRect(lx - 13, ly - 16, 26, 34);
  ctx.fillStyle = lit ? '#ffd98a' : '#9fb4c4';
  ctx.fillRect(lx - 9, ly - 12, 18, 26);
  ctx.fillStyle = '#33404f';
  ctx.beginPath();
  ctx.moveTo(lx - 17, ly - 16); ctx.lineTo(lx, ly - 30); ctx.lineTo(lx + 17, ly - 16);
  ctx.closePath(); ctx.fill();
}

// The angler stands at (x, deckY). `bend` 0..1 pulls the rod tip down and
// toward the water; `castSwing` -1..1 sweeps the rod during a cast.
// Returns the rod tip so the caller can draw the line from it.
export function drawAngler(ctx, x, deckY, t, bend, castSwing, reeling) {
  const hipY = deckY - 62;
  const shoulderY = deckY - 112;
  const bob = Math.sin(t * 1.8) * 1.6;

  // Legs and boots.
  ctx.strokeStyle = '#3c4a63';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 4, hipY); ctx.lineTo(x - 14, deckY - 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 6, hipY); ctx.lineTo(x + 18, deckY - 6); ctx.stroke();
  ctx.fillStyle = '#2e2a26';
  ctx.fillRect(x - 24, deckY - 10, 22, 9);
  ctx.fillRect(x + 10, deckY - 10, 22, 9);

  // Coat: a warm mustard oilskin, belted.
  ctx.fillStyle = '#d9a13b';
  ctx.beginPath();
  ctx.moveTo(x - 19, hipY + 16);
  ctx.quadraticCurveTo(x - 22, shoulderY + 6 + bob, x - 8, shoulderY + bob);
  ctx.lineTo(x + 16, shoulderY + 2 + bob);
  ctx.quadraticCurveTo(x + 24, hipY - 6, x + 19, hipY + 16);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a5a1d';
  ctx.fillRect(x - 19, hipY + 2, 38, 7);

  // Head, beard and a sou'wester hat.
  const headX = x + 4, headY = shoulderY - 20 + bob;
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(headX, headY, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6b4a2f';
  ctx.beginPath();
  ctx.arc(headX + 3, headY + 9, 11, 0.15 * Math.PI, 0.95 * Math.PI);
  ctx.fill();
  ctx.fillStyle = '#20303f';
  ctx.beginPath(); ctx.arc(headX + 8, headY - 2, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b8552a';
  ctx.beginPath();
  ctx.ellipse(headX, headY - 11, 24, 6, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(headX, headY - 12, 14, Math.PI, 0);
  ctx.fill();

  // Rod: butt at the hands, tip swept by cast and pulled by bend.
  const handX = x + 26, handY = shoulderY + 26 + bob;
  const restAngle = -0.62 + castSwing * 0.85;
  const rodLen = 215;
  const tipX = handX + Math.cos(restAngle) * rodLen - bend * 58;
  const tipY = handY + Math.sin(restAngle) * rodLen + bend * 74;
  const midX = handX + Math.cos(restAngle) * rodLen * 0.55 - bend * 14;
  const midY = handY + Math.sin(restAngle) * rodLen * 0.55 + bend * 16;

  // Arms reaching to the rod grip; the reel hand circles while reeling.
  ctx.strokeStyle = '#c78f2e';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(x + 10, shoulderY + 14 + bob);
  ctx.quadraticCurveTo(x + 26, shoulderY + 34, handX, handY);
  ctx.stroke();
  const crank = reeling ? t * 14 : 0.8;
  const reelHandX = handX - 12 + Math.cos(crank) * (reeling ? 9 : 2);
  const reelHandY = handY + 14 + Math.sin(crank) * (reeling ? 9 : 2);
  ctx.beginPath();
  ctx.moveTo(x + 6, shoulderY + 20 + bob);
  ctx.quadraticCurveTo(x + 12, shoulderY + 48, reelHandX, reelHandY);
  ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(handX, handY, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(reelHandX, reelHandY, 6, 0, Math.PI * 2); ctx.fill();

  ctx.strokeStyle = '#5d4630';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(handX - 20, handY + 13);
  ctx.lineTo(handX, handY);
  ctx.stroke();
  ctx.strokeStyle = '#7a4a26';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(handX, handY);
  ctx.quadraticCurveTo(midX, midY, tipX, tipY);
  ctx.stroke();
  // Reel spool.
  ctx.fillStyle = '#33404f';
  ctx.beginPath(); ctx.arc(handX - 8, handY + 12, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9d4dc';
  ctx.beginPath(); ctx.arc(handX - 8, handY + 12, 4.5, 0, Math.PI * 2); ctx.fill();

  return { tipX, tipY, handX, handY };
}

// One fish, drawn facing +x when dir is 1. `size` is body length in pixels;
// `wiggle` is the tail-beat phase. Junk species get their own shapes.
export function drawFish(ctx, species, x, y, size, dir, wiggle, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  const L = size, H = size * 0.42;
  const tailSwing = Math.sin(wiggle) * H * 0.34;

  if (species.pattern === 'boot') {
    ctx.fillStyle = species.body;
    ctx.beginPath();
    ctx.moveTo(-L * 0.18, -H * 0.9);
    ctx.lineTo(L * 0.16, -H * 0.9);
    ctx.lineTo(L * 0.18, H * 0.25);
    ctx.quadraticCurveTo(L * 0.62, H * 0.3, L * 0.6, H * 0.72);
    ctx.lineTo(-L * 0.2, H * 0.72);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = species.fin;
    ctx.fillRect(-L * 0.22, H * 0.6, L * 0.86, H * 0.22);
    ctx.restore();
    return;
  }
  if (species.pattern === 'tin') {
    ctx.fillStyle = species.body;
    roundedRect(ctx, -L * 0.32, -H * 0.55, L * 0.64, H * 1.1, 6);
    ctx.fill();
    ctx.fillStyle = '#c75146';
    ctx.fillRect(-L * 0.32, -H * 0.18, L * 0.64, H * 0.36);
    ctx.strokeStyle = species.fin;
    ctx.lineWidth = 2;
    ctx.strokeRect(-L * 0.32, -H * 0.55, L * 0.64, H * 1.1);
    ctx.restore();
    return;
  }

  const eelLike = species.pattern === 'eel';
  const bodyH = eelLike ? H * 0.5 : H;

  // Tail fin.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.34, 0);
  ctx.quadraticCurveTo(-L * 0.62, -bodyH * 0.75 + tailSwing, -L * 0.58, tailSwing * 0.6);
  ctx.quadraticCurveTo(-L * 0.62, bodyH * 0.75 + tailSwing, -L * 0.34, 0);
  ctx.closePath(); ctx.fill();

  // Body.
  const grad = ctx.createLinearGradient(0, -bodyH / 2, 0, bodyH / 2);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.72, species.body);
  grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(L * 0.5, 0);
  ctx.quadraticCurveTo(L * 0.22, -bodyH * 0.62, -L * 0.12, -bodyH * 0.44);
  ctx.quadraticCurveTo(-L * 0.4, -bodyH * 0.2, -L * 0.4, 0);
  ctx.quadraticCurveTo(-L * 0.4, bodyH * 0.2, -L * 0.12, bodyH * 0.44);
  ctx.quadraticCurveTo(L * 0.22, bodyH * 0.62, L * 0.5, 0);
  ctx.closePath(); ctx.fill();

  // Dorsal and side fins.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.05, -bodyH * 0.46);
  ctx.quadraticCurveTo(L * 0.12, -bodyH * 0.8, L * 0.26, -bodyH * 0.4);
  ctx.closePath(); ctx.fill();
  ctx.save();
  ctx.translate(L * 0.08, bodyH * 0.16);
  ctx.rotate(0.5 + Math.sin(wiggle * 1.3) * 0.25);
  ctx.beginPath();
  ctx.ellipse(0, bodyH * 0.22, L * 0.13, bodyH * 0.3, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Pattern work.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(L * 0.5, 0);
  ctx.quadraticCurveTo(L * 0.22, -bodyH * 0.62, -L * 0.12, -bodyH * 0.44);
  ctx.quadraticCurveTo(-L * 0.4, -bodyH * 0.2, -L * 0.4, 0);
  ctx.quadraticCurveTo(-L * 0.4, bodyH * 0.2, -L * 0.12, bodyH * 0.44);
  ctx.quadraticCurveTo(L * 0.22, bodyH * 0.62, L * 0.5, 0);
  ctx.closePath();
  ctx.clip();
  if (species.pattern === 'stripes') {
    ctx.fillStyle = 'rgba(90,40,18,0.45)';
    for (const sx of [-0.22, -0.05, 0.12, 0.28]) {
      ctx.beginPath();
      ctx.ellipse(L * sx, 0, L * 0.045, bodyH * 0.62, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'spots') {
    ctx.fillStyle = 'rgba(70,38,20,0.55)';
    const spots = [[-0.25, -0.12], [-0.08, 0.08], [0.08, -0.18], [0.2, 0.05], [-0.16, 0.18], [0.3, -0.08]];
    for (const [sx, sy] of spots) {
      ctx.beginPath(); ctx.arc(L * sx, bodyH * sy, L * 0.035, 0, Math.PI * 2); ctx.fill();
    }
  } else if (species.pattern === 'scales') {
    ctx.strokeStyle = 'rgba(90,110,145,0.5)';
    ctx.lineWidth = 1.6;
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 6; col++) {
        ctx.beginPath();
        ctx.arc(L * (-0.3 + col * 0.13) + (row % 2) * 6, bodyH * (-0.24 + row * 0.24), L * 0.07, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  } else if (species.pattern === 'stars') {
    ctx.fillStyle = '#e2603f';
    for (const [sx, sy, r] of [[-0.2, -0.1, 0.11], [0.12, 0.08, 0.09], [0.3, -0.14, 0.06]]) {
      ctx.beginPath();
      ctx.ellipse(L * sx, bodyH * sy, L * r, bodyH * r * 1.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffc857';
    for (const [sx, sy] of [[-0.28, 0.14], [0.0, -0.2], [0.22, 0.18], [-0.05, 0.02]]) {
      drawStar(ctx, L * sx, bodyH * sy, L * 0.045);
    }
  } else if (species.pattern === 'lantern') {
    ctx.fillStyle = 'rgba(255,200,87,0.9)';
    for (const [sx, sy] of [[-0.28, 0.05], [-0.1, 0.14], [0.08, 0.05], [0.24, 0.14]]) {
      ctx.beginPath(); ctx.arc(L * sx, bodyH * sy, L * 0.032, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#ffc857';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(L * 0.34, -bodyH * 0.34);
    ctx.quadraticCurveTo(L * 0.55, -bodyH * 0.85, L * 0.68, -bodyH * 0.55);
    ctx.stroke();
    const lampGlow = ctx.createRadialGradient(L * 0.68, -bodyH * 0.5, 1, L * 0.68, -bodyH * 0.5, L * 0.3);
    lampGlow.addColorStop(0, 'rgba(255,224,150,0.95)');
    lampGlow.addColorStop(1, 'rgba(255,200,87,0)');
    ctx.fillStyle = lampGlow;
    ctx.fillRect(L * 0.34, -bodyH * 1.1, L * 0.68, bodyH * 1.2);
    ctx.fillStyle = '#ffe6a3';
    ctx.beginPath(); ctx.arc(L * 0.68, -bodyH * 0.5, L * 0.055, 0, Math.PI * 2); ctx.fill();
  } else if (species.pattern === 'whiskers') {
    ctx.strokeStyle = 'rgba(230,240,230,0.85)';
    ctx.lineWidth = 2;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(L * 0.44, bodyH * 0.1 * s);
      ctx.quadraticCurveTo(L * 0.66, bodyH * 0.34 * s, L * 0.8, bodyH * 0.22 * s);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Gill curve, eye and mouth.
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(L * 0.3, 0, bodyH * 0.34, -0.9, 0.9);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(L * 0.36, -bodyH * 0.14, L * 0.055, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#16222e';
  ctx.beginPath(); ctx.arc(L * 0.38, -bodyH * 0.14, L * 0.03, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.arc(L * 0.47, bodyH * 0.08, L * 0.05, 0.4, 2.2);
  ctx.stroke();
  ctx.restore();
}

export function drawStar(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(ang) * rad;
    const py = y + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

export function drawBobber(ctx, x, y, t, dip = 0) {
  const bobY = y + Math.sin(t * 2.6 + x * 0.02) * 2.4 + dip;
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(x, y + 5, 20 + Math.sin(t * 2.2) * 4, 5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f4f1e8';
  ctx.beginPath(); ctx.arc(x, bobY, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d64541';
  ctx.beginPath(); ctx.arc(x, bobY, 9, Math.PI, 0); ctx.fill();
  ctx.fillRect(x - 1.6, bobY - 20, 3.2, 13);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(x, bobY - 21, 3.4, 0, Math.PI * 2); ctx.fill();
  return bobY;
}

export function drawCoin(ctx, x, y, r = 10) {
  const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.2, x, y, r);
  grad.addColorStop(0, '#ffe9a8');
  grad.addColorStop(1, '#d99a26');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#a8741a';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#8a5f12';
  ctx.font = `bold ${Math.round(r * 1.15)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('c', x, y + 1);
}
