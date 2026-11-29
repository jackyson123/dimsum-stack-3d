/**
 * Small deterministic pseudo random helpers. The daily challenge and the dim
 * sum order both depend on these, so they must never use Math.random.
 */

/** mulberry32 — tiny, fast, good enough for a stacking game. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** FNV-1a over a string, for turning a date key into a seed. */
export function hashString(value: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** Hong Kong calendar day key (`YYYY-MM-DD`) for a moment in time. */
export function hkDateKey(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Hong_Kong",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
  // en-CA already yields YYYY-MM-DD, but normalise separators defensively.
  const match = parts.match(/(\d{4})\D(\d{2})\D(\d{2})/);
  return match ? `${match[1]}-${match[2]}-${match[3]}` : "2026-01-01";
}

/** Seed for the daily challenge of a given Hong Kong day. */
export function dailySeed(dateKey: string): number {
  return hashString(`dimsum-stack-3d:${dateKey}`);
}

/** Fisher-Yates shuffle driven by a supplied generator, returns a new array. */
export function shuffle<T>(items: readonly T[], rand: () => number): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Triangle wave in [-1, 1] with period 2 for `u` in turns. */
export function triangleWave(u: number): number {
  const t = ((u % 2) + 2) % 2;
  return t <= 1 ? -1 + 2 * t : 3 - 2 * t;
}
