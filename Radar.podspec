# React Native and Expo autolinking find an iOS library only through its podspec.
# react-native-radar supports only Swift Package Manager on iOS (see Package.swift),
# so this podspec stops `pod install`.
raise Pod::Informative, <<~MSG
  react-native-radar 5.0.0 and later support only Swift Package Manager on iOS.
  Move your app to Swift Package Manager (React Native 0.88 or later), or stay on react-native-radar 4.x.
  See https://github.com/radarlabs/react-native-radar/blob/master/MIGRATION.md
MSG
