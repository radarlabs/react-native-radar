import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../prepare-ci-example.mjs', import.meta.url));
const name = 'react-native-radar';
const key = `node_modules/${name}`;
const read = path => JSON.parse(readFileSync(path, 'utf8'));

function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'radar-ci-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  mkdirSync(join(cwd, 'example'));
  const app = read('example/package.json');
  const lock = read('example/package-lock.json');
  const [pack] = read(process.argv[2]);
  const manifest = join(cwd, 'example/package.json');
  const lockfile = join(cwd, 'example/package-lock.json');
  function run() {
    writeFileSync(manifest, JSON.stringify(app));
    writeFileSync(lockfile, JSON.stringify(lock));
    writeFileSync(join(cwd, 'pack.json'), JSON.stringify([pack]));
    return spawnSync(process.execPath, [script, 'pack.json'], { cwd, encoding: 'utf8' });
  }
  return { app, lock, pack, manifest, lockfile, run };
}

test('only the Radar dependency changes and the lockfile pins the tarball integrity', t => {
  const { app, lock, pack, manifest, lockfile, run } = fixture(t);
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  app.dependencies[name] = `file:../${pack.filename}`;
  lock.packages[''].dependencies[name] = `file:../${pack.filename}`;
  lock.packages[key].resolved = `file:../${pack.filename}`;
  lock.packages[key].integrity = pack.integrity;
  assert.deepEqual(read(manifest), app);
  assert.deepEqual(read(lockfile), lock);
});

for (const [label, change, error] of [
  ['wrong package', f => { f.pack.name = 'other'; }, /other/],
  ['stale lock', f => { f.pack.version = '0.0.0'; }, /Update the example lockfile/],
  ['unexpected dependency', f => { f.lock.packages[key].resolved = 'file:other'; }, /file:other/],
  ['missing config', f => { f.pack.files = f.pack.files.filter(file => file.path !== 'react-native.config.js'); }, /Missing from npm package: react-native.config.js/],
]) {
  test(`rejects ${label} before changing either manifest`, t => {
    const f = fixture(t);
    change(f);
    const result = f.run();
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, error);
    assert.deepEqual(read(f.manifest), f.app);
    assert.deepEqual(read(f.lockfile), f.lock);
  });
}
