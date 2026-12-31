import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { handleItemOnItem } from '../server/actions.ts';
import { Player } from '../server/player.ts';
import { World } from '../server/world.ts';

describe('bread dough', () => {
  function setup() {
    const world = new World();
    const player = new Player('Baker');
    world.addPlayer(player);
    player.inventory.add(1933, 1);
    player.inventory.add(1929, 1);
    const flour = player.inventory.slotOf(1933);
    const water = player.inventory.slotOf(1929);
    return { world, player, combine: () => handleItemOnItem(world, player, flour, water) };
  }

  it('returns containers only when the recipe consumes its ingredients', () => {
    const { world, player, combine } = setup();
    const before = player.inventory.toArrays();

    combine();
    combine();
    assert.deepEqual(player.inventory.toArrays(), before);

    world.process();
    assert.equal(player.inventory.count(1933), 0);
    assert.equal(player.inventory.count(1929), 0);
    assert.equal(player.inventory.count(2307), 1);
    assert.equal(player.inventory.count(1931), 1);
    assert.equal(player.inventory.count(1925), 1);
  });

  it('leaves the inventory unchanged when the recipe is cancelled', () => {
    const { world, player, combine } = setup();
    const before = player.inventory.toArrays();

    combine();
    player.resetInteraction();
    world.process();

    assert.deepEqual(player.inventory.toArrays(), before);
  });

  it('grants no outputs if an ingredient is missing at completion', () => {
    const { world, player, combine } = setup();
    combine();
    player.inventory.remove(1929, 1);
    const before = player.inventory.toArrays();

    world.process();

    assert.deepEqual(player.inventory.toArrays(), before);
  });
});
