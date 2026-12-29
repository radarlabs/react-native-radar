// Run in a disposable checkout after npm pack. Keep the example's dependencies
// locked while replacing its local directory dependency with the release tarball.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';

const read = path => JSON.parse(readFileSync(path, 'utf8'));
const [pack] = read(process.argv[2]);
const app = read('example/package.json');
const lock = read('example/package-lock.json');
const name = 'react-native-radar';
const sdk = lock.packages[`node_modules/${name}`];

assert.equal(pack.name, name);
assert.equal(sdk.version, pack.version, 'Update the example lockfile for the new SDK version');
assert.equal(sdk.resolved, 'file:..');
const files = new Set(pack.files.map(file => file.path));
for (const path of [
  'dist/index.js', 'dist/index.d.ts', 'dist/index.native.js', 'dist/index.web.js',
  'dist/ui/map.jsx', 'react-native.config.js', 'app.plugin.js', 'plugin/build/withRadar.js',
  'Radar.podspec', 'RadarSDKMotion.podspec', 'RadarSDKFraud.podspec', 'android/build.gradle',
]) {
  assert(files.has(path), `Missing from npm package: ${path}`);
}

const tarball = `file:../${pack.filename}`;
app.dependencies[name] = tarball;
lock.packages[''].dependencies[name] = tarball;
sdk.resolved = tarball;
sdk.integrity = pack.integrity;
writeFileSync('example/package.json', JSON.stringify(app, null, 2) + '\n');
writeFileSync('example/package-lock.json', JSON.stringify(lock, null, 2) + '\n');
