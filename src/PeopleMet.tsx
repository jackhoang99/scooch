import { Pressable, View } from 'react-native'
import type { Me, Person, TableView } from '../shared/core'
import { Face } from './Face'
import { peopleMet } from './friendship'
import type { Met } from './friendship'
import { useStore } from './store'
import { AddFriend } from './TableMates'
import { c, sheet } from './theme'
import { T } from './ui'
import { ago } from './when'
import { dishName } from './words'

/** Everyone you could add: people you've eaten with who aren't food friends yet. */
export const canAdd = (me: Me, tables: TableView[]) =>
  peopleMet(me.id, me.passport.history, tables, [...me.friends.map((f) => f.id), ...(me.friendAsks ?? []).map((f) => f.id), ...me.blockedPeople.map((b) => b.id)], Date.now())

/** Someone you've eaten with: when and over what, so you remember who they are, and a button to add them. */
export function MetRow({ met: { person: p, at, dish, times }, onPerson }: { met: Met; onPerson: (p: Person) => void }) {
  const { t, lang } = useStore()
  return (
    <View style={s.row}>
      <Pressable onPress={() => onPerson(p)} accessibilityRole="button" accessibilityLabel={t(`Xem hồ sơ ${p.name}`, `See ${p.name}’s profile`)} style={({ pressed }) => [s.who, pressed && { opacity: 0.7 }]}>
        <View style={{ marginRight: 4 }}><Face person={p} size={50} still /></View>
        <View style={{ flex: 1 }}>
          <T kind="bold" numberOfLines={1}>{p.name}</T>
          <T kind="small" color={c.soft} numberOfLines={1}>{`${t(...dishName[dish])} · ${ago(at, lang)}${times > 1 ? ` · ${t(`${times} bữa`, `${times} meals`)}` : ''}`}</T>
        </View>
      </Pressable>
      <AddFriend person={p} />
    </View>
  )
}

const s = sheet(() => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56 },
}))
