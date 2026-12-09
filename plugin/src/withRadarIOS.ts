const {
  withInfoPlist,
  withXcodeProject,
  withAppDelegate,
  WarningAggregator,
} = require("expo/config-plugins");
import type { RadarPluginProps } from "./types";
const fs = require('fs');
const path = require('path');

const NATIVE_SETUP_SENTINEL = "@generated react-native-radar nativeSetup";

function buildObjcSnippet(args: RadarPluginProps, indent: string = "  "): string {
  const lines: string[] = [
    `${indent}// ${NATIVE_SETUP_SENTINEL}`,
    `${indent}RadarInitializeOptions *radarInitializeOptions = [[RadarInitializeOptions alloc] init];`,
  ];
  if (args.iosAutoHandleNotificationDeepLinks) {
    lines.push(`${indent}radarInitializeOptions.autoHandleNotificationDeepLinks = YES;`);
  }
  if (args.iosAutoLogNotificationConversions) {
    lines.push(`${indent}radarInitializeOptions.autoLogNotificationConversions = YES;`);
  }
  lines.push(`${indent}[Radar nativeSetup:radarInitializeOptions];`);
  return lines.join("\n");
}

function buildSwiftSnippet(args: RadarPluginProps, indent: string = "    "): string {
  const lines: string[] = [
    `${indent}// ${NATIVE_SETUP_SENTINEL}`,
    `${indent}let radarInitializeOptions = RadarInitializeOptions()`,
  ];
  if (args.iosAutoHandleNotificationDeepLinks) {
    lines.push(`${indent}radarInitializeOptions.autoHandleNotificationDeepLinks = true`);
  }
  if (args.iosAutoLogNotificationConversions) {
    lines.push(`${indent}radarInitializeOptions.autoLogNotificationConversions = true`);
  }
  lines.push(`${indent}Radar.nativeSetup(radarInitializeOptions)`);
  return lines.join("\n");
}

function withRadarAppDelegate(config: any, args: RadarPluginProps) {
  const enabled =
    args.iosAutoHandleNotificationDeepLinks ||
    args.iosAutoLogNotificationConversions;
  if (!enabled) return config;

  return withAppDelegate(config, (config: any) => {
    let contents: string = config.modResults.contents;

    if (contents.includes(NATIVE_SETUP_SENTINEL)) {
      return config;
    }

    const language: string = config.modResults.language; // 'objc' | 'objcpp' | 'swift'

    if (language === "objc" || language === "objcpp") {
      if (!contents.includes("RadarSDK/RadarSDK.h")) {
        contents = contents.replace(
          /(#import\s+"AppDelegate\.h")/,
          `$1\n#import <RadarSDK/RadarSDK.h>`
        );
      }

      const anchorRegex =
        /^([ \t]*)(return\s+|BOOL\s+\w+\s*=\s*)?\[super\s+application:application\s+didFinishLaunchingWithOptions:launchOptions\]\s*;/m;
      
      const match = contents.match(anchorRegex);
      if (!match) {
        WarningAggregator.addWarningIOS(
          "react-native-radar",
          "Could not find didFinishLaunchingWithOptions super call in AppDelegate; skipping nativeSetup injection."
        );
        
        return config;
      }
      
      contents = contents.replace(
        anchorRegex,
        `${buildObjcSnippet(args, match[1])}\n${match[0]}`
      );

    } else if (language === "swift") {
      if (!/^import RadarSDK\b/m.test(contents)) {
        contents = contents.replace(
          /(import Expo\b.*)/,
          `$1\nimport RadarSDK`
        );
      }
      const anchorRegex =
        /^([ \t]*)(return\s+)?super\.application\(application,\s*didFinishLaunchingWithOptions:\s*launchOptions\)/m;
      
      const match = contents.match(anchorRegex);
      if (!match) {
        WarningAggregator.addWarningIOS(
          "react-native-radar",
          "Could not find didFinishLaunchingWithOptions super call in AppDelegate.swift; skipping nativeSetup injection."
        );

        return config;
      }
      contents = contents.replace(
        anchorRegex,
        `${buildSwiftSnippet(args, match[1])}\n${match[0]}`
      );
    } else {
      WarningAggregator.addWarningIOS(
        "react-native-radar",
        `Unsupported AppDelegate language "${language}"; skipping Radar nativeSetup injection.`
      );
      return config;
    }

    config.modResults.contents = contents;
    return config;
  });
}

// scripts/native-sdk-sync.mjs updates this pin.
const IOS_FRAUD_VERSION = "1.6.0";

// RadarSDKMotion must match the RadarSDK version that Package.swift pins.
function iosSdkVersion(): string {
  const source = fs.readFileSync(path.join(__dirname, "../../Package.swift"), "utf8");
  const match = /radar-sdk-ios-spm\.git", \.upToNextMinor\(from: "([^"]+)"\)/.exec(source);
  if (!match) throw new Error("react-native-radar: could not read the RadarSDK version from Package.swift");
  return match[1]!;
}

// The React Native autolinker links only the ReactNativeRadar product, so the
// optional SDKs are Swift packages of the app target.
export function addSwiftPackageProduct(project: any, repositoryURL: string, version: string, productName: string) {
  const objects = project.hash.project.objects;
  const section = (isa: string) => (objects[isa] = objects[isa] ?? {});
  const entries = (isa: string) =>
    Object.entries(section(isa)).filter(([key]) => !key.endsWith("_comment")) as [string, any][];

  if (entries("XCSwiftPackageProductDependency").some(([, dep]) => dep.productName === productName)) {
    return;
  }

  let packageRef: string | undefined = entries("XCRemoteSwiftPackageReference").find(
    ([, ref]) => ref.repositoryURL === `"${repositoryURL}"`
  )?.[0];
  if (!packageRef) {
    packageRef = project.generateUuid() as string;
    const name = path.basename(repositoryURL, ".git");
    section("XCRemoteSwiftPackageReference")[packageRef] = {
      isa: "XCRemoteSwiftPackageReference",
      repositoryURL: `"${repositoryURL}"`,
      requirement: { kind: "upToNextMinorVersion", minimumVersion: version },
    };
    section("XCRemoteSwiftPackageReference")[`${packageRef}_comment`] = `XCRemoteSwiftPackageReference "${name}"`;
    const projectObject = project.getFirstProject().firstProject;
    projectObject.packageReferences = projectObject.packageReferences ?? [];
    projectObject.packageReferences.push({ value: packageRef, comment: `XCRemoteSwiftPackageReference "${name}"` });
  }

  const productRef = project.generateUuid();
  section("XCSwiftPackageProductDependency")[productRef] = {
    isa: "XCSwiftPackageProductDependency",
    package: packageRef,
    productName,
  };
  section("XCSwiftPackageProductDependency")[`${productRef}_comment`] = productName;

  const buildFile = project.generateUuid();
  section("PBXBuildFile")[buildFile] = { isa: "PBXBuildFile", productRef, productRef_comment: productName };
  section("PBXBuildFile")[`${buildFile}_comment`] = `${productName} in Frameworks`;

  const target = project.getFirstTarget().firstTarget;
  target.packageProductDependencies = target.packageProductDependencies ?? [];
  target.packageProductDependencies.push({ value: productRef, comment: productName });
  const frameworksPhase = project.pbxFrameworksBuildPhaseObj(project.getFirstTarget().uuid);
  frameworksPhase.files.push({ value: buildFile, comment: `${productName} in Frameworks` });
}

export const withRadarIOS = (config: any, args: RadarPluginProps) => {
  config = withInfoPlist(config, (config: { modResults: { NSLocationWhenInUseUsageDescription: string; NSLocationAlwaysAndWhenInUseUsageDescription: string; UIBackgroundModes: string[]; NSAppTransportSecurity: { NSAllowsArbitraryLoads: boolean; NSPinnedDomains: { "api-verified.radar.io": { NSIncludesSubdomains: boolean; NSPinnedLeafIdentities: { "SPKI-SHA256-BASE64": string; }[]; }; }; }; NSMotionUsageDescription: string; }; }) => {
    config.modResults.NSLocationWhenInUseUsageDescription =
      args.iosNSLocationWhenInUseUsageDescription ??
      "This app uses the location service to provide location-based services.";
    if (args.iosNSLocationAlwaysAndWhenInUseUsageDescription) {
      config.modResults.NSLocationAlwaysAndWhenInUseUsageDescription =
        args.iosNSLocationAlwaysAndWhenInUseUsageDescription; 
    }
    if (args.iosBackgroundMode) {
      config.modResults.UIBackgroundModes = Array.from(new Set([
        ...(config.modResults.UIBackgroundModes ?? []),
        "location",
        "fetch",
      ]));
    }
    if (args.iosFraud) {
      config.modResults.NSAppTransportSecurity = {
        NSAllowsArbitraryLoads: false,
        NSPinnedDomains: {
          "api-verified.radar.io": {
            NSIncludesSubdomains: true,
            NSPinnedLeafIdentities: [
              {
                "SPKI-SHA256-BASE64":
                  "15ktYXSSU2llpy7YyCgeqUKDBkjcimK/weUcec960sI=",
              },
              {
                "SPKI-SHA256-BASE64":
                  "15ktYXSSU2llpy7YyCgeqUKDBkjcimK/weUcec960sI=",
              },
            ],
          },
        },
      };
    }
    if (args.addRadarSDKMotion) {
      config.modResults.NSMotionUsageDescription =
        args.iosNSMotionUsageDescription ??
        "This app uses the motion service to provide motion-based services.";
    }

    return config;
  });

  config = withRadarAppDelegate(config, args);
  
  if (args.addRadarSDKMotion || args.iosFraud) {
    config = withXcodeProject(config, (config: any) => {
      if (args.addRadarSDKMotion) {
        addSwiftPackageProduct(
          config.modResults,
          "https://github.com/radarlabs/radar-sdk-ios-spm.git",
          iosSdkVersion(),
          "RadarSDKMotion"
        );
      }
      if (args.iosFraud) {
        addSwiftPackageProduct(
          config.modResults,
          "https://github.com/radarlabs/radar-sdk-ios-fraud-spm.git",
          IOS_FRAUD_VERSION,
          "RadarSDKFraud"
        );
      }
      return config;
    });
  }

  return config;
};
