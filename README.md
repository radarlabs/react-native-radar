![Radar](https://raw.githubusercontent.com/radarlabs/react-native-radar/master/logo.png)

[![npm](https://img.shields.io/npm/v/react-native-radar.svg)](https://www.npmjs.com/package/react-native-radar)

[Radar](https://radar.com) is the leading geofencing and location tracking platform.

The Radar SDK abstracts away cross-platform differences between location services, allowing you to add geofencing, location tracking, trip tracking, geocoding, and search to your apps with just a few lines of code.

## Documentation

See the Radar overview documentation [here](https://radar.com/documentation).

Then, see the Radar React Native module documentation [here](https://radar.com/documentation/sdk/react-native).

## iOS installation

**Already using CocoaPods?** Keep your current setup. SwiftPM support is optional and adds no JavaScript or TypeScript API changes.

Install `react-native-radar` with your JavaScript package manager. React Native autolinks Radar Core using your app's iOS integration.

| Integration | Requirements | Setup |
| --- | --- | --- |
| CocoaPods | React Native 0.80 or later | Run Expo prebuild or install pods in your bare app. |
| Swift Package Manager (SwiftPM) | React Native 0.88 or later | Enable SwiftPM in Expo SDK 58 or later, or use React Native’s SwiftPM setup in a bare app. |

Expo uses the same Radar plugin options for both integrations. Set `iosFraud: true` for `Radar.trackVerified()` and `addRadarSDKMotion: true` for Motion. Bare apps link the optional products explicitly.

See [iOS setup and migration](https://github.com/radarlabs/react-native-radar/blob/master/MIGRATION.md#ios-cocoapods-and-swiftpm) for Expo settings, Podfile entries, and the exact Swift package versions to use.

## Examples

The runnable app in `example/` uses CocoaPods on iOS. CI uses the minimal [SwiftPM project](https://github.com/radarlabs/react-native-radar/tree/master/example-swiftpm) to verify iOS builds and native linking. The following instructions apply to `example/`.

Setup Radar public key check pre-commit hook with `cp -r hooks .git` to prevent accidental key leak when working with the Example app.

Android: compile with java 17

To run example app with local `react-native-radar` dependency:

- install node dependencies with `npm ci`
  - optionally:
    - `npm run setup` for file watching on OSX
    - `npm install -g typescript` for typescript
- build local `react-native-radar` with `npm run build-all`.
- navigate to the example dir with `cd example`.
- install node dependency of example with `npm ci`.
- build native app using expo pre-build and `react-native-plugin` with `npm run install-radar-rebuild`.
- run iOS and android example app with `npx expo run:ios` or `npx expo run:android`.


## Support

Have questions? We're here to help! Email us at [support@radar.com](mailto:support@radar.com).
