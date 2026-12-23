import { EQUIP_SLOT_COUNT, isStackable } from '../shared/data/items.ts';
import type { ClientMessage } from '../shared/net.ts';
import type { Player } from './player.ts';

export function isValidAmount(amount: number | undefined): boolean {
  const value = amount ?? 1;
  return Number.isSafeInteger(value) && value > 0;
}

export function handleBank(player: Player, msg: Extract<ClientMessage, { t: 'bank' }>): void {
  if (msg.action === 'close') {
    player.closeInterface();
    return;
  }
  if (player.dead || player.openInterface !== 'bank') return;

  switch (msg.action) {
    case 'setNoted':
      player.bankNoted = !!msg.noted;
      player.sendBank();
      return;
    case 'deposit': {
      if (msg.slot === undefined || !isValidAmount(msg.amount)) return;
      const stack = player.inventory.get(msg.slot);
      if (!stack) return;
      const amount = Math.min(msg.amount ?? 1, player.inventory.count(stack.id));
      const moved = player.bank.add(stack.id, amount);
      if (moved === 0) {
        player.message('Your bank is full.');
        return;
      }
      if (isStackable(stack.id)) player.inventory.removeSlot(msg.slot, moved);
      else player.inventory.remove(stack.id, moved);
      player.bank.compact();
      player.sendBank();
      player.sendInventory();
      player.recalculateBonuses();
      return;
    }
    case 'depositAll': {
      for (const [, stack] of [...player.inventory.entries()]) {
        const moved = player.bank.add(stack.id, stack.amount);
        if (moved > 0) player.inventory.remove(stack.id, moved);
      }
      player.bank.compact();
      player.sendBank();
      player.sendInventory();
      player.recalculateBonuses();
      player.sendEquipment();
      return;
    }
    case 'depositEquipment': {
      for (let slot = 0; slot < EQUIP_SLOT_COUNT; slot++) {
        const id = player.equipment.ids[slot];
        if (id < 0) continue;
        const moved = player.bank.add(id, player.equipment.amounts[slot]);
        if (moved > 0) player.equipment.setSlot(slot, -1, 0);
      }
      player.bank.compact();
      player.recalculateBonuses();
      player.sendBank();
      player.sendEquipment();
      return;
    }
    case 'withdraw': {
      if (msg.slot === undefined || !isValidAmount(msg.amount)) return;
      const stack = player.bank.get(msg.slot);
      if (!stack) return;
      const wanted = Math.min(msg.amount ?? 1, stack.amount);
      const room = player.inventory.roomFor(stack.id, wanted);
      if (room === 0) {
        player.message('Your inventory is full.');
        return;
      }
      const moved = player.inventory.add(stack.id, room);
      player.bank.removeSlot(msg.slot, moved);
      player.bank.compact();
      player.sendBank();
      player.sendInventory();
      player.recalculateBonuses();
      return;
    }
  }
}
