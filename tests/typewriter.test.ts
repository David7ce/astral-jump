import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Typewriter } from '../src/ui/typewriter.ts';
import { gather } from '../src/systems/glide.ts';

test('a text is written letter by letter, with a tick now and then', () => {
  let ticks = 0;
  const writer = new Typewriter(() => { ticks += 1; }, 10);
  writer.start('abcdefghi');
  assert.equal(writer.step(0.35), 'abc');
  assert.equal(ticks, 1);
  assert.equal(writer.done, false);
  assert.equal(writer.step(10), 'abcdefghi');
  assert.equal(writer.done, true);
  assert.ok(ticks <= 3);
});

test('finishing shows it all and starting again begins from nothing', () => {
  const writer = new Typewriter(() => {}, 10);
  writer.start('hola');
  assert.equal(writer.finish(), 'hola');
  writer.start('otra');
  assert.equal(writer.done, false);
  assert.equal(writer.step(0.1), 'o');
});

test('the astral gathers speed while it holds and loses it at once', () => {
  assert.equal(gather(0, true, 0.35, 0.7), 0.5);
  assert.equal(gather(0.9, true, 1, 0.7), 1);
  assert.equal(gather(1, false, 0.01, 0.7), 0);
});
