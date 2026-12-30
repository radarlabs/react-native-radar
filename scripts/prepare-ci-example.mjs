// Run in a disposable checkout after npm pack. Keep both examples' dependencies
// locked while replacing its local directory dependency with the release tarball.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';

const read = path => JSON.parse(readFileSync(path, 'utf8'));
const [pack] = read(process.argv[2]);
const name = 'react-native-radar';
assert.equal(pack.name, name);
const files = new Set(pack.files.map(file => file.path));
for (const path of [
  'dist/index.js', 'dist/index.d.ts', 'dist/index.native.js', 'dist/index.web.js',
  'dist/ui/map.jsx', 'react-native.config.js', 'app.plugin.js', 'plugin/build/withRadar.js',
  'Package.swift', 'plugin/build/withRadarIOS.js', 'ios/Motion/RadarSDKMotionStub.m',
  'Radar.podspec', 'RadarSDKMotion.podspec', 'RadarSDKFraud.podspec', 'android/build.gradle',
]) {
  assert(files.has(path), `Missing from npm package: ${path}`);
}

const tarball = `file:../${pack.filename}`;
// Check both lockfiles before changing either example.
const examples = ['example', 'example-swiftpm'].map(dir => {
  const app = read(`${dir}/package.json`);
  const lock = read(`${dir}/package-lock.json`);
  const sdk = lock.packages[`node_modules/${name}`];
  assert.equal(sdk?.version, pack.version, `Update the ${dir} lockfile for the new SDK version`);
  assert.equal(sdk.resolved, 'file:..');
  assert.equal(app.dependencies[name], 'file:..');
  assert.equal(lock.packages[''].dependencies[name], 'file:..');
  app.dependencies[name] = tarball;
  lock.packages[''].dependencies[name] = tarball;
  sdk.resolved = tarball;
  sdk.integrity = pack.integrity;
  return { dir, app, lock };
});

for (const { dir, app, lock } of examples) {
  writeFileSync(`${dir}/package.json`, JSON.stringify(app, null, 2) + '\n');
  writeFileSync(`${dir}/package-lock.json`, JSON.stringify(lock, null, 2) + '\n');
}
