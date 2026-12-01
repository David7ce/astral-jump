// Packs dist/ into a zip with index.html at the root, which is what itch.io
// wants for an HTML game. No dependencies: .NET's ZipArchive on Windows, `zip`
// elsewhere.
//
// Windows PowerShell 5.1's Compress-Archive can write entry names with
// backslashes (`assets\index.js`). itch.io unpacks on Linux, where that is one
// file with a backslash in its name, and the page loads blank. Entries are
// written one by one with forward slashes, and the central directory is read
// back and checked before the zip is kept.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');

if (!existsSync(join(dist, 'index.html'))) {
  console.error('dist/index.html is missing: run `npm run build` first.');
  process.exit(1);
}

// itch.io serves the game from a subfolder: a root-absolute asset path loads blank.
const html = readFileSync(join(dist, 'index.html'), 'utf8');
if (/(?:src|href)="\/(?!\/)/.test(html)) {
  console.error('dist/index.html has root-absolute asset paths; set `base: "./"` in vite.config.ts.');
  process.exit(1);
}

const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const target = join(root, `astral-jump-${pkg.version}.zip`);
rmSync(target, { force: true });

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? files(full) : [full];
  });
}

/** Entry names exactly as stored in the zip's central directory. */
function entryNames(zipPath) {
  const bytes = readFileSync(zipPath);
  const signature = Buffer.from([0x50, 0x4b, 0x01, 0x02]);
  const names = [];
  for (let at = bytes.indexOf(signature); at >= 0; at = bytes.indexOf(signature, at + 4)) {
    const length = bytes.readUInt16LE(at + 28);
    names.push(bytes.subarray(at + 46, at + 46 + length).toString('utf8'));
  }
  return names;
}

const quote = (value) => `'${value.replace(/'/g, "''")}'`;

if (process.platform === 'win32') {
  const entries = files(dist).map((full) => ({
    full,
    name: relative(dist, full).split(sep).join('/'),
  }));
  const script = [
    'Add-Type -AssemblyName System.IO.Compression',
    'Add-Type -AssemblyName System.IO.Compression.FileSystem',
    `$zip = [System.IO.Compression.ZipFile]::Open(${quote(target)}, 'Create')`,
    'try {',
    ...entries.map(
      ({ full, name }) =>
        `  [void][System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, ${quote(full)}, ${quote(name)}, 'Optimal')`
    ),
    '} finally { $zip.Dispose() }',
  ].join('\n');
  execFileSync('powershell', ['-NoProfile', '-Command', script], { stdio: 'inherit' });
} else {
  execFileSync('zip', ['-qr', target, '.'], { cwd: dist, stdio: 'inherit' });
}

const names = entryNames(target);
const required = ['index.html', 'LICENSE.txt', 'THIRD-PARTY.txt'];
if (required.some((name) => !names.includes(name)) || names.some((name) => name.includes('\\'))) {
  rmSync(target, { force: true });
  console.error(`bad zip layout, not kept: ${names.join(', ')}`);
  process.exit(1);
}

console.log(`wrote ${target} (${names.join(', ')})`);
