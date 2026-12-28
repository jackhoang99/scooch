import { router } from 'expo-router'
import { Pressable, View } from 'react-native'
import type { StyleProp, ViewStyle } from 'react-native'
import type { Person, TableView } from '../shared/core'
import { Face } from './Face'
import { FriendMark } from './FriendMark'
import { UserPlusIcon } from './icons'
import { useDo, useStore } from './store'
import { c, sheet, paint } from './theme'
import { Pic, T } from './ui'

/** Who you ate with, each with a button to add them as a food friend. With `onPerson`, a face opens their profile. */
export function TableMates({ table: x, onPerson, style }: { table: TableView; onPerson?: (p: Person) => void; style?: StyleProp<ViewStyle> }) {
  const { t, me } = useStore()
  const mates = x.people.filter((p) => p.id !== me?.id && !me?.blockedPeople.some((b) => b.id === p.id))
  if (!mates.length) return null
  return (
    <View style={[s.box, style]}>
      <T kind="bold">{t('Bạn đã ăn cùng', 'You ate with')}</T>
      {mates.map((p) => {
        return (
          <View key={p.id} style={s.mate}>
            <Pressable onPress={() => onPerson?.(p)} disabled={!onPerson} accessibilityRole={onPerson ? 'button' : undefined} accessibilityLabel={onPerson ? t(`Xem hồ sơ ${p.name}`, `See ${p.name}’s profile`) : p.name} style={({ pressed }) => [s.who, pressed && { opacity: 0.7 }]}>
              <Face person={p} size={42} still />
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><T kind="bold" numberOfLines={1} style={{ flexShrink: 1 }}>{p.name}</T><FriendMark id={p.id} words /></View>
                {p.id === x.host.id && <T kind="small" color={c.soft}>{t('Chủ bàn', 'Host')}</T>}
              </View>
            </Pressable>
            <AddFriend person={p} />
          </View>
        )
      })}
    </View>
  )
}

/** Ask someone you've eaten with to be food friends, take that back, or write to them once you are. */
export function AddFriend({ person: p }: { person: Person }) {
  const { t, me, call } = useStore()
  const { go, busy } = useDo()
  const friends = !!me?.friends.some((f) => f.id === p.id)
  const asked = !friends && !!me?.again.includes(p.id)
  return (
    <Pressable
      onPress={() => (friends ? router.push(`/friend/${p.id}`) : void go(() => call('befriend', { person: p.id, yes: !asked })))}
      disabled={busy}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={friends ? t(`Nhắn ${p.name}`, `Message ${p.name}`) : asked ? t(`Rút lời mời kết bạn với ${p.name}`, `Take back your friend request to ${p.name}`) : t(`Thêm ${p.name} làm bạn ăn`, `Add ${p.name} as a food friend`)}
      style={({ pressed }) => [s.add, !friends && !asked && { backgroundColor: paint.go }, pressed && { opacity: 0.8 }]}
    >
      {!friends && !asked && <UserPlusIcon size={16} color="#FFFFFF" weight="bold" />}
      <T kind="bold" color={friends || asked ? paint.ink : '#FFFFFF'} style={{ fontSize: 13.5, lineHeight: 18 }}>{friends ? t('Nhắn tin', 'Message') : asked ? t('Đã gửi', 'Requested') : t('Kết bạn', 'Add friend')}</T>
    </Pressable>
  )
}

const s = sheet(() => ({
  box: { alignSelf: 'stretch', backgroundColor: c.white, borderRadius: 16, padding: 16, gap: 12 },
  mate: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  add: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 40, paddingHorizontal: 13, borderRadius: 11, backgroundColor: paint.paper },
}))
