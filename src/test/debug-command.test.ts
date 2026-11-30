import assert from 'node:assert/strict';
import { it } from 'node:test';

import { dispatchDebugCommand } from '../server/debug-command.ts';
import { Player } from '../server/player.ts';

it('does not dispatch debug commands without explicit opt-in', () => {
  for (const flag of [undefined, '0', 'true']) {
    const player = new Player('Tester');
    const handled = dispatchDebugCommand('::help', player, flag, () => {
      assert.fail('disabled command was dispatched');
    });
    assert.equal(handled, true);
    assert.deepEqual(player.outgoing, [{
      t: 'msg', text: 'Debug commands are unavailable on this server.', kind: 'system',
    }]);
  }
});

it('dispatches opted-in debug commands but leaves normal chat alone', () => {
  const player = new Player('Tester');
  const commands: string[] = [];
  const runCommand = (command: string) => commands.push(command);
  assert.equal(dispatchDebugCommand('Hello', player, '1', runCommand), false);
  assert.equal(dispatchDebugCommand('::help', player, '1', runCommand), true);
  assert.deepEqual(commands, ['help']);
  assert.deepEqual(player.outgoing, []);
});
