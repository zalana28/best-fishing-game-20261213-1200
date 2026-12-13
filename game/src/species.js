// Everything that can come up on the line at Lantern Pier, plus the gear
// the pier shop sells. All names, colours and prices are invented for this
// game. `fight` scales how hard a catch pulls during the reel-in; `depth`
// is where the species likes to cruise, 0 at the surface and 1 at the sand.

export const RARITIES = {
  junk:      { label: 'Junk',      colour: '#9aa3ad', glow: 'rgba(154,163,173,0.35)' },
  common:    { label: 'Common',    colour: '#b7d7a8', glow: 'rgba(183,215,168,0.35)' },
  uncommon:  { label: 'Uncommon',  colour: '#7fd4c1', glow: 'rgba(127,212,193,0.40)' },
  rare:      { label: 'Rare',      colour: '#6db3f2', glow: 'rgba(109,179,242,0.45)' },
  epic:      { label: 'Epic',      colour: '#c792ea', glow: 'rgba(199,146,234,0.50)' },
  legendary: { label: 'Legendary', colour: '#ffc857', glow: 'rgba(255,200,87,0.55)' },
};

export const SPECIES = [
  { id: 'minnow',   name: 'Glass Minnow',  rarity: 'common',    weight: 30, base: 6,   kg: [0.1, 0.4],  fight: 0.35, depth: 0.25,
    body: '#cfe8ef', belly: '#f4fbfc', fin: '#8fc3d4', pattern: 'plain',   blurb: 'Nearly see-through. Nearly a fish.' },
  { id: 'perch',    name: 'Ember Perch',   rarity: 'common',    weight: 26, base: 11,  kg: [0.3, 1.1],  fight: 0.55, depth: 0.45,
    body: '#e8834f', belly: '#f7d9b0', fin: '#b8552a', pattern: 'stripes', blurb: 'Warm as a coal from the pier stove.' },
  { id: 'sunfin',   name: 'Sunfin',        rarity: 'common',    weight: 20, base: 14,  kg: [0.4, 1.4],  fight: 0.65, depth: 0.35,
    body: '#f2c14e', belly: '#fbe8b8', fin: '#d98e2b', pattern: 'plain',   blurb: 'It carries a little noon around with it.' },
  { id: 'trout',    name: 'Copper Trout',  rarity: 'uncommon',  weight: 15, base: 24,  kg: [0.7, 2.6],  fight: 0.9,  depth: 0.55,
    body: '#b87347', belly: '#eed9c4', fin: '#7d4a26', pattern: 'spots',   blurb: 'Polished by fast water and good luck.' },
  { id: 'carp',     name: 'Moon Carp',     rarity: 'uncommon',  weight: 12, base: 30,  kg: [1.2, 4.5],  fight: 1.0,  depth: 0.7,
    body: '#aebfd6', belly: '#eef2f8', fin: '#7286a3', pattern: 'scales',  blurb: 'Slow, silver, and unbothered by hooks.' },
  { id: 'eel',      name: 'Velvet Eel',    rarity: 'rare',      weight: 8,  base: 48,  kg: [0.8, 3.2],  fight: 1.25, depth: 0.85,
    body: '#4a4e7a', belly: '#8b90c4', fin: '#2e3157', pattern: 'eel',     blurb: 'A ribbon that decided to be an animal.' },
  { id: 'catfish',  name: 'Gloom Catfish', rarity: 'rare',      weight: 6,  base: 62,  kg: [2.5, 8.0],  fight: 1.45, depth: 0.92,
    body: '#4f6157', belly: '#a9bfae', fin: '#31413a', pattern: 'whiskers', blurb: 'It has seen the bottom of everything.' },
  { id: 'koi',      name: 'Starback Koi',  rarity: 'epic',      weight: 3.2, base: 120, kg: [1.5, 5.5], fight: 1.5,  depth: 0.5,
    body: '#f3ede2', belly: '#fffaf0', fin: '#e2603f', pattern: 'stars',   blurb: 'Constellations, arranged as a fish.' },
  { id: 'lantern',  name: 'Lanternfish Royal', rarity: 'legendary', weight: 1.1, base: 260, kg: [2.0, 6.5], fight: 1.9, depth: 0.65,
    body: '#2b3a67', belly: '#7f9fd4', fin: '#ffc857', pattern: 'lantern', blurb: 'The pier lights answer to this one.' },
  { id: 'boot',     name: 'Old Boot',      rarity: 'junk',      weight: 5,  base: 2,   kg: [0.6, 0.9],  fight: 0.2,  depth: 0.95,
    body: '#6e5136', belly: '#8a6a47', fin: '#4c3823', pattern: 'boot',    blurb: 'Left foot. Somebody misses it.' },
  { id: 'tin',      name: 'Bent Tin',      rarity: 'junk',      weight: 4,  base: 3,   kg: [0.1, 0.3],  fight: 0.15, depth: 0.9,
    body: '#b9c0c7', belly: '#e3e8ec', fin: '#7e878f', pattern: 'tin',     blurb: 'Once held peaches. Now holds secrets.' },
];

// Bait level and the hour bend the odds: better bait and the golden hours
// (dawn and dusk) pull the table toward the rare end.
export function rollSpecies(rng, baitLevel, dayFraction) {
  const golden = dayFraction < 0.14 || dayFraction > 0.82;
  const adjusted = SPECIES.map((s) => {
    let w = s.weight;
    if (s.rarity === 'junk') w *= Math.max(0.25, 1 - baitLevel * 0.3);
    if (s.rarity === 'rare' || s.rarity === 'epic' || s.rarity === 'legendary') {
      w *= 1 + baitLevel * 0.55 + (golden ? 0.7 : 0);
    }
    if (s.rarity === 'uncommon') w *= 1 + baitLevel * 0.2;
    return { ...s, weight: w };
  });
  return rng.weighted(adjusted);
}

export function rollCatch(rng, baitLevel, dayFraction) {
  const species = rollSpecies(rng, baitLevel, dayFraction);
  const kg = rng.range(species.kg[0], species.kg[1]);
  const sizeFactor = 0.65 + (kg - species.kg[0]) / Math.max(0.01, species.kg[1] - species.kg[0]) * 0.9;
  const value = Math.max(1, Math.round(species.base * sizeFactor));
  return { species, kg, value };
}

export const UPGRADES = [
  { id: 'rod',     name: 'Willow Rod',    icon: 'rod',     prices: [60, 140, 280],
    blurb: 'Wider safe-tension zone, quicker hook window.',
    levels: ['Bamboo pole', 'Willow rod', 'Cedar rod', 'Master rod'] },
  { id: 'bait',    name: 'Better Bait',   icon: 'bait',    prices: [50, 120, 240],
    blurb: 'Faster bites, rarer fish, less junk.',
    levels: ['Bread crumbs', 'Garden worms', 'Glow grubs', 'Moon-moth bait'] },
  { id: 'line',    name: 'Stronger Line', icon: 'line',    prices: [45, 110, 220],
    blurb: 'The line forgives more time in the red.',
    levels: ['Twine', 'Braided line', 'Silk line', 'Harbour cable'] },
  { id: 'lantern', name: 'Pier Lantern',  icon: 'lantern', prices: [70, 160, 320],
    blurb: 'Dusk fish pay a bonus; the pier glows longer.',
    levels: ['No lantern', 'Tin lantern', 'Glass lantern', 'Grand lantern'] },
];

export const WEATHERS = [
  { id: 'clear',  label: 'Clear',  biteFactor: 1.0,  note: 'flat water, honest fish' },
  { id: 'breeze', label: 'Breeze', biteFactor: 0.85, note: 'a ripple runs the pier' },
  { id: 'rain',   label: 'Rain',   biteFactor: 0.7,  note: 'rain rings, hungry fish' },
  { id: 'mist',   label: 'Mist',   biteFactor: 0.9,  note: 'the far shore is a rumour' },
];
