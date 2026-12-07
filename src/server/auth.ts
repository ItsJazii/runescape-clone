import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '../shared/constants.ts';

const SALT_BYTES = 16;
const HASH_BYTES = 64;
const deriveKey = promisify(scrypt);
const FAILURE_LIMIT = 5;
const FAILURE_WINDOW_MS = 60_000;

export class LoginThrottle {
  private readonly clients = new Map<string, { pending: number; failures: number[] }>();
  private nextSweep = 0;

  constructor(private readonly now: () => number = Date.now) {}

  begin(ip: string): ((failed: boolean) => void) | null {
    const now = this.now();
    const cutoff = now - FAILURE_WINDOW_MS;
    if (now >= this.nextSweep) {
      for (const [key, client] of this.clients) {
        if (client.pending === 0 && (client.failures.at(-1) ?? -Infinity) <= cutoff) this.clients.delete(key);
      }
      this.nextSweep = now + FAILURE_WINDOW_MS;
    }

    const client = this.clients.get(ip) ?? { pending: 0, failures: [] };
    client.failures = client.failures.filter((failure) => failure > cutoff);
    if (client.failures.length + client.pending >= FAILURE_LIMIT) return null;
    this.clients.set(ip, client);
    client.pending++;
    return (failed) => {
      client.pending--;
      if (failed) client.failures.push(this.now());
      else if (client.pending === 0 && client.failures.length === 0) this.clients.delete(ip);
    };
  }
}

export interface PasswordRecord {
  passwordHash: string;
  passwordSalt: string;
}

export function isValidPassword(password: unknown): password is string {
  return typeof password === 'string' && password.length >= PASSWORD_MIN_LENGTH && password.length <= PASSWORD_MAX_LENGTH;
}

export async function createPasswordRecord(password: string): Promise<PasswordRecord> {
  const salt = randomBytes(SALT_BYTES);
  const hash = await deriveKey(password, salt, HASH_BYTES) as Buffer;
  return { passwordHash: hash.toString('base64'), passwordSalt: salt.toString('base64') };
}

export async function verifyPassword(password: string, record: PasswordRecord): Promise<boolean> {
  try {
    const expected = Buffer.from(record.passwordHash, 'base64');
    const salt = Buffer.from(record.passwordSalt, 'base64');
    if (expected.length !== HASH_BYTES || salt.length !== SALT_BYTES) return false;
    const actual = await deriveKey(password, salt, expected.length) as Buffer;
    return timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}
