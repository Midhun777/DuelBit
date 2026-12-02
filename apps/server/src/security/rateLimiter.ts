export class SlidingWindowRateLimiter {
  private buckets = new Map<string, number[]>();

  constructor(
    private readonly maxRequests: number,
    private readonly windowMs: number
  ) {}

  allow(key: string, now = Date.now()): boolean {
    const cutoff = now - this.windowMs;
    const timestamps = this.buckets.get(key);
    if (!timestamps) {
      this.buckets.set(key, [now]);
      return true;
    }

    const valid = timestamps.filter((t) => t > cutoff);
    if (valid.length >= this.maxRequests) {
      this.buckets.set(key, valid);
      return false;
    }

    valid.push(now);
    this.buckets.set(key, valid);
    return true;
  }

  clearKey(key: string): void {
    this.buckets.delete(key);
  }
}
