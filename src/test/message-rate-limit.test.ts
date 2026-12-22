import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { MessageRateLimiter } from '../server/message-rate-limit.ts';

describe('message rate limiter', () => {
  it('allows five messages and rejects the sixth in one window', () => {
    const limiter = new MessageRateLimiter(5, 5_000);

    for (let i = 0; i < 5; i++) assert.equal(limiter.allow(i * 100), true);
    assert.equal(limiter.allow(500), false);
  });

  it('expires messages as the sliding window advances', () => {
    const limiter = new MessageRateLimiter(2, 5_000);

    assert.equal(limiter.allow(0), true);
    assert.equal(limiter.allow(1_000), true);
    assert.equal(limiter.allow(4_999), false);
    assert.equal(limiter.allow(5_000), true);
  });

  it('keeps each player limiter independent', () => {
    const first = new MessageRateLimiter(1, 5_000);
    const second = new MessageRateLimiter(1, 5_000);

    assert.equal(first.allow(0), true);
    assert.equal(first.allow(1), false);
    assert.equal(second.allow(1), true);
  });
});
