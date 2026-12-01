// Receives a recorded game and writes it in this computer, and nowhere else.
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const PLAYS = resolve('test-artifacts/plays');
/** The best tape of each room and body. */
export const GHOSTS = resolve('test-artifacts/ghosts');
const FILES = { video: 'video.webm', events: 'events.jsonl' };

/** Vite plugin: the page posts its video and its events to `/__play`. */
export const plays = {
  name: 'plays',
  configureServer(server) {
    server.middlewares.use('/__play/ghost', (req, res) => {
      const query = new URL(req.url, 'http://localhost').searchParams;
      const file = (room, body) => (/^\d-\d$/.test(room ?? '') && /^(iris|nao|vero)$/.test(body ?? '') ? join(GHOSTS, `${room}-${body}.json`) : null);
      if (req.method === 'GET') {
        const path = file(query.get('room'), query.get('body'));
        res.statusCode = path && existsSync(path) ? 200 : 404;
        res.end(res.statusCode === 200 ? readFileSync(path) : '');
        return;
      }
      const parts = [];
      req.on('data', (part) => parts.push(part));
      req.on('end', () => {
        const tape = JSON.parse(Buffer.concat(parts).toString('utf8'));
        const path = file(tape.room, tape.body);
        if (!path || !(tape.ms > 500)) {
          res.statusCode = 400;
          res.end();
          return;
        }
        const before = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')).ms : Infinity;
        if (tape.ms < before) {
          mkdirSync(GHOSTS, { recursive: true });
          writeFileSync(path, JSON.stringify(tape));
        }
        res.end('ok');
      });
    });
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
