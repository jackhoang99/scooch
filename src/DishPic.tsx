import { View } from 'react-native'
import type { StyleProp, ViewStyle } from 'react-native'
import type { Dish } from '../shared/core'
import { foodStickers } from './foodArt'
import { Decal } from './Medal'

/** A dish, anywhere it's shown: the same drawn sticker as on its table. `live` makes it bob. */
export const DishPic = ({ dish, size, live, style }: { dish: Dish; size: number; live?: boolean; style?: StyleProp<ViewStyle> }) => (
  <View style={[{ width: size, height: size }, style]}><Decal of={foodStickers[dish] ?? foodStickers.pho} tier={1} size={size} live={live} seed={dish} /></View>
)
