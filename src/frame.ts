import { Platform, useWindowDimensions } from 'react-native'

/**
 * Scooch is a phone app. In a wide browser it stays a phone-sized column in the
 * middle, the way Instagram and Threads do on the web, instead of stretching
 * one card across a whole monitor.
 */
export const FRAME = 480
export const framed = Platform.OS === 'web'

/** The window, but no wider than the app's column on the web. */
export function useFrame() {
  const d = useWindowDimensions()
  return framed ? { ...d, width: Math.min(d.width, FRAME) } : d
}
