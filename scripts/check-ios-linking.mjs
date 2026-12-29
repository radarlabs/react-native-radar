import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// Xcode puts app code in the debug dylib by default. Some configurations
// link it directly into the executable instead.
export function checkIosLinking(integration, app, run = execFileSync, exists = existsSync) {
  if (!['cocoapods', 'swiftpm'].includes(integration)) {
    throw new Error('Expected cocoapods or swiftpm');
  }
  const debug = join(app, 'Example.debug.dylib');
  const binary = exists(debug) ? debug : join(app, 'Example');
  const inspect = (...args) => run('xcrun', [...args, binary], {
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  });

  // Only count defined symbols. An unresolved reference isn't a linked class.
  const symbols = new Set(inspect('nm', '-arch', 'arm64', '-gUj').split(/\r?\n/));
  const classes = ['RNRadar'];
  const frameworks = ['RadarSDKFraud'];
  if (integration === 'cocoapods') {
    classes.push('Radar', 'RadarSDKMotion');
  } else {
    frameworks.push('RadarSDK', 'RadarSDKMotion');
  }
  for (const name of classes) {
    if (!symbols.has(`_OBJC_CLASS_$_${name}`)) {
      throw new Error(`${binary} is missing the ${name} class`);
    }
  }

  // A framework copied into the app can still be dropped by the linker.
  const links = new Set(inspect('otool', '-arch', 'arm64', '-L')
    .split(/\r?\n/).map(line => line.trim().split(/\s+/)[0]));
  for (const name of frameworks) {
    const path = `${name}.framework/${name}`;
    if (!links.has(`@rpath/${path}`)) throw new Error(`${binary} does not link ${name}`);
    if (!exists(join(app, 'Frameworks', path))) throw new Error(`${app} does not embed ${name}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  checkIosLinking(process.argv[2], process.argv[3]);
  console.log('Verified the React Native Radar bridge, Core, Motion and Fraud.');
}
