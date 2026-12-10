// Seeded randomness: one seed builds the whole pass, its quest and its clue.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  const next = () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
  return {
    next,
    int: (n) => Math.floor(next() * n),
    range: (a, b) => a + Math.floor(next() * (b - a + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
  };
}
export function seedFromUrl() {
  const q = new URLSearchParams(location.search);
  const raw = q.get('seed');
  if (raw !== null && raw !== '') return (parseInt(raw, 10) >>> 0) || 1;
  return (Math.floor(Math.random() * 900000) + 100000) >>> 0;
}
