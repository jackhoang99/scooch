import { Pressable, View } from 'react-native'
import { chatStickers, dishes, mascots, stickers } from '../shared/core'
import type { ChatSticker, Dish, Mascot, Sticker } from '../shared/core'
import { DishPic } from './DishPic'
import { extra, mascotArt, stickerArt } from './art'
import { useStore } from './store'
import { c, sheet } from './theme'
import { Pic } from './ui'
import { dishName, stickerName } from './words'

const isDish = (k: string): k is Dish => (dishes as readonly string[]).includes(k)
const artOf = (k: string): number | undefined => stickerArt[k as Sticker] ?? mascotArt[k as Mascot]
/** Whether this version of the app knows the sticker. */
export const isSticker = (k: string) => isDish(k) || artOf(k) !== undefined
/** A sticker's picture: one of the stickers, a mascot, or a dish drawn as it is everywhere else. */
export const StickerPic = ({ k, size, still }: { k: string; size: number; still?: boolean }) => (isDish(k) ? <DishPic dish={k} size={size} live={!still} /> : <Pic art={artOf(k) ?? extra.party} size={size} still={still} />)
const stickerLabel = (k: ChatSticker, t: (vi: string, en: string) => string) =>
  (stickers as readonly string[]).includes(k) ? t(...stickerName[k as Sticker]) : (dishes as readonly string[]).includes(k) ? t(...dishName[k as Dish]) : t(`Linh vật ${(mascots as readonly string[]).indexOf(k) + 1}`, k)

/** Every sticker, to pick one for a chat. */
export function StickerGrid({ onPick, disabled }: { onPick: (k: ChatSticker) => void; disabled?: boolean }) {
  const { t } = useStore()
  return (
    <View style={s.grid}>
      {chatStickers.map((k) => (
        <Pressable key={k} onPress={() => onPick(k)} disabled={disabled} accessibilityRole="button" accessibilityLabel={stickerLabel(k, t)} style={({ pressed }) => [s.sticker, pressed && { transform: [{ scale: 0.88 }] }]}>
          <StickerPic k={k} size={58} still />
        </Pressable>
      ))}
    </View>
  )
}

const s = sheet(() => ({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  sticker: { width: 76, height: 76, borderRadius: 20, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center' },
}))
