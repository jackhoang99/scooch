import type { ConfigContext, ExpoConfig } from 'expo/config'

/**
 * app.json, plus the Google Maps keys for the map, from .env so they stay out
 * of git. Without them the map still works in Expo Go; store builds need them.
 */
export default ({ config }: ConfigContext): ExpoConfig =>
  ({
    ...config,
    plugins: [
      ...(config.plugins ?? []),
      ['react-native-maps', { iosGoogleMapsApiKey: process.env.GOOGLE_MAPS_IOS_KEY, androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_ANDROID_KEY }],
    ],
  }) as ExpoConfig
