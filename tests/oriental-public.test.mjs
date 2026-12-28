import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync, readdirSync, statSync} from 'node:fs';
import {resolve, relative, sep} from 'node:path';

const root = resolve('apps/oriental-web');
const manifest = readFileSync(resolve(root, 'SHA256SUMS.txt'), 'utf8').trim().split('\n');

function files(directory) {
  return readdirSync(directory).flatMap(name => {
    const path = resolve(directory, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

test('every public file matches its SHA-256 manifest', () => {
  const listed = new Set();
  for (const row of manifest) {
    const match = /^([a-f0-9]{64})  (\.\/.+)$/.exec(row);
    assert.ok(match, `invalid manifest row: ${row}`);
    const path = resolve(root, match[2]);
    assert.ok(path.startsWith(root + sep), `path escapes app: ${match[2]}`);
    assert.ok(existsSync(path), `missing file: ${match[2]}`);
    const actual = createHash('sha256').update(readFileSync(path)).digest('hex');
    assert.equal(actual, match[1], `hash mismatch: ${match[2]}`);
    listed.add(relative(root, path));
  }
  const actualFiles = files(root).map(path => relative(root, path))
    .filter(path => path !== 'SHA256SUMS.txt');
  assert.deepEqual([...listed].sort(), actualFiles.sort());
});

test('public package contains 2D preview and no formal GLB masters', () => {
  const appFiles = files(root).map(path => relative(root, path));
  assert.ok(appFiles.includes('museum/immersive/phoenix-gate-7s2.mp4'));
  assert.ok(appFiles.includes('museum/immersive/garden.webp'));
  assert.ok(appFiles.includes('museum/gate/front.webp'));
  assert.ok(!appFiles.some(path => path.endsWith('.glb')));
  assert.ok(!appFiles.some(path => path.startsWith('live/')));
  const entry = readFileSync(resolve(root, 'museum/immersive/museum.js'), 'utf8');
  assert.match(entry, /2D 影像導覽/);
  assert.match(entry, /mobile-hall-list/);
  assert.doesNotMatch(entry, /live\/index\.html/);
});

test('homepage and museum are relative-path safe for /oriental/', () => {
  const home = readFileSync(resolve(root, 'index.html'), 'utf8');
  const museum = readFileSync(resolve(root, 'museum/index.html'), 'utf8');
  const rootEntry = readFileSync('index.html', 'utf8');
  assert.match(rootEntry, /\.\/apps\/oriental-web\//);
  assert.match(home, /museum\/immersive\/museum\.js/);
  assert.match(museum, /immersive\/museum\.js/);
  assert.ok(existsSync(resolve(root, 'about.html')));
});
