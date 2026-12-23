import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { GROUND_ITEM_PRIVATE_TICKS } from '../shared/constants.ts';
import type { ServerMessage } from '../shared/net.ts';
import { handleItemAction } from '../server/actions.ts';
import { accountKey, Player } from '../server/player.ts';
import { World, type GroundItem } from '../server/world.ts';

function dropCoins(world: World, player: Player): GroundItem {
  player.inventory.add(995, 100);
  const slot = player.inventory.slotOf(995);
  handleItemAction(world, player, slot, 995, 'Drop');
  const dropped = world.groundItems.find((item) => item.owner === accountKey(player.username) && item.item === 995);
  assert.ok(dropped, 'expected the player to drop a private item');
  return dropped;
}

function latestSync(player: Player): Extract<ServerMessage, { t: 'sync' }> | undefined {
  return [...player.outgoing].reverse().find((message): message is Extract<ServerMessage, { t: 'sync' }> => message.t === 'sync');
}

describe('private ground-item ownership', () => {
  it('does not merge a fresh private drop into an expired public stack', () => {
    const world = new World();
    const owner = accountKey('Player_A');
    world.addGroundItem(995, 100, 3200, 3200, 0, owner);
    const existing = world.groundItems.find((item) => item.owner === owner && item.item === 995);
    assert.ok(existing);

    for (let tick = 0; tick < GROUND_ITEM_PRIVATE_TICKS; tick++) world.process();
    assert.equal(existing.privateTicks, 0);

    world.addGroundItem(995, 25, 3200, 3200, 0, owner);
    const stacks = world.groundItems.filter(
      (item) => item.owner === owner && item.item === 995 && item.x === 3200 && item.y === 3200,
    );
    assert.equal(stacks.length, 2);
    assert.equal(existing.amount, 100);
    assert.equal(stacks.find((item) => item !== existing)?.amount, 25);
    assert.equal(stacks.find((item) => item !== existing)?.privateTicks, GROUND_ITEM_PRIVATE_TICKS);
  });

  it('does not transfer private drops to a replacement player slot', () => {
    const world = new World();
    const playerA = new Player('Player_A');
    world.addPlayer(playerA);
    const dropped = dropCoins(world, playerA);
    const originalIndex = playerA.index;

    world.removePlayer(playerA);
    const playerB = new Player('Player_B');
    world.addPlayer(playerB);
    assert.equal(playerB.index, originalIndex);

    world.process();
    assert.equal(world.visibleGroundItems(playerB).includes(dropped), false);
    assert.equal(latestSync(playerB)?.items.some((item) => item.item === dropped.item && item.amount === dropped.amount), false);
    assert.equal(world.pickupGroundItem(playerB, dropped), false);
    assert.equal(world.groundItems.includes(dropped), true);
  });

  it('allows the owner to reconnect and recover a private drop from another slot', () => {
    const world = new World();
    const playerA = new Player('Player_A');
    world.addPlayer(playerA);
    const dropped = dropCoins(world, playerA);

    world.removePlayer(playerA);
    const playerB = new Player('Player_B');
    world.addPlayer(playerB);
    const reconnectedA = new Player('player a');
    world.addPlayer(reconnectedA);
    assert.notEqual(reconnectedA.index, playerA.index);
    assert.equal(world.visibleGroundItems(reconnectedA).includes(dropped), true);
    assert.equal(world.pickupGroundItem(reconnectedA, dropped), true);
    assert.equal(reconnectedA.inventory.count(995), 100);
  });

  it('keeps private drops available across punctuation aliases of one account', () => {
    const world = new World();
    const playerA = new Player('Player!A');
    world.addPlayer(playerA);
    const dropped = dropCoins(world, playerA);

    world.removePlayer(playerA);
    const alias = new Player('PlayerA');
    world.addPlayer(alias);
    assert.equal(accountKey(playerA.username), accountKey(alias.username));
    assert.equal(world.visibleGroundItems(alias).includes(dropped), true);
    assert.equal(world.pickupGroundItem(alias, dropped), true);
    assert.equal(alias.inventory.count(995), 100);
  });

  it('makes a private drop visible and collectible when its private window expires', () => {
    const world = new World();
    const playerA = new Player('Player_A');
    world.addPlayer(playerA);
    const dropped = dropCoins(world, playerA);

    world.removePlayer(playerA);
    const playerB = new Player('Player_B');
    world.addPlayer(playerB);
    for (let tick = 0; tick < GROUND_ITEM_PRIVATE_TICKS; tick++) world.process();

    assert.equal(dropped.privateTicks, 0);
    assert.equal(world.visibleGroundItems(playerB).includes(dropped), true);
    assert.equal(world.pickupGroundItem(playerB, dropped), true);
    assert.equal(playerB.inventory.count(995), 100);
  });
});
