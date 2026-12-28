import { useState } from 'react'
import { View } from 'react-native'
import { DishPic } from './DishPic'
import { dishes } from '../shared/core'
import type { Dish } from '../shared/core'
import { areas } from '../shared/places'
import type { City } from '../shared/places'
import { BellRingingIcon } from './icons'
import { useDo, useStore } from './store'
import { c } from './theme'
import { Btn, Chip, Chips, Label, Sheet, T } from './ui'
import { dishName } from './words'

/**
 * "Tell me when a table like this opens": for when nothing fits yet. Pick dishes and
 * districts (or none, for any), and a push comes the moment a matching table opens.
 */
export function AlertButton({ city }: { city: City }) {
  const { t, me } = useStore()
  const [open, setOpen] = useState(false)
  const on = me?.alert?.city === city
  return (
    <>
      <Btn tone="white" icon={<BellRingingIcon size={20} color={c.ink} weight="fill" />} label={on ? t('Đang chờ bàn hợp với bạn · Sửa', 'Alert on · Edit') : t('Báo mình khi có bàn hợp', 'Tell me when one opens')} onPress={() => setOpen(true)} />
      <AlertSheet city={city} open={open} onClose={() => setOpen(false)} />
    </>
  )
}

export function AlertSheet({ city, open, onClose }: { city: City; open: boolean; onClose: () => void }) {
  const { t, me, call } = useStore()
  const { go, busy } = useDo()
  const was = me?.alert?.city === city ? me.alert : null
  const [picked, setPicked] = useState<Dish[]>(was?.dishes ?? [])
  // An alert from before the list changed may name an area that's gone; it has no chip to turn off, so leave it out.
  const [where, setWhere] = useState<string[]>((was?.areas ?? []).filter((a) => (areas[city] as readonly string[]).includes(a)))
  const flip = <T,>(xs: T[], x: T) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x])
  return (
    <Sheet open={open} onClose={onClose}>
      <T kind="title">{t('Báo khi có bàn hợp', 'Tell me when a table opens')}</T>
      <T color={c.soft}>{t(`Có bàn mới ở ${city} khớp với lựa chọn này là Scooch báo ngay. Không chọn gì là món nào, phường nào cũng được.`, `The moment a new table in ${city} matches, Scooch lets you know. Leave a row empty for any.`)}</T>
      <View style={{ gap: 8 }}>
        <Label>{t('Món', 'Dishes')}</Label>
        <Chips>{dishes.map((d) => <Chip key={d} art={<DishPic dish={d} size={32} />} label={t(...dishName[d])} on={picked.includes(d)} onPress={() => setPicked(flip(picked, d))} />)}</Chips>
      </View>
      <View style={{ gap: 8 }}>
        <Label>{t('Phường', 'Wards')}</Label>
        <Chips>{(areas[city] as readonly string[]).map((a) => <Chip key={a} label={a} on={where.includes(a)} onPress={() => setWhere(flip(where, a))} />)}</Chips>
      </View>
      <Btn label={t('Bật thông báo', 'Turn on the alert')} disabled={busy} onPress={async () => (await go(() => call('alert', { city, dishes: picked, areas: where }))) && onClose()} />
      {was && <Btn tone="plain" label={t('Tắt thông báo', 'Turn it off')} disabled={busy} onPress={async () => (await go(() => call('alert', {}))) && onClose()} />}
    </Sheet>
  )
}
