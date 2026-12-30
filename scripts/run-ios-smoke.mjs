import { execFileSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { pinnedIosVersion } from './native-sdk-sync.mjs';

export function simctl(command, ...args) {
  const start = Date.now();
  console.log(`Starting simctl ${command}`);
  try {
    const output = execFileSync('xcrun', ['simctl', command, ...args], { encoding: 'utf8', timeout: 120_000 });
    console.log(`simctl ${command} completed in ${Date.now() - start} ms`);
    return output.trim();
  } catch (error) {
    console.error(`simctl ${command} failed after ${Date.now() - start} ms`, error.message);
    throw error;
  }
}

// A second failure during cleanup must not replace the original failure.
export async function withCleanup(task, cleanup) {
  let failed = false;
  try {
    await task();
  } catch (error) {
    failed = true;
    throw error;
  } finally {
    try {
      cleanup();
    } catch (error) {
      if (!failed) throw error;
      console.error('Cleanup also failed', error);
    }
  }
}

export async function verifyResult(file, expected, timeoutMs = 45_000) {
  const deadline = Date.now() + timeoutMs;
  while (!existsSync(file)) {
    if (Date.now() >= deadline) throw new Error(`No smoke test result within ${timeoutMs} ms`);
    await sleep(250);
  }
  const result = JSON.parse(readFileSync(file, 'utf8'));
  if (result.error) throw new Error(`Radar.nativeSdkVersion() failed: ${result.error}`);
  if (result.nativeSdkVersion !== expected) {
    throw new Error(`Radar.nativeSdkVersion() expected ${expected}, received ${JSON.stringify(result.nativeSdkVersion)}`);
  }
}

async function run(example, source) {
  const bundleId = execFileSync('plutil', [
    '-extract', 'CFBundleIdentifier', 'raw', join(source, 'Info.plist'),
  ], { encoding: 'utf8' }).trim();
  const expected = pinnedIosVersion(join(example, 'node_modules/react-native-radar'));

  // Debug builds prefer Metro over main.jsbundle. Never launch a developer's demo by mistake.
  const response = await fetch('http://localhost:8081/status', { signal: AbortSignal.timeout(2000) })
    .catch(() => null);
  if (response) throw new Error('Stop the local Metro server on port 8081 before running the smoke test.');

  const temp = mkdtempSync(join(tmpdir(), 'radar-smoke-'));
  await withCleanup(async () => {
    const app = join(temp, 'Example.app');
    cpSync(source, app, { recursive: true, verbatimSymlinks: true });
    // Resolve imports from this example's locked dependencies and packed SDK.
    const entry = mkdtempSync(join(example, 'radar-smoke-'));
    await withCleanup(() => {
      copyFileSync(new URL('./tests/ios-smoke.js', import.meta.url), join(entry, 'index.js'));
      execFileSync('node_modules/.bin/expo', [
        'export:embed', '--platform', 'ios', '--entry-file', join(entry, 'index.js'),
        '--dev', 'false', '--max-workers', '2', '--bundle-output', join(app, 'main.jsbundle'),
        '--assets-dest', app,
      ], { cwd: example, stdio: 'inherit', timeout: 120_000 });
    }, () => rmSync(entry, { recursive: true, force: true }));

    const device = simctl('create', 'Radar smoke test', 'iPhone 17 Pro');
    await withCleanup(async () => {
      console.log(`Booting ${device} for ${bundleId}`);
      simctl('bootstatus', device, '-b');
      simctl('install', device, app);
      const data = simctl('get_app_container', device, bundleId, 'data');
      const result = join(data, 'Documents', 'radar-smoke.json');
      const stderr = join(temp, 'stderr.log');
      console.log(simctl('launch', `--stderr=${stderr}`, device, bundleId));
      try {
        await verifyResult(result, expected);
      } catch (error) {
        if (existsSync(stderr)) console.error(readFileSync(stderr, 'utf8').slice(-4000));
        throw error;
      }
      console.log(`PASS Radar.nativeSdkVersion() returned ${expected}`);
    }, () => simctl('delete', device));
  }, () => rmSync(temp, { recursive: true, force: true }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , example, app] = process.argv;
  if (!example || !app) throw new Error('Usage: node scripts/run-ios-smoke.mjs <example-dir> <app-path>');
  await run(resolve(example), resolve(app));
}
