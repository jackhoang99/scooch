import { router } from 'expo-router'
import { Pressable, View } from 'react-native'
import type { Person, TableView } from '../shared/core'
import { mascotArt } from './art'
import { UserPlusIcon } from './icons'
import { useDo, useStore } from './store'
import { c, sheet } from './theme'
import { Pic, T } from './ui'

/** Who you ate with, each with a button to add them as a food friend. With `onPerson`, a face opens their profile. */
export function TableMates({ table: x, onPerson }: { table: TableView; onPerson?: (p: Person) => void }) {
  const { t, me, call } = useStore()
  const { go, busy } = useDo()
  const mates = x.people.filter((p) => p.id !== me?.id && !me?.blockedPeople.some((b) => b.id === p.id))
  if (!mates.length) return null
  return (
    <View style={s.box}>
      <T kind="bold">{t('Bạn đã ăn cùng', 'You ate with')}</T>
      {mates.map((p) => {
        const friends = !!me?.friends.some((f) => f.id === p.id)
        const asked = !friends && !!me?.again.includes(p.id)
        return (
          <View key={p.id} style={s.mate}>
            <Pressable onPress={() => onPerson?.(p)} disabled={!onPerson} accessibilityRole={onPerson ? 'button' : undefined} accessibilityLabel={onPerson ? t(`Xem hồ sơ ${p.name}`, `See ${p.name}’s profile`) : p.name} style={({ pressed }) => [s.who, pressed && { opacity: 0.7 }]}>
              <View style={[s.face, { backgroundColor: c.stool[p.color] }]}><Pic art={mascotArt[p.mascot]} size={32} still /></View>
              <View style={{ flex: 1 }}>
                <T kind="bold" numberOfLines={1}>{p.name}</T>
                {p.id === x.host.id && <T kind="small" color={c.soft}>{t('Chủ bàn', 'Host')}</T>}
              </View>
            </Pressable>
            <Pressable
              onPress={() => (friends ? router.push(`/friend/${p.id}`) : void go(() => call('befriend', { person: p.id, yes: !asked })))}
              disabled={busy}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={friends ? t(`Nhắn ${p.name}`, `Message ${p.name}`) : asked ? t(`Rút lời mời kết bạn với ${p.name}`, `Take back your friend request to ${p.name}`) : t(`Thêm ${p.name} làm bạn ăn`, `Add ${p.name} as a food friend`)}
              style={({ pressed }) => [s.add, !friends && !asked && { backgroundColor: c.ink }, pressed && { opacity: 0.8 }]}
            >
              {!friends && !asked && <UserPlusIcon size={16} color={c.white} weight="bold" />}
              <T kind="bold" color={friends || asked ? c.ink : c.white} style={{ fontSize: 13.5, lineHeight: 18 }}>{friends ? t('Nhắn tin', 'Message') : asked ? t('Đã gửi', 'Requested') : t('Kết bạn', 'Add friend')}</T>
            </Pressable>
          </View>
        )
      })}
    </View>
  )
}

const s = sheet(() => ({
  box: { alignSelf: 'stretch', backgroundColor: c.white, borderRadius: 24, padding: 16, gap: 12 },
  mate: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  face: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  add: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 40, paddingHorizontal: 13, borderRadius: 13, backgroundColor: c.well },
}))
