# Migration guides

## iOS CocoaPods and SwiftPM

**Switching to Swift Package Manager (SwiftPM) is optional.** If your app uses CocoaPods, keep your existing Radar configuration and rebuild as usual. Neither integration requires changes to the Radar JavaScript or TypeScript API. Android setup is unchanged.

Install or update `react-native-radar` in your app before following the steps below. React Native autolinks Radar Core. Use one integration for Radar and its optional modules. Before switching, check that your other React Native dependencies support SwiftPM.

### Expo apps that generate the iOS project

Choose the setting for your Expo SDK in `app.json`. These settings control the entire iOS project.

| Expo SDK | Keep CocoaPods | Enable SwiftPM |
| --- | --- | --- |
| 57 or earlier | No change | Upgrade to SDK 58 or later first. |
| 58 | Leave `expo.experiments.swiftPackageManager` off. | Set `expo.experiments.swiftPackageManager` to `true`. |
| 59 or later | Set `expo.ios.useCocoaPods` to `true`. | Set `expo.ios.useCocoaPods` to `false`. The SDK 58 flag no longer selects SwiftPM. |

Add or update the `react-native-radar` entry in `expo.plugins`. Enable only the optional modules you use. For example, this Expo SDK 58 configuration enables SwiftPM, Fraud for `Radar.trackVerified()`, and Motion.

```json
{
  "expo": {
    "experiments": { "swiftPackageManager": true },
    "plugins": [
      ["react-native-radar", { "iosFraud": true, "addRadarSDKMotion": true }]
    ]
  }
}
```

Merge these settings into your app config. When switching to SwiftPM, remove the CocoaPods-only `ios.useFrameworks` setting from `expo-build-properties` if present. The Radar plugin adds the requested pods or Swift package products for you.

**Save any native edits first.** [Expo's clean prebuild](https://docs.expo.dev/workflow/continuous-native-generation#clean) deletes and regenerates the iOS directory. Move customizations into config plugins before regenerating. If you maintain the iOS project by hand, use the bare app instructions instead.

```sh
npx expo prebuild --platform ios --clean
npx expo run:ios
```

On Expo SDK 58, omit `--no-install` so prebuild runs React Native's SwiftPM setup. When using SwiftPM, skip `pod install`.

### Bare React Native apps using CocoaPods

Use React Native 0.80 or later. For Core alone, no extra Radar pods are needed. To enable optional modules, add only the lines you need inside your app target in `ios/Podfile`.

```ruby
pod 'RadarSDKFraud', :path => '../node_modules/react-native-radar'
pod 'RadarSDKMotion', :path => '../node_modules/react-native-radar'
```

Run `pod install` from `ios/` and rebuild the app using the Xcode workspace.

### Bare React Native apps using SwiftPM

Use React Native 0.88 or later.

1. If you already use SwiftPM, run `npx react-native spm update` from the app root. If you are switching from CocoaPods, commit or stash native edits, remove any explicit `RadarSDKMotion` and `RadarSDKFraud` pods, then run `npx react-native spm add --deintegrate` instead. This [converts the entire React Native project](https://reactnative.dev/blog/2026/12/09/react-native-0.89#swift-package-manager-default-for-new-projects) to SwiftPM.
2. Open the app's `.xcodeproj` in Xcode. React Native links `ReactNativeRadar` and resolves `RadarSDK` automatically. For Core alone, rebuild the app now.
3. For each optional module, choose **File → Add Package Dependencies** in Xcode. Select **Exact Version** and add the product to your app target.

| Feature | Package URL | Product | Example exact version |
| --- | --- | --- | --- |
| Motion | `https://github.com/radarlabs/radar-sdk-ios-spm.git` | `RadarSDKMotion` | `4.2.0` |
| Fraud for `Radar.trackVerified()` | `https://github.com/radarlabs/radar-sdk-ios-fraud-spm.git` | `RadarSDKFraud` | `1.6.0` |

Check the versions in your installed `react-native-radar` package at setup and on every upgrade. Motion must match the `radar-sdk-ios-spm` pin in `node_modules/react-native-radar/Package.swift`. Fraud must match `IOS_FRAUD_VERSION` in `node_modules/react-native-radar/plugin/build/withRadarIOS.js`. Update any manually added products to those exact versions and rebuild.

### Checking a bare app

For either bare integration, add `NSMotionUsageDescription` to your app's `Info.plist` if you use Motion. If `Radar.trackVerified()` returns `ERROR_PLUGIN` with a missing Fraud module message, check that `RadarSDKFraud` is linked to the app target and rebuild.

## 4.39.x to 4.42.0

4.42.0 updates the Radar iOS SDK to `4.1.0` and the Radar Android SDK to `5.1.0`. These native versions have breaking changes. For more details, see the native migration guides:

- iOS: [3.46.x to 4.0.0](https://github.com/radarlabs/radar-sdk-ios/blob/4.1.0/MIGRATION.md#346x-to-400) and [4.0.x to 4.1.0](https://github.com/radarlabs/radar-sdk-ios/blob/4.1.0/MIGRATION.md#40x-to-410)
- Android: [4.3.x to 5.0.0](https://github.com/radarlabs/radar-sdk-android/blob/5.1.0/MIGRATION.md#43x-to-500) and [5.0.x to 5.1.0](https://github.com/radarlabs/radar-sdk-android/blob/5.1.0/MIGRATION.md#50x-to-510)

### Breaking: `trackVerifiedAutoFailover` is removed

- Remove `trackVerifiedAutoFailover` from your `Radar.initialize()` options. TypeScript code that sets it no longer compiles.
- `Radar.trackVerified()` now always retries against a backup host, `api-verified.radar.com`, when the primary host does not return a response. A value of `false` that an older version saved does not turn off failover.
- If your app limits which hosts it can reach or pins certificates, allow this host.

### Breaking: verified and reveal risk token fields are optional

Radar projects select a response format for `Radar.trackVerified()`, `Radar.startTrackingVerified()`, and `Radar.revealRisk()`. The new `format` field tells which format the server sent:

| Format | Response | Backend handling |
| --- | --- | --- |
| `"jws"` | The full plaintext response, with a signed token when signing is configured | Keep your current integration, and verify signed tokens on your backend |
| `"jwe"` | An encrypted token and clear response metadata | Decrypt and verify the token on your backend |
| `"id"` | The evaluation `_id` only | Get the result on your backend with a secret API key |

TypeScript changes:

- `RadarVerifiedLocationToken.user`, `events`, `token`, `expiresAt`, `expiresIn`, and `passed` are now optional.
- `RadarRevealRiskToken.risk`, `network`, and `device` are now optional.
- `RadarRevealRiskToken.id` is removed. Use `RadarRevealRiskToken._id`. The `id` field was always `undefined`.
- `RadarVerifiedLocationToken._id` is new.
- `RadarEvent.actualCreatedAt` is now optional. Conversion events can leave it out.

For `"jwe"` and `"id"` responses, `user`, `events`, `risk`, `network`, and `device` are `undefined`. For `"id"` responses, `token`, `expiresAt`, `expiresIn`, and `passed` are also `undefined`.

Send the available `token` and `_id` to your backend, and make authorization decisions there. Do not use `passed` on the device as an authorization decision without backend verification.

```ts
// 4.39.x
const { token } = await Radar.trackVerified();
if (token.passed) {
  await sendToBackend(token.token);
}

// 4.42.0
const { token } = await Radar.trackVerified();
await sendToBackend({ token: token?.token, _id: token?._id });
```

### Breaking: `Radar.startTrackingVerified()` does not support ID responses

`Radar.startTrackingVerified()` supports `"jws"` and `"jwe"` responses only. If the server sends an `"id"` response while verified tracking is on, the SDK stops tracking and reports `ERROR_BAD_REQUEST` through `Radar.onError()`. A `Radar.trackVerified()` call that you make while verified tracking is on also gets `ERROR_BAD_REQUEST`. When verified tracking is off, `Radar.trackVerified()` and `Radar.revealRisk()` support `"id"` responses.

### Android Fraud SDK

The Expo plugin now adds `io.radar:sdk-fraud:1.3.1`. If your `android/app/build.gradle` has `io.radar:sdk-fraud:1.3.0`, change it to `1.3.1`, or run `npx expo prebuild --clean`.

## 3.x to <4.0>

### Breaking: Minimum dependency versions raised

| Dependency | Previous | New |
|---|---|---|
| `react` | `>= 16.8.6` | `>= 19.1.0` |
| `react-native` | `>= 0.60.0` | `>= 0.80.0` |
| `@maplibre/maplibre-react-native` | `>= 10.2.1` | `^11.0.0` |

### Recommended: `react-native-safe-area-context`

- `react-native-safe-area-context` `^5.6.2` is now an optional peer dependency. If installed, the `RadarAutocomplete` component will use it automatically. If not installed, it falls back to the deprecated `SafeAreaView` from `react-native`.

### Steps to upgrade

1. Upgrade React and React Native:
```bash
npm install react@^19.1.0 react-native@^0.80.0
```

2. Upgrade MapLibre React Native:
```bash
npm install @maplibre/maplibre-react-native@^11.0.0
```

3. (Recommended) Install `react-native-safe-area-context` if not already present:
```bash
npm install react-native-safe-area-context@^5.6.2
```

### New: `mapRef` option

You can now pass a ref to the underlying MapLibre Map component via `mapOptions.mapRef` to access imperative map methods like `getCenter()`, `getZoom()`, `getBounds()`, etc.

```tsx
import { useRef } from 'react';
import type { MapRef } from '@maplibre/maplibre-react-native';

const mapRef = useRef<MapRef>(null);
<RadarMap mapOptions={{ mapRef }} />
```

### Breaking: `Radar.trackVerified()` now requires opting in to the fraud module 

**iOS with CocoaPods**

For SwiftPM, follow [iOS CocoaPods and SwiftPM](#ios-cocoapods-and-swiftpm) above.

In 3.x, the iOS Radar SDK shipped attestation/fraud detection inline within the main `RadarSDK`. In 4.x, `react-native-radar` vendors `RadarSDK.xcframework` and `RadarSDKMotion.xcframework` directly, and fraud detection lives in a separate `RadarSDKFraud.xcframework` that you must opt into. If you call `Radar.trackVerified()` without opting in, it will reject with `ERROR_PLUGIN`.

**Expo users**: set `iosFraud: true` in your `react-native-radar` config plugin, then re-run prebuild and pod install:

```bash
npx expo prebuild --clean
cd ios && pod install
```

This also configures SSL pinning to `api-verified.radar.io` in `Info.plist` (existing behavior in 3.x).

**Bare React Native users**: add the following to your `ios/Podfile` inside the target block, then run `pod install`:

```ruby
pod 'RadarSDKFraud', :path => '../node_modules/react-native-radar'
```

**Android** 

set `androidFraud: true` in your `react-native-radar` config plugin, then re-run prebuild and a clean Android build:
```bash
npx expo prebuild --clean
```
This adds `io.radar:sdk-fraud` (and `com.google.android.play:integrity`) to your `android/app/build.gradle`, plus `network_security_config.xml` for SSL pinning.
**Bare React Native users**: add the following to your `android/app/build.gradle` `dependencies` block:
```groovy
implementation "io.radar:sdk-fraud:1.1.0"
implementation "com.google.android.play:integrity:1.2.0"
```

## 3.20.x to 3.21.x

- `Radar.on()` and `Radar.off()` calls are deprecated, the new interfaces are
```
  onLocationUpdate: (callback: RadarLocationUpdateCallback) => void;
  clearLocationUpdate: () => void;
  onClientLocationUpdate: (callback: RadarClientLocationUpdateCallback) => void;
  clearClientLocationUpdate: () => void;
  onError: (callback: RadarErrorCallback) => void;
  clearError: () => void;
  onLog: (callback: RadarLogUpdateCallback) => void;
  clearLog: () => void;
  onEventUpdate: (callback: RadarEventUpdateCallback) => void;
  clearEventUpdate: () => void;
  onTokenUpdate: (callback: RadarTokenUpdateCallback) => void;
  clearTokenUpdate: () => void;
```

## 3.9.x to 3.10.0

- Web support is no longer included in default export and is now a separate export `RadarRNWeb`. Call `import Radar, { RadarRNWeb } from 'react-native-radar'`

## 3.9.x to 3.9.2
- On `options` for `autocompleteUI`, `threshold` is now `minCharacters`.
