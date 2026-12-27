import type { ReactNode } from 'react'
import { Pressable, View } from 'react-native'
import { INK } from './badgeArt'

/** How thick a sign's edge is. */
export const EDGE = 5

/** An enamel sign you press: round, or a wide plate with `wide`. It has a thick edge, and sinks onto it. */
export function SignButton({ label, size, wide = size, paint, rim, disabled, onPress, children }: { label: string; size: number; wide?: number | '100%'; paint: string; /** The line painted just inside the edge. */ rim: string; disabled?: boolean; onPress: () => void; children: ReactNode }) {
  const round = wide === size ? size / 2 : 18
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} hitSlop={6} style={{ width: wide, height: size + EDGE, opacity: disabled ? 0.4 : 1 }}>
      {({ pressed }) => (
        <>
          <View style={{ position: 'absolute', left: 0, right: 0, top: EDGE, height: size, borderRadius: round, backgroundColor: INK }} />
          <View style={{ height: size, borderRadius: round, borderWidth: 2.6, borderColor: INK, backgroundColor: paint, padding: 3, transform: [{ translateY: pressed ? EDGE - 1 : 0 }] }}>
            <View style={{ flex: 1, flexDirection: 'row', gap: 8, borderRadius: round - 5.6, borderWidth: 2, borderColor: rim, alignItems: 'center', justifyContent: 'center' }}>{children}</View>
          </View>
        </>
      )}
    </Pressable>
  )
}
