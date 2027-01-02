import type { ExpoConfig } from 'expo/config'

// Public values only. Everything secret lives in Supabase and Vercel.
const googleIosUrlScheme = process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME
const site = process.env.EXPO_PUBLIC_SITE_URL ?? 'https://craft-football.com'

const plugins: ExpoConfig['plugins'] = [
  'expo-router',
  ['expo-secure-store', { faceIDPermission: false }],
  'expo-font',
  'expo-apple-authentication',
  'expo-web-browser',
  'expo-dev-client',
  ['expo-splash-screen', { backgroundColor: '#060b14', image: './assets/splash.png', imageWidth: 160 }],
]
if (googleIosUrlScheme) plugins.push(['@react-native-google-signin/google-signin', { iosUrlScheme: googleIosUrlScheme }])

const config: ExpoConfig = {
  name: 'Craft Football',
  slug: 'craft-football',
  scheme: 'craftfootball',
  version: '1.0.0',
  orientation: 'portrait',
  userInterfaceStyle: 'dark',
  icon: './assets/icon.png',
  ios: {
    supportsTablet: false,
    bundleIdentifier: 'com.inactra.craftfootball',
    usesAppleSignIn: true,
    // webcredentials lets Face ID log in to the same account as the website's address.
    associatedDomains: [`applinks:${new URL(site).host}`, `webcredentials:${new URL(site).host}`],
    infoPlist: { ITSAppUsesNonExemptEncryption: false },
    privacyManifests: {
      NSPrivacyTracking: false,
      NSPrivacyCollectedDataTypes: ['Name', 'EmailAddress', 'UserID', 'OtherUserContent'].map((type) => ({
        NSPrivacyCollectedDataType: `NSPrivacyCollectedDataType${type}`,
        NSPrivacyCollectedDataTypeLinked: true,
        NSPrivacyCollectedDataTypeTracking: false,
        NSPrivacyCollectedDataTypePurposes: ['NSPrivacyCollectedDataTypePurposeAppFunctionality'],
      })),
    },
  },
  android: {
    package: 'com.inactra.craftfootball',
    // The project template asks for these and the app uses none of them.
    blockedPermissions: ['SYSTEM_ALERT_WINDOW', 'READ_EXTERNAL_STORAGE', 'WRITE_EXTERNAL_STORAGE'].map((name) => `android.permission.${name}`),
    // Without this, Android shrinks the square icon onto a white circle.
    adaptiveIcon: {
      foregroundImage: './assets/icon-android.png',
      monochromeImage: './assets/icon-android.png',
      backgroundColor: '#060b14',
    },
  },
  plugins,
  // metro.config.js resolves @/ and ~/ itself. The tsconfig paths are for type-checking only.
  experiments: { tsconfigPaths: false },
  extra: { eas: { projectId: process.env.EAS_PROJECT_ID } },
}

export default config
