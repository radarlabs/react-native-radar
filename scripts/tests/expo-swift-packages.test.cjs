const assert = require('node:assert/strict');
const { mkdtempSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { test } = require('node:test');
const xcode = require('xcode');
const { addSwiftPackageProduct } = require('../../plugin/build/withRadarIOS');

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

test('adds the Motion and Fraud Swift packages to the app target once', () => {
  const dir = mkdtempSync(join(tmpdir(), 'radar-swift-packages-'));
  try {
    const file = join(dir, 'project.pbxproj');
    writeFileSync(file, PBXPROJ);
    const project = xcode.project(file).parseSync();
    addSwiftPackageProduct(project, IOS, '4.1.0', 'RadarSDKMotion');
    addSwiftPackageProduct(project, FRAUD, '1.6.0', 'RadarSDKFraud');
    addSwiftPackageProduct(project, IOS, '4.1.0', 'RadarSDKMotion');

    writeFileSync(file, project.writeSync());
    const objects = xcode.project(file).parseSync().hash.project.objects;
    const values = (isa) =>
      Object.entries(objects[isa] ?? {}).filter(([key]) => !key.endsWith('_comment'));

    const refs = values('XCRemoteSwiftPackageReference');
    assert.deepEqual(
      refs.map(([, ref]) => [ref.repositoryURL, ref.requirement.minimumVersion]),
      [[`"${IOS}"`, '4.1.0'], [`"${FRAUD}"`, '1.6.0']]
    );
    assert.deepEqual(objects.PBXProject.A3.packageReferences.map((r) => r.value), refs.map(([key]) => key));

    const products = values('XCSwiftPackageProductDependency');
    assert.deepEqual(products.map(([, p]) => p.productName), ['RadarSDKMotion', 'RadarSDKFraud']);
    assert.deepEqual(objects.PBXNativeTarget.A2.packageProductDependencies.map((p) => p.value), products.map(([key]) => key));
    assert.deepEqual(
      objects.PBXFrameworksBuildPhase.A1.files.map((f) => objects.PBXBuildFile[f.value].productRef),
      products.map(([key]) => key)
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
