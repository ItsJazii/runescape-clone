import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import '../shared/data/all.ts';
import { EquipSlot } from '../shared/data/items.ts';
import { BANKER, HANS } from '../shared/data/npcs.ts';
import { handleNpcAction } from '../server/actions.ts';
import { handleBank } from '../server/bank.ts';
import { Player } from '../server/player.ts';
import { World } from '../server/world.ts';

describe('NPC banking', () => {
  it('only opens a bank at an NPC offering Bank on the player’s floor', () => {
    const world = new World();
    const player = new Player('BankCustomer');
    world.addPlayer(player);
    const banker = world.npcs.find((npc) => npc.def === BANKER && npc.plane > 0);
    const hans = world.npcs.find((npc) => npc.def === HANS);
    assert.ok(banker);
    assert.ok(hans);

    player.teleport(hans.x, hans.y, hans.plane);
    handleNpcAction(world, player, hans.index, 'Bank');
    world.process();
    assert.equal(player.openInterface, null);

    player.teleport(banker.x, banker.y, banker.plane - 1);
    handleNpcAction(world, player, banker.index, 'Bank');
    world.process();
    assert.equal(player.openInterface, null);

    player.teleport(banker.x, banker.y, banker.plane);
    handleNpcAction(world, player, banker.index, 'Bank');
    world.process();
    assert.equal(player.openInterface, 'bank');
  });
});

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
