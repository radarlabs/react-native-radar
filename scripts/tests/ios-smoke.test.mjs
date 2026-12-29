import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { verifyResult } from '../run-ios-smoke.mjs';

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
