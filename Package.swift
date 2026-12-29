// swift-tools-version: 6.0
import PackageDescription

// Swift Package Manager support for React Native's SwiftPM autolinking
// (react-native >= 0.88). The autolinker resolves the two local React Native
// packages relative to build/generated/autolinking/libs/ReactNativeRadar in the app.
let package = Package(
    name: "ReactNativeRadar",
    platforms: [.iOS(.v15)],
    products: [
        .library(name: "ReactNativeRadar", targets: ["ReactNativeRadar"]),
    ],
    dependencies: [
        .package(name: "ReactNative", path: "../../../../xcframeworks"),
        .package(name: "React-GeneratedCode", path: "../../../ios"),
        .package(url: "https://github.com/radarlabs/radar-sdk-ios-spm.git", .upToNextMinor(from: "4.2.0")),
    ],
    targets: [
        .target(
            name: "ReactNativeRadar",
            dependencies: [
                .product(name: "ReactHeaders", package: "ReactNative"),
                .product(name: "ReactNativeHeaders", package: "ReactNative"),
                .product(name: "ReactNativeDependenciesHeaders", package: "ReactNative"),
                .product(name: "ReactAppHeaders", package: "React-GeneratedCode"),
                .product(name: "RadarSDK", package: "radar-sdk-ios-spm"),
            ],
            path: "ios",
            // CocoaPods ships its own binaries and optional linkage stubs alongside the bridge.
            exclude: [
                "RadarSDK.xcframework", "RadarSDKMotion.xcframework", "RadarSDKFraud.xcframework",
                "Motion/RadarSDKMotionStub.m", "RadarSDKFraudStub.m",
            ],
            sources: ["RNRadar.mm"],
            publicHeadersPath: ".",
            cxxSettings: [
                .define("RCT_NEW_ARCH_ENABLED", to: "1"),
                .define("DEBUG", .when(configuration: .debug)),
                .define("NDEBUG", .when(configuration: .release)),
            ]
        ),
    ],
    cxxLanguageStandard: .cxx20
)
