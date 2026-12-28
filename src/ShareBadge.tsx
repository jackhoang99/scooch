import { View } from 'react-native'
import type { Me } from '../shared/core'
import { INK } from './badgeArt'
import { tierOf } from './badges'
import type { Badge } from './badges'
import { Cover, sceneOf } from './Cover'
import { Face } from './Face'
import { Medal } from './Medal'
import { SharePicture } from './SharePicture'
import { useStore } from './store'
import { T } from './ui'

/** A badge you've earned as a picture: you in its frame on your street, the badge big, and how you got it. Goes inside a sheet. */
export function ShareBadge({ badge: b, me }: { badge: Badge; me: Me }) {
  const { t } = useStore()
  const tier = tierOf(b.level, b.levels.length)
  const how = b.how(b.levels[b.level - 1])
  const words = t(`Mình vừa có huy hiệu “${b.name[0]}” ${b.icon} trên Scooch: ${how[0].toLowerCase()}. Ngồi ké một bàn đi!`, `I earned “${b.name[1]}” ${b.icon} on Scooch: ${how[1].toLowerCase()}. Come scooch in!`)
  return (
    <SharePicture title={t('Khoe huy hiệu', 'Share this badge')} words={words}>
      <View style={{ height: 200, alignItems: 'center', justifyContent: 'center', paddingBottom: 24, overflow: 'hidden' }}>
        <Cover area={sceneOf(me)} color={me.color} zoom={0.86} foot={62} mark={0.8} />
        <Face person={me} worn={{ id: b.id, tier }} size={130} still />
      </View>
      <View style={{ alignItems: 'center', marginTop: -46, paddingHorizontal: 20, paddingBottom: 20, gap: 4 }}>
        <Medal id={b.id} tier={tier} size={128} />
        <T kind="bold" color="#5A6284" numberOfLines={1} maxFontSizeMultiplier={1}>{t(`${me.name} vừa có huy hiệu`, `${me.name} earned`)}</T>
        <T kind="big" color={INK} maxFontSizeMultiplier={1} style={{ textAlign: 'center', fontSize: 27, lineHeight: 37 }}>{t(...b.name)}</T>
        <T color={INK} maxFontSizeMultiplier={1} style={{ textAlign: 'center' }}>{t(...how)}</T>
      </View>
    </SharePicture>
  )
}
