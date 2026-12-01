import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

const read = (name: string): string => readFileSync(new URL(name, import.meta.url), 'utf8');

/** Every build carries the licenses: the game's own, and Phaser's, which requires it. */
const licenses: Plugin = {
  name: 'licenses',
  apply: 'build',
  generateBundle() {
    for (const name of ['LICENSE', 'THIRD-PARTY.md']) {
      this.emitFile({ type: 'asset', fileName: `${name.replace('.md', '')}.txt`, source: read(name) });
    }
  },
};

// itch.io serves an HTML game from a subfolder (html-classic.itch.zone/html/<id>/),
// so the build must reference its assets relatively: `/assets/...` would point at
// the domain root and the page would load blank.
export default defineConfig({
  base: './',
  define: { __VERSION__: JSON.stringify(JSON.parse(read('package.json')).version) },
  plugins: [licenses],
  server: {
    // The release outputs are rewritten while the dev server runs; on Windows a
    // watcher on a file being replaced crashes Vite with EBUSY.
    watch: { ignored: ['**/*.zip', '**/astral-jump-*.html', '**/itch-release/**'] },
  },
});
