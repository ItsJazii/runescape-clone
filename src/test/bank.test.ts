import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import '../shared/data/all.ts';
import { EquipSlot } from '../shared/data/items.ts';
import { handleBank } from '../server/bank.ts';
import { Player } from '../server/player.ts';

describe('handleBank', () => {
  it('rejects depositAll, depositEquipment, and setNoted when the bank is not open', () => {
    const player = new Player('RemoteBanker');
    player.inventory.add(1277, 1); // Bronze sword
    player.inventory.add(995, 25); // Coins
    player.equipment.setSlot(EquipSlot.WEAPON, 1277, 1);
    player.outgoing.length = 0;

    handleBank(player, { t: 'bank', action: 'depositAll' });
    handleBank(player, { t: 'bank', action: 'depositEquipment' });
    handleBank(player, { t: 'bank', action: 'setNoted', noted: true });

    assert.equal(player.bank.isEmpty(), true);
    assert.equal(player.inventory.count(1277), 1);
    assert.equal(player.inventory.count(995), 25);
    assert.equal(player.equipment.ids[EquipSlot.WEAPON], 1277);
    assert.equal(player.bankNoted, false);
    assert.equal(player.outgoing.length, 0);
  });

  it('rejects bank mutations while the player is dead', () => {
    const player = new Player('DeadBanker');
    player.openInterface = 'bank';
    player.dead = true;
    player.inventory.add(995, 100);
    player.equipment.setSlot(EquipSlot.WEAPON, 1277, 1);
    player.outgoing.length = 0;

    handleBank(player, { t: 'bank', action: 'depositAll' });
    handleBank(player, { t: 'bank', action: 'depositEquipment' });
    handleBank(player, { t: 'bank', action: 'deposit', slot: 0, amount: 100 });

    assert.equal(player.bank.isEmpty(), true);
    assert.equal(player.inventory.count(995), 100);
    assert.equal(player.equipment.ids[EquipSlot.WEAPON], 1277);
    assert.equal(player.outgoing.length, 0);
  });

  it('allows depositAll, depositEquipment, and setNoted when the bank is open', () => {
    const player = new Player('LegitBanker');
    player.openInterface = 'bank';
    player.inventory.add(995, 50);
    player.equipment.setSlot(EquipSlot.WEAPON, 1277, 1);
    player.outgoing.length = 0;

    handleBank(player, { t: 'bank', action: 'setNoted', noted: true });
    handleBank(player, { t: 'bank', action: 'depositAll' });
    handleBank(player, { t: 'bank', action: 'depositEquipment' });

    assert.equal(player.bankNoted, true);
    assert.equal(player.inventory.isEmpty(), true);
    assert.equal(player.equipment.ids[EquipSlot.WEAPON], -1);
    assert.equal(player.bank.count(995), 50);
    assert.equal(player.bank.count(1277), 1);
  });
});
