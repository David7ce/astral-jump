// Reads a recorded game: what happened in each room, and the frames around it.
//   node tools/playtest/analyze.mjs [session folder]      the last one by default
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve('test-artifacts/plays');
const dir = process.argv[2] ? resolve(process.argv[2]) : join(root, readdirSync(root).sort().pop());
const events = readFileSync(join(dir, 'events.jsonl'), 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line));
const zero = events.find(({ kind }) => kind === 'video')?.t ?? 0;
const clock = (t) => `${Math.floor((t - zero) / 60000)}:${String(Math.floor(((t - zero) / 1000) % 60)).padStart(2, '0')}`;

const rooms = new Map();
for (const event of events) {
  if (!event.room) continue;
  const room = rooms.get(event.room) ?? { ms: 0, astral: 0, still: 0, hurt: 0, death: 0, recall: 0, empty: 0, denied: 0, shard: 0, door: 0, last: null };
  rooms.set(event.room, room);
  if (event.kind === 'at') {
    const step = room.last ? Math.min(250, event.t - room.last.t) : 0;
    room.ms += step;
    if (event.astral) room.astral += step;
    if (room.last && room.last.x === event.x && room.last.y === event.y) room.still += step;
    room.last = event;
  } else if (event.kind === 'exit') {
    if (event.reason === 'recall' || event.reason === 'empty') room[event.reason] += 1;
  } else if (event.kind in room) room[event.kind] += 1;
}
console.log(dir);
console.table(Object.fromEntries([...rooms].map(([id, { last, ms, astral, still, ...counts }]) => [id, {
  s: Math.round(ms / 1000), 'astral %': Math.round((astral / (ms || 1)) * 100), 'still %': Math.round((still / (ms || 1)) * 100), ...counts,
}])));

const moments = events.filter(({ kind }) => ['mark', 'hurt', 'death', 'error'].includes(kind) );
for (const { t, kind, t: _, ...rest } of moments) console.log(clock(t), kind, JSON.stringify(rest));

const video = join(dir, 'video.webm');
const frames = join(dir, 'frames');
if (existsSync(video)) {
  mkdirSync(frames, { recursive: true });
  for (const { t, kind } of moments) {
    const name = `${String(Math.round((t - zero) / 100)).padStart(6, '0')}-${kind}.png`;
    const from = Math.max(0, (t - zero) / 1000 - 1.2);
    // Six frames of the second and a half around it, in one picture.
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', `${from}`, '-t', '1.6', '-i', video, '-vf', 'fps=4,scale=480:-1,tile=3x2', '-frames:v', '1', join(frames, name)]);
  }
  console.log(`${moments.length} moments in ${frames}`);
}
