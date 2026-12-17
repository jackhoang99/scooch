import type { ConfigContext, ExpoConfig } from 'expo/config'

/**
 * app.json, plus the Google Maps keys for the map, from .env so they stay out
 * of git. Without them the map still works in Expo Go; store builds need them.
 */
export default ({ config }: ConfigContext): ExpoConfig =>
  ({
    ...config,
    // Lets the map use Google only where a key is set; without one, iPhone builds use Apple Maps.
    extra: { ...config.extra, googleMapsIos: !!process.env.GOOGLE_MAPS_IOS_KEY },
    plugins: [
      ...(config.plugins ?? []),
      ['react-native-maps', { iosGoogleMapsApiKey: process.env.GOOGLE_MAPS_IOS_KEY, androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_ANDROID_KEY }],
    ],
  }) as ExpoConfig
