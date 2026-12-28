import { Pressable, View } from 'react-native'
import { bondStickers } from './bondArt'
import { Face } from './Face'
import { CaretRightIcon } from './icons'
import { Decal, tilt } from './Medal'
import { useData, useStore } from './store'
import { c, sheet } from './theme'
import { T } from './ui'
import { useReadMarks } from './unread'

const SHOWN = 4

/** Your food friends in short, for your profile. A way in to their own page. */
export function FriendsCard({ onPress }: { onPress: () => void }) {
  const { t, me } = useStore()
  const { data: chats } = useData('friendChats', undefined)
  const { unreadFriend } = useReadMarks()
  if (!me) return null
  const asks = me.friendAsks ?? []
  const wrote = (id: string) => !!chats?.some((x) => x.person.id === id && unreadFriend(x))
  // Whoever wrote to you comes first, so their dot is never out of sight.
  const row = [...me.friends].sort((a, b) => Number(wrote(b.id)) - Number(wrote(a.id))).slice(0, SHOWN)
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${t('Bạn ăn', 'Food friends')}, ${me.friends.length}${asks.length ? `. ${t(`${asks.length} lời mời kết bạn`, `${asks.length} waiting for your answer`)}` : ''}`} style={({ pressed }) => [s.box, pressed && { opacity: 0.85 }]}>
      <View style={s.line}>
        <T kind="title" style={{ flex: 1, fontSize: 20, lineHeight: 30 }}>{t('Bạn ăn', 'Food friends')}</T>
        {me.friends.length > 0 && <T kind="bold" color={c.soft}>{String(me.friends.length)}</T>}
        <CaretRightIcon size={18} color={c.soft} weight="bold" />
      </View>
      {asks.length > 0 && (
        <View style={s.asks}>
          <Face person={asks[0]} size={30} still />
          <T kind="bold" color="#101A3A" numberOfLines={1} style={{ flexShrink: 1, fontSize: 14 }}>{asks.length === 1 ? t(`${asks[0].name} muốn kết bạn ăn`, `${asks[0].name} wants to be food friends`) : t(`${asks.length} người muốn kết bạn ăn`, `${asks.length} people want to be food friends`)}</T>
        </View>
      )}
      {row.length > 0 ? (
        <View style={{ flexDirection: 'row' }}>
          {row.map((f) => (
            <View key={f.id} style={s.friend}>
              <View><Face person={f} size={56} still />{wrote(f.id) && <View style={s.dot} />}</View>
              <T kind="bold" numberOfLines={1} style={{ fontSize: 13.5 }}>{f.name}</T>
            </View>
          ))}
        </View>
      ) : !asks.length && (
        <View style={s.line}>
          <View style={{ transform: [{ rotate: tilt(0) }] }}><Decal of={bondStickers[0]} tier={1} size={72} /></View>
          <T color={c.soft} style={{ flex: 1 }}>{t('Ăn chung một bữa, rồi thêm họ vào đây.', 'Eat with someone, then add them here.')}</T>
        </View>
      )}
    </Pressable>
  )
}

const s = sheet(() => ({
  box: { backgroundColor: c.white, borderRadius: 16, padding: 18, gap: 14 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  asks: { alignSelf: 'flex-start', maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFC21A', borderRadius: 19, paddingLeft: 6, paddingRight: 14, paddingVertical: 4 },
  friend: { width: '25%', alignItems: 'center', gap: 10, paddingTop: 4 },
  dot: { position: 'absolute', top: 0, right: 0, width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: c.white, backgroundColor: '#E8412F' },
}))
