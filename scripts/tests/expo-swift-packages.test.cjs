const assert = require('node:assert/strict');
const { mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { test } = require('node:test');
const xcode = require('xcode');
const { withRadarIOS, usesSwiftPM } = require('../../plugin/build/withRadarIOS');

const PBXPROJ = `// !$*UTF8*$!
{
	archiveVersion = 1;
	classes = {
	};
	objectVersion = 54;
	objects = {
/* Begin PBXFrameworksBuildPhase section */
		A1 /* Frameworks */ = {
			isa = PBXFrameworksBuildPhase;
			buildActionMask = 2147483647;
			files = (
			);
			runOnlyForDeploymentPostprocessing = 0;
		};
/* End PBXFrameworksBuildPhase section */
/* Begin PBXNativeTarget section */
		A2 /* App */ = {
			isa = PBXNativeTarget;
			buildConfigurationList = A4;
			buildPhases = (
				A1 /* Frameworks */,
			);
			name = App;
			productName = App;
			productType = "com.apple.product-type.application";
		};
/* End PBXNativeTarget section */
/* Begin PBXProject section */
		A3 /* Project object */ = {
			isa = PBXProject;
			buildConfigurationList = A4;
			mainGroup = A5;
			targets = (
				A2 /* App */,
			);
		};
/* End PBXProject section */
/* Begin PBXGroup section */
		A5 = {
			isa = PBXGroup;
			children = (
			);
			sourceTree = "<group>";
		};
/* End PBXGroup section */
	};
	rootObject = A3 /* Project object */;
}
`;

const IOS = 'https://github.com/radarlabs/radar-sdk-ios-spm.git';
const FRAUD = 'https://github.com/radarlabs/radar-sdk-ios-fraud-spm.git';

const preview = { experiments: { swiftPackageManager: true } };
const optIn = { ios: { useCocoaPods: false } };

test('uses the SwiftPM opt-in for the installed Expo version', () => {
  assert.equal(usesSwiftPM(preview, 57), false);
  assert.equal(usesSwiftPM({}, 58), false);
  assert.equal(usesSwiftPM(optIn, 58), false);
  assert.equal(usesSwiftPM(preview, 58), true);
  assert.equal(usesSwiftPM(preview, 59), false);
  assert.equal(usesSwiftPM({ ...preview, ios: { useCocoaPods: true } }, 59), false);
  assert.equal(usesSwiftPM(optIn, 59), true);
});

function setup(t, version, args, config = preview) {
  const dir = mkdtempSync(join(tmpdir(), 'radar-ios-'));
  const expo = require('expo/package.json');
  const original = expo.version;
  t.after(() => {
    expo.version = original;
    rmSync(dir, { recursive: true, force: true });
  });
  expo.version = version;
  const { mods } = withRadarIOS({ ...config }, args);
  return { dir, mods: mods.ios, modRequest: { platform: 'ios', platformProjectRoot: dir } };
}

test('Expo 58 defaults to CocoaPods without the preview flag', (t) => {
  const args = { iosFraud: true };
  const { mods } = setup(t, '58.1.2', args, {});
  assert.equal(typeof mods.dangerous, 'function');
  assert.equal(mods.xcodeproj, undefined);
});

test('Expo 59 opts into SwiftPM using ios.useCocoaPods', (t) => {
  const { mods } = setup(t, '59.0.0-beta.1', { iosFraud: true }, optIn);
  assert.equal(typeof mods.xcodeproj, 'function');
  assert.equal(mods.dangerous, undefined);
});

for (const addRadarSDKMotion of [false, true]) {
  for (const iosFraud of [false, true]) {
    const args = { addRadarSDKMotion, iosFraud };
    const label = `Motion=${addRadarSDKMotion}, Fraud=${iosFraud}`;

    test(`CocoaPods adds only requested pods once for ${label}`, async (t) => {
      const { dir, mods, modRequest } = setup(t, '57.0.0', args);
      assert.equal(mods.xcodeproj, undefined);
      const file = join(dir, 'Podfile');
      writeFileSync(file, "target 'App' do\n  post_install do |installer|\n  end\nend\n");
      for (let i = 0; i < 2; i++) await mods.dangerous?.({ modRequest });
      const contents = readFileSync(file, 'utf8');
      assert.equal((contents.match(/pod 'RadarSDKMotion'/g) ?? []).length, Number(addRadarSDKMotion));
      assert.equal((contents.match(/pod 'RadarSDKFraud'/g) ?? []).length, Number(iosFraud));
      assert.equal((contents.match(/@generated react-native-radar fraud-link/g) ?? []).length, Number(iosFraud));
      assert.equal(contents.match(/post_install do/g).length, 1);
    });

    test(`SwiftPM links only requested app products once for ${label}`, async (t) => {
      const { dir, mods, modRequest } = setup(t, '58.1.2', args);
      assert.equal(mods.dangerous, undefined);
      const file = join(dir, 'project.pbxproj');
      writeFileSync(file, PBXPROJ);
      for (let i = 0; i < 2; i++) {
        const project = xcode.project(file).parseSync();
        await mods.xcodeproj?.({ modRequest, modResults: project });
        writeFileSync(file, project.writeSync());
      }

      const objects = xcode.project(file).parseSync().hash.project.objects;
      const target = objects.PBXNativeTarget.A2;
      const refs = objects.PBXProject.A3.packageReferences ?? [];
      const products = target.packageProductDependencies ?? [];
      const files = objects.PBXFrameworksBuildPhase.A1.files;
      const expected = [];
      if (addRadarSDKMotion) {
        const manifest = readFileSync(join(__dirname, '../../Package.swift'), 'utf8');
        const version = manifest.match(/exact: "(.*?)"/)[1];
        expected.push(['RadarSDKMotion', IOS, version]);
      }
      if (iosFraud) {
        const script = readFileSync(join(__dirname, '../download-xcframeworks.sh'), 'utf8');
        const version = script.match(/DEFAULT_FRAUD_VERSION="(.*?)"/)[1];
        expected.push(['RadarSDKFraud', FRAUD, version]);
      }
      assert.equal(refs.length, expected.length);
      assert.deepEqual(products.map(p => p.value), files.map(f => objects.PBXBuildFile[f.value].productRef));
      assert.deepEqual(products.map(({ value }) => {
        const product = objects.XCSwiftPackageProductDependency[value];
        assert.ok(refs.some(ref => ref.value === product.package));
        const ref = objects.XCRemoteSwiftPackageReference[product.package];
        assert.equal(ref.requirement.kind, 'exactVersion');
        assert.match(ref.requirement.version, /^\d+\.\d+\.\d+$/);
        return [product.productName, JSON.parse(ref.repositoryURL), ref.requirement.version];
      }), expected);
    });
  }
}

test('a repeated prebuild replaces old ranges and stale exact pins in place', async (t) => {
  const { dir, mods, modRequest } = setup(t, '58.1.2', { addRadarSDKMotion: true, iosFraud: true });
  const file = join(dir, 'project.pbxproj');
  writeFileSync(file, PBXPROJ);
  const project = xcode.project(file).parseSync();
  await mods.xcodeproj({ modRequest, modResults: project });
  const original = project.writeSync();
  const objects = project.hash.project.objects;
  const [core, fraud] = objects.PBXProject.A3.packageReferences.map(
    ({ value }) => objects.XCRemoteSwiftPackageReference[value]
  );
  core.requirement = { kind: 'upToNextMinorVersion', minimumVersion: '3.0.0' };
  fraud.requirement = { kind: 'exactVersion', version: '1.0.0' };
  await mods.xcodeproj({ modRequest, modResults: project });
  assert.equal(project.writeSync(), original);
});

function extensionFirstProject(file) {
  writeFileSync(file, PBXPROJ);
  const project = xcode.project(file).parseSync();
  const objects = project.hash.project.objects;
  objects.PBXProject.A3.targets.unshift({ value: 'E2', comment: 'Widget' });
  const widget = {
    isa: 'PBXNativeTarget',
    name: 'Widget',
    productType: '"com.apple.product-type.app-extension"',
    buildPhases: [{ value: 'E1', comment: 'Frameworks' }],
  };
  objects.PBXNativeTarget = { E2: widget, ...objects.PBXNativeTarget };
  objects.PBXFrameworksBuildPhase.E1 = { isa: 'PBXFrameworksBuildPhase', files: [] };
  objects.PBXFrameworksBuildPhase.E1_comment = 'Frameworks';
  return project;
}

test('SwiftPM links Motion and Fraud only to the app when an extension comes first', async t => {
  const { dir, mods, modRequest } = setup(t, '58.1.2', { addRadarSDKMotion: true, iosFraud: true });
  const file = join(dir, 'project.pbxproj');
  const project = extensionFirstProject(file);
  await mods.xcodeproj({ modRequest, modResults: project });
  writeFileSync(file, project.writeSync());
  const result = xcode.project(file).parseSync().hash.project.objects;
  assert.equal(result.PBXNativeTarget.E2.packageProductDependencies, undefined);
  assert.deepEqual(result.PBXFrameworksBuildPhase.E1.files, []);
  const products = result.PBXNativeTarget.A2.packageProductDependencies.map(p => p.value);
  assert.deepEqual(products.map(id => result.XCSwiftPackageProductDependency[id].productName),
    ['RadarSDKMotion', 'RadarSDKFraud']);
  assert.deepEqual(result.PBXFrameworksBuildPhase.A1.files.map(f => result.PBXBuildFile[f.value].productRef), products);
});

test('SwiftPM fails before editing a project without an application target', async t => {
  const { dir, mods, modRequest } = setup(t, '58.1.2', { iosFraud: true });
  const file = join(dir, 'project.pbxproj');
  writeFileSync(file, PBXPROJ.replace('product-type.application', 'product-type.app-extension'));
  const project = xcode.project(file).parseSync();
  const original = project.writeSync();
  await assert.rejects(mods.xcodeproj({ modRequest, modResults: project }), /application target/);
  assert.equal(project.writeSync(), original);
});

test('SwiftPM never falls back to an extension Frameworks phase when the app has none', async t => {
  const { dir, mods, modRequest } = setup(t, '58.1.2', { addRadarSDKMotion: true });
  const project = extensionFirstProject(join(dir, 'project.pbxproj'));
  project.hash.project.objects.PBXNativeTarget.A2.buildPhases = [];
  const original = project.writeSync();
  await assert.rejects(mods.xcodeproj({ modRequest, modResults: project }), /Frameworks build phase/);
  assert.equal(project.writeSync(), original);
});
