/** Small seeded random generator (mulberry32). The host owns the seed, so a run can be replayed. */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Stable 0..1 value for a tile. Same answer on every machine, so scenery never needs sending. */
export function tileNoise(x: number, y: number, salt = 0): number {
  let h = Math.imul(x + 374761, 668265263) ^ Math.imul(y + 982451, 374761393) ^ Math.imul(salt + 1, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
