// Receives a recorded game and writes it in this computer, and nowhere else.
import { appendFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const PLAYS = resolve('test-artifacts/plays');
const FILES = { video: 'video.webm', events: 'events.jsonl' };

/** Vite plugin: the page posts its video and its events to `/__play`. */
export const plays = {
  name: 'plays',
  configureServer(server) {
    server.middlewares.use('/__play', (req, res) => {
      const query = new URL(req.url, 'http://localhost').searchParams;
      const session = query.get('session') ?? '';
      const file = FILES[query.get('file')];
      if (req.method !== 'POST' || !file || !/^[0-9TZ-]{10,40}$/.test(session)) {
        res.statusCode = 400;
        res.end();
        return;
      }
      const dir = join(PLAYS, session);
      mkdirSync(dir, { recursive: true });
      const parts = [];
      req.on('data', (part) => parts.push(part));
      req.on('end', () => {
        appendFileSync(join(dir, file), Buffer.concat(parts));
        res.end('ok');
      });
    });
  },
};
