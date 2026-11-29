import { defineConfig } from 'vite';

// itch.io serves an HTML game from a subfolder (html-classic.itch.zone/html/<id>/),
// so the build must reference its assets relatively: `/assets/...` would point at
// the domain root and the page would load blank.
export default defineConfig({
  base: './',
  server: {
    // The release outputs are rewritten while the dev server runs; on Windows a
    // watcher on a file being replaced crashes Vite with EBUSY.
    watch: { ignored: ['**/*.zip', '**/astral-jump-*.html', '**/itch-release/**'] },
  },
});
