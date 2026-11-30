import type { Player } from './player.ts';

export function dispatchDebugCommand(
  text: string,
  player: Pick<Player, 'message'>,
  enabled: string | undefined,
  runCommand: (command: string) => void,
): boolean {
  if (!text.startsWith('::')) return false;
  if (enabled === '1') {
    runCommand(text.slice(2));
  } else {
    player.message('Debug commands are unavailable on this server.', 'system');
  }
  return true;
}
