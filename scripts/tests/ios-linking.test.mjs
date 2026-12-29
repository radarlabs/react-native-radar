import assert from 'node:assert/strict';
import test from 'node:test';
import { checkIosLinking } from '../check-ios-linking.mjs';

function check(mode, { missingClass, unlinked, notEmbedded, debug = true } = {}) {
  const binary = debug ? 'Example.debug.dylib' : 'Example';
  const classes = ['RNRadar'];
  const frameworks = ['RadarSDKFraud'];
  if (mode === 'cocoapods') classes.push('Radar', 'RadarSDKMotion');
  else frameworks.push('RadarSDK', 'RadarSDKMotion');
  const embedded = new Set(frameworks.filter(name => name !== notEmbedded)
    .map(name => `Example.app/Frameworks/${name}.framework/${name}`));
  if (debug) embedded.add('Example.app/Example.debug.dylib');
  function inspect(command, args) {
    assert.equal(command, 'xcrun');
    assert.equal(args.at(-1), `Example.app/${binary}`);
    assert.deepEqual(args.slice(1, 3), ['-arch', 'arm64']);
    if (args[0] === 'nm') {
      assert.equal(args[3], '-gUj');
      return classes.filter(name => name !== missingClass)
        .map(name => `_OBJC_CLASS_$_${name}`).join('\n');
    }
    assert.equal(args[0], 'otool');
    assert.equal(args[3], '-L');
    return frameworks.filter(name => name !== unlinked)
      .map(name => `\t@rpath/${name}.framework/${name} (compatibility version 1.0.0)`).join('\n');
  }
  checkIosLinking(mode, 'Example.app', inspect, path => embedded.has(path));
}

test('rejects an unknown integration', () => {
  assert.throws(() => check('unknown'), /Expected cocoapods or swiftpm/);
});

for (const mode of ['swiftpm', 'cocoapods']) {
  test(`${mode} checks the debug dylib or the executable`, () => {
    check(mode);
    check(mode, { debug: false });
  });
  const classes = mode === 'swiftpm' ? ['RNRadar'] : ['RNRadar', 'Radar', 'RadarSDKMotion'];
  for (const name of classes) {
    test(`${mode} rejects missing ${name}`, () => {
      assert.throws(() => check(mode, { missingClass: name }), new RegExp(`missing the ${name} class`));
    });
  }
  const frameworks = mode === 'swiftpm' ? ['RadarSDK', 'RadarSDKMotion', 'RadarSDKFraud'] : ['RadarSDKFraud'];
  for (const name of frameworks) {
    test(`${mode} requires ${name} to be both linked and embedded`, () => {
      assert.throws(() => check(mode, { unlinked: name }), new RegExp(`does not link ${name}`));
      assert.throws(() => check(mode, { notEmbedded: name }), new RegExp(`does not embed ${name}`));
    });
  }
}
