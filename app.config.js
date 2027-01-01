
export default {
  name: "WADII",
  slug: "wadii",
  version: "1.0.0",
  orientation: "portrait",
  userInterfaceStyle: "light",
  newArchEnabled: true,
  sdkVersion: "54.0.0",
  platforms: ["ios", "android", "web"],
plugins: [
  "@livekit/react-native-expo-plugin",
  "@config-plugins/react-native-webrtc"
],
  android: {
  package: "com.makuyanajustice18gif.wadii",
  softwareKeyboardLayoutMode: "resize"
},
  ios: {
    bundleIdentifier: "com.makuyanajustice18gif.wadii"
  },
  web: {
    bundler: "metro"
  },
  extra: {
    eas: {
      projectId: "82c46af1-fad7-43df-9ac4-31d2a4464c5a"
    }
  }
};
