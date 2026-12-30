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
  const [pack] = read(process.argv[2]);
  const apps = ['example', 'example-swiftpm'].map(dir => {
    mkdirSync(join(cwd, dir));
    return {
      app: read(`${dir}/package.json`),
      lock: read(`${dir}/package-lock.json`),
      manifest: join(cwd, dir, 'package.json'),
      lockfile: join(cwd, dir, 'package-lock.json'),
    };
  });
  function run() {
    for (const { app, lock, manifest, lockfile } of apps) {
      writeFileSync(manifest, JSON.stringify(app));
      writeFileSync(lockfile, JSON.stringify(lock));
    }
    writeFileSync(join(cwd, 'pack.json'), JSON.stringify([pack]));
    return spawnSync(process.execPath, [script, 'pack.json'], { cwd, encoding: 'utf8' });
  }
  function checkFiles() {
    for (const { app, lock, manifest, lockfile } of apps) {
      assert.deepEqual(read(manifest), app);
      assert.deepEqual(read(lockfile), lock);
    }
  }
  return { apps, pack, run, checkFiles };
}

test('both lockfiles pin the same tarball without changing other dependencies', t => {
  const { apps, pack, run, checkFiles } = fixture(t);
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  for (const { app, lock } of apps) {
    app.dependencies[name] = `file:../${pack.filename}`;
    lock.packages[''].dependencies[name] = `file:../${pack.filename}`;
    lock.packages[key].resolved = `file:../${pack.filename}`;
    lock.packages[key].integrity = pack.integrity;
  }
  checkFiles();
});

for (const [label, change, error] of [
  ['wrong package', f => { f.pack.name = 'other'; }, /other/],
  ['stale lock', f => { f.pack.version = '0.0.0'; }, /Update the example lockfile/],
  ['stale SwiftPM lock', f => { f.apps[1].lock.packages[key].version = '0.0.0'; }, /example-swiftpm lockfile/],
  ['unexpected dependency', f => { f.apps[0].lock.packages[key].resolved = 'file:other'; }, /file:other/],
  ['unexpected SwiftPM dependency', f => { f.apps[1].app.dependencies[name] = 'file:other'; }, /file:other/],
  ...['react-native.config.js', 'Package.swift', 'plugin/build/withRadarIOS.js', 'ios/Motion/RadarSDKMotionStub.m']
    .map(file => [`missing ${file}`, f => {
      f.pack.files = f.pack.files.filter(entry => entry.path !== file);
    }, /Missing from npm package/]),
]) {
  test(`rejects ${label} before changing either example`, t => {
    const f = fixture(t);
    change(f);
    const result = f.run();
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, error);
    f.checkFiles();
  });
}
