import { test } from 'node:test';
import assert from 'node:assert/strict';
import { totalShards } from '../src/content/chapters.ts';
import { letGo } from '../src/content/shards.ts';

test('every shard has words, in both languages, and there are none to spare', () => {
  for (let nth = 1; nth <= totalShards(); nth += 1) assert.ok(letGo(nth)?.es && letGo(nth)?.en, `shard ${nth}`);
  assert.equal(letGo(0), null);
  assert.equal(letGo(totalShards() + 1), null);
});
