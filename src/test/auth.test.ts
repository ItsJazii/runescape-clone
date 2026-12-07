import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '../shared/constants.ts';
import { createPasswordRecord, isValidPassword, LoginThrottle, verifyPassword } from '../server/auth.ts';

describe('password authentication', () => {
  it('enforces password length bounds', () => {
    assert.equal(isValidPassword('a'.repeat(PASSWORD_MIN_LENGTH - 1)), false);
    assert.equal(isValidPassword('a'.repeat(PASSWORD_MIN_LENGTH)), true);
    assert.equal(isValidPassword('a'.repeat(PASSWORD_MAX_LENGTH)), true);
    assert.equal(isValidPassword('a'.repeat(PASSWORD_MAX_LENGTH + 1)), false);
    assert.equal(isValidPassword(null), false);
  });

  it('stores a salted hash and verifies only the original password', async () => {
    const record = await createPasswordRecord('correct horse');
    assert.notEqual(record.passwordHash, 'correct horse');
    assert.notEqual(record.passwordSalt, '');
    assert.equal(await verifyPassword('correct horse', record), true);
    assert.equal(await verifyPassword('wrong horse', record), false);
  });
});

describe('login throttle', () => {
  it('refuses a sixth failure per IP and allows another attempt when the window expires', () => {
    let now = 0;
    const throttle = new LoginThrottle(() => now);
    for (let i = 0; i < 5; i++) {
      const finish = throttle.begin('192.0.2.1');
      assert.ok(finish);
      finish(true);
    }
    assert.equal(throttle.begin('192.0.2.1'), null);
    assert.ok(throttle.begin('192.0.2.2'));
    now = 60_000;
    assert.ok(throttle.begin('192.0.2.1'));
  });

  it('reserves slots for in-flight attempts and releases successful ones', () => {
    const throttle = new LoginThrottle();
    const pending = Array.from({ length: 5 }, () => throttle.begin('192.0.2.1'));
    assert.ok(pending.every(Boolean));
    assert.equal(throttle.begin('192.0.2.1'), null);
    pending[0]?.(false);
    assert.ok(throttle.begin('192.0.2.1'));
  });
});
