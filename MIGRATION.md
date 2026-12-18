# Migration guides

## 4.42.x to 5.0.0

### Breaking: iOS supports only Swift Package Manager (SPM)

The module does not contain the RadarSDK, RadarSDKMotion, and RadarSDKFraud xcframeworks now. Swift Package Manager gets RadarSDK from [radar-sdk-ios-spm](https://github.com/radarlabs/radar-sdk-ios-spm) when Xcode resolves packages. CocoaPods trunk is read-only, React Native 0.89 uses SPM by default for new apps, and React Native plans to remove CocoaPods support.

`Radar.podspec` stays only so that autolinking finds the module. `pod install` stops with an error. The `RadarSDKMotion` and `RadarSDKFraud` podspecs are removed.

Requirements:

- React Native 0.88 or later.
- Expo SDK 58 or later. In SDK 58, set `"experiments": { "swiftPackageManager": true }` in `app.json`.
- All your other native modules must support SPM. An app cannot use SPM and CocoaPods together. For example, `@react-native-firebase` does not support React Native SPM yet. If you cannot move to SPM, stay on 4.x. 4.x continues to work.

**Expo apps**

1. Set `"experiments": { "swiftPackageManager": true }` in `app.json` (Expo SDK 58 only).
2. Remove `ios.useFrameworks` from the `expo-build-properties` config. It applies only to CocoaPods.
3. Run `npx expo prebuild --platform ios --clean`.

The config plugin options do not change. `iosFraud: true` and `addRadarSDKMotion: true` now add the `RadarSDKFraud` and `RadarSDKMotion` Swift packages to your app target.

**Apps without Expo**

1. Run `npx react-native spm add --deintegrate` in your app. See the [React Native 0.89 release notes](https://reactnative.dev/blog/2026/12/09/react-native-0.89).
2. If you used `pod 'RadarSDKMotion'` or `pod 'RadarSDKFraud'`, remove them. In Xcode, add the package to your app target and select the product (File > Add Package Dependencies):
   - Motion: `https://github.com/radarlabs/radar-sdk-ios-spm`, product `RadarSDKMotion`. Use the same version rule as the `radar-sdk-ios-spm` line in `node_modules/react-native-radar/Package.swift`.
   - Fraud: `https://github.com/radarlabs/radar-sdk-ios-fraud-spm`, product `RadarSDKFraud`. Use the version in `IOS_FRAUD_VERSION` in `node_modules/react-native-radar/plugin/build/withRadarIOS.js`, up to the next minor version.

There are no API changes in this release. JavaScript and TypeScript code does not change.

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

*iOS** 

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
