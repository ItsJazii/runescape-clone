import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import { writeSaveFile } from '../server/save-file.ts';

describe('player save writes', () => {
  it('replaces a save and leaves no temporary file', (t) => {
    const dir = mkdtempSync(join(tmpdir(), 'osrs-save-'));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const file = join(dir, 'player.json');
    writeSaveFile(file, '{"username":"Test"}');
    writeSaveFile(file, '{"username":"Test","passwordHash":"hash"}');
    assert.deepEqual(readdirSync(dir), ['player.json']);
    assert.equal(readFileSync(file, 'utf8'), '{"username":"Test","passwordHash":"hash"}');
  });

  it('cleans up the temporary file if replacing the destination fails', (t) => {
    const dir = mkdtempSync(join(tmpdir(), 'osrs-save-'));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const destination = join(dir, 'player.json');
    mkdirSync(destination);
    const original = join(destination, 'existing.json');
    writeFileSync(original, 'original');
    assert.throws(() => writeSaveFile(destination, 'replacement'));
    assert.deepEqual(readdirSync(dir), ['player.json']);
    assert.equal(readFileSync(original, 'utf8'), 'original');
  });
});
