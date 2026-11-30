import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Vitals } from '../src/systems/vitals.ts';
import { CHARACTERS } from '../src/content/characters.ts';
import { ASTRAL } from '../src/config.ts';

test('astral energy regenerates slowly only after the cooldown', () => {
  const vitals = new Vitals(CHARACTERS[0].stats, 3, 30);
  vitals.update(1, true);
  const depleted = vitals.energy;
  vitals.update(ASTRAL.regenDelay, false);
  assert.equal(vitals.energy, depleted);
  vitals.update(1, false);
  assert.equal(vitals.energy, depleted + ASTRAL.regen * CHARACTERS[0].stats.regen);
  assert.ok(ASTRAL.regen >= 3 && ASTRAL.regen <= 4);
});
