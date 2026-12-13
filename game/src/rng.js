// A tiny seeded random source so demo scenes and screenshot setups render
// the same way every time, while ordinary play seeds itself from the clock.

export function makeRng(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  const next = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
  return {
    next,
    range(lo, hi) { return lo + next() * (hi - lo); },
    int(lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); },
    pick(list) { return list[Math.floor(next() * list.length)]; },
    chance(p) { return next() < p; },
    // Weighted choice over entries shaped { weight, ... }.
    weighted(list) {
      let total = 0;
      for (const item of list) total += item.weight;
      let roll = next() * total;
      for (const item of list) {
        roll -= item.weight;
        if (roll <= 0) return item;
      }
      return list[list.length - 1];
    },
  };
}

export function seedFromQuery(search) {
  const params = new URLSearchParams(search);
  const raw = params.get('seed');
  if (raw !== null && raw !== '') {
    const parsed = Number.parseInt(raw, 10);
    if (Number.isFinite(parsed)) return parsed >>> 0;
  }
  return (Date.now() % 2147483647) >>> 0;
}
