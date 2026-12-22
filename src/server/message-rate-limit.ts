const MESSAGE_LIMIT = 5;
const MESSAGE_WINDOW_MS = 5_000;

export class MessageRateLimiter {
  private readonly timestamps: number[] = [];

  constructor(
    private readonly limit = MESSAGE_LIMIT,
    private readonly windowMs = MESSAGE_WINDOW_MS,
  ) {}

  allow(now = Date.now()): boolean {
    const cutoff = now - this.windowMs;
    while (this.timestamps.length > 0 && this.timestamps[0] <= cutoff) this.timestamps.shift();
    if (this.timestamps.length >= this.limit) return false;
    this.timestamps.push(now);
    return true;
  }
}
