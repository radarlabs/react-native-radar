import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { simctl, verifyResult, withCleanup } from '../run-ios-smoke.mjs';

function resultFile(t) {
  const dir = mkdtempSync(join(tmpdir(), 'radar-smoke-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return join(dir, 'radar-smoke.json');
}

test('waits for a result containing the exact native SDK version', async t => {
  const file = resultFile(t);
  const pending = verifyResult(file, '4.2.0', 2000);
  writeFileSync(file, JSON.stringify({ nativeSdkVersion: '4.2.0' }));
  await pending;
});

test('fails when the app never writes a result', async t => {
  await assert.rejects(verifyResult(resultFile(t), '4.2.0', 0), /No smoke test result/);
});

for (const [label, contents, error] of [
  ['wrong patch version', '{"nativeSdkVersion":"4.2.1"}', /expected 4\.2\.0, received "4\.2\.1"/],
  ['missing version', '{}', /received undefined/],
  ['null version', '{"nativeSdkVersion":null}', /received null/],
  ['native exception', '{"error":"RNRadar not found"}', /RNRadar not found/],
  ['invalid JSON', '{', SyntaxError],
]) {
  test(`rejects a smoke test result with ${label}`, async t => {
    const file = resultFile(t);
    writeFileSync(file, contents);
    await assert.rejects(verifyResult(file, '4.2.0'), error);
  });
}

test('reports both failures and rethrows the original simulator error', async t => {
  const original = new Error('install timed out');
  const cleanup = new Error('delete timed out');
  const errors = t.mock.method(console, 'error', () => {});
  await assert.rejects(withCleanup(
    async () => { throw original; },
    () => { throw cleanup; },
  ), error => error === original);
  assert.deepEqual(errors.mock.calls[0].arguments, ['Cleanup also failed', cleanup]);
});

test('cleanup failure alone still fails the smoke test', async () => {
  await assert.rejects(withCleanup(
    () => {},
    () => { throw new Error('delete failed'); },
  ), /delete failed/);
});

test('runs cleanup once on both success and synchronous failure', async t => {
  const cleanup = t.mock.fn();
  await withCleanup(() => {}, cleanup);
  assert.equal(cleanup.mock.callCount(), 1);
  await assert.rejects(withCleanup(() => { throw new Error('install failed'); }, cleanup), /install failed/);
  assert.equal(cleanup.mock.callCount(), 2);
});

test('logs simulator commands and durations without changing their output or exit status', t => {
  const dir = mkdtempSync(join(tmpdir(), 'radar-simctl-test-'));
  const path = process.env.PATH;
  t.after(() => {
    process.env.PATH = path;
    rmSync(dir, { recursive: true, force: true });
  });
  writeFileSync(join(dir, 'xcrun'), `#!/bin/sh
    if [ "$*" = "simctl create test" ]; then echo "device-id"; else exit 17; fi
  `, { mode: 0o755 });
  process.env.PATH = dir;
  const logs = t.mock.method(console, 'log', () => {});
  const errors = t.mock.method(console, 'error', () => {});
  assert.equal(simctl('create', 'test'), 'device-id');
  assert.throws(() => simctl('install'), { status: 17 });
  assert.equal(logs.mock.calls[0].arguments[0], 'Starting simctl create');
  assert.match(logs.mock.calls[1].arguments[0], /^simctl create completed in \d+ ms$/);
  assert.equal(logs.mock.calls[2].arguments[0], 'Starting simctl install');
  assert.match(errors.mock.calls[0].arguments[0], /^simctl install failed after \d+ ms$/);
});
