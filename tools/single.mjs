// Folds dist/ into one self-contained HTML file: the stylesheet becomes a
// <style> and the bundle an inline module <script>. itch.io accepts a single
// .html upload, and the same file can be embedded in an iframe or opened from
// disk with a double click (no server needed, since nothing else is loaded).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const indexPath = join(dist, 'index.html');

if (!existsSync(indexPath)) {
  console.error('dist/index.html is missing: run `npm run build` first.');
  process.exit(1);
}

const read = (relative) => readFileSync(join(dist, relative.replace(/^\.?\//, '')), 'utf8');
let html = readFileSync(indexPath, 'utf8');

html = html.replace(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g, (_tag, href) => {
  const css = read(href);
  return `<style>\n${css.replace(/<\/style/gi, '<\\/style')}\n</style>`;
});

html = html.replace(/<script\b[^>]*src="([^"]+)"[^>]*><\/script>/g, (_tag, src) => {
  // Inside an inline script the HTML parser only cares about these sequences;
  // escaping them keeps the JavaScript meaning (they only occur in strings).
  const js = read(src).replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
  // A module script runs after parsing; the bundle expects the #game div to exist.
  return `<script type="module">\n${js}\n</script>`;
});

if (/(?:src|href)="(?:\.\/|\/)?assets\//.test(html)) {
  console.error('some asset is still referenced from assets/: not a single file.');
  process.exit(1);
}

// One file has nowhere else to carry the licenses.
const notices = ['LICENSE.txt', 'THIRD-PARTY.txt'].map(read).join('\n\n');
if (notices.includes('-->')) throw new Error('a license text would close the HTML comment.');
html = html.replace(/^<!doctype html>/i, (doctype) => `${doctype}\n<!--\n${notices}\n-->`);
if (!html.includes('Phaser Studio Inc.')) {
  console.error('the license notices are missing.');
  process.exit(1);
}

const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const target = join(root, `astral-jump-${pkg.version}.html`);
writeFileSync(target, html);
console.log(`wrote ${target} (${(Buffer.byteLength(html) / 1024).toFixed(0)} KB)`);
