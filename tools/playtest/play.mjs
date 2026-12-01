// The game, recorded while it is played. Nothing leaves this computer.
//   node tools/playtest/play.mjs        then play at the address it prints
//   F9 while playing marks a moment to look at; Ctrl+C here to finish.
import { createServer } from 'vite';
import { PLAYS, plays } from './plays.mjs';

const server = await createServer({ plugins: [plays], server: { port: 5180, strictPort: true, host: 'localhost' }, logLevel: 'error' });
await server.listen();
console.log(`Play:  http://localhost:5180/?record\nF9 marks a moment. Saved in ${PLAYS}`);
