import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '../shared/constants.ts';
import { createPasswordRecord, isValidPassword, verifyPassword } from '../server/auth.ts';

describe('password authentication', () => {
  it('enforces password length bounds', () => {
    assert.equal(isValidPassword('a'.repeat(PASSWORD_MIN_LENGTH - 1)), false);
    assert.equal(isValidPassword('a'.repeat(PASSWORD_MIN_LENGTH)), true);
    assert.equal(isValidPassword('a'.repeat(PASSWORD_MAX_LENGTH)), true);
    assert.equal(isValidPassword('a'.repeat(PASSWORD_MAX_LENGTH + 1)), false);
    assert.equal(isValidPassword(null), false);
  });

  it('stores a salted hash and verifies only the original password', () => {
    const record = createPasswordRecord('correct horse');
    assert.notEqual(record.passwordHash, 'correct horse');
    assert.notEqual(record.passwordSalt, '');
    assert.equal(verifyPassword('correct horse', record), true);
    assert.equal(verifyPassword('wrong horse', record), false);
  });
});
