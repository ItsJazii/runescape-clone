import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '../shared/constants.ts';

const SALT_BYTES = 16;
const HASH_BYTES = 64;

export interface PasswordRecord {
  passwordHash: string;
  passwordSalt: string;
}

export function isValidPassword(password: unknown): password is string {
  return typeof password === 'string' && password.length >= PASSWORD_MIN_LENGTH && password.length <= PASSWORD_MAX_LENGTH;
}

export function createPasswordRecord(password: string): PasswordRecord {
  const salt = randomBytes(SALT_BYTES);
  const hash = scryptSync(password, salt, HASH_BYTES);
  return { passwordHash: hash.toString('base64'), passwordSalt: salt.toString('base64') };
}

export function verifyPassword(password: string, record: PasswordRecord): boolean {
  try {
    const expected = Buffer.from(record.passwordHash, 'base64');
    const salt = Buffer.from(record.passwordSalt, 'base64');
    if (expected.length !== HASH_BYTES || salt.length !== SALT_BYTES) return false;
    const actual = scryptSync(password, salt, expected.length);
    return timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}
