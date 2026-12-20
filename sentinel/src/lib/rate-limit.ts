/**
 * Fixed-window rate limiter held in memory.
 *
 * Each serverless instance has its own copy, so this only blunts bursts from
 * one address. The limit that holds across instances is the per-resume one in
 * /api/track, which counts rows in the database.
 */
export class RateLimiter {
  private readonly hits = new Map<string, { count: number; resetAt: number }>();
  private readonly max: number;
  private readonly windowMs: number;
  private readonly maxKeys: number;

  constructor(max: number, windowMs: number, maxKeys = 10_000) {
    this.max = max;
    this.windowMs = windowMs;
    this.maxKeys = maxKeys;
  }

  /** Record a hit. Returns true if this key is over its limit. */
  isLimited(key: string, now = Date.now()): boolean {
    const entry = this.hits.get(key);
    if (entry && now <= entry.resetAt) {
      entry.count += 1;
      return entry.count > this.max;
    }

    this.prune(now);
    this.hits.set(key, { count: 1, resetAt: now + this.windowMs });
    return false;
  }

  /** Forget finished windows, so addresses are not kept longer than needed. */
  private prune(now: number) {
    for (const [key, entry] of this.hits) {
      if (now > entry.resetAt) this.hits.delete(key);
    }
    // Still full means a flood of distinct keys. Start over rather than grow.
    if (this.hits.size >= this.maxKeys) this.hits.clear();
  }
}
