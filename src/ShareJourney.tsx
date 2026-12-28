import { View } from 'react-native'
import { BADGE_PINS } from '../shared/badges'
import type { Me } from '../shared/core'
import { INK } from './badgeArt'
import { tierOf } from './badges'
import type { Badge } from './badges'
import { Cover, sceneOf } from './Cover'
import { Face } from './Face'
import { MapPinIcon } from './icons'
import { Medal } from './Medal'
import { SharePicture } from './SharePicture'
import { useStore } from './store'
import { Bowl, FIRE, Flame } from './Streak'
import { sheet } from './theme'
import { Sheet, T } from './ui'

/** The journey as a picture to post: you on your street, the badges you wear, and three numbers. You see it before it goes anywhere. */
export function ShareJourney({ open, onClose, me, all, weeks, words }: { open: boolean; onClose: () => void; me: Me; all: Badge[]; weeks: number; /** Sent instead if the picture can't be made. */ words: string }) {
  const { t } = useStore()
  const history = me.passport.history
  const wards = new Set(history.map((e) => e.area)).size
  // What they wear, or the first they earned before they've picked any.
  const pinned = (me.pins ?? []).map((p) => all.find((b) => b.id === p.id)).filter((b) => !!b)
  const shown = (pinned.length ? pinned : all.filter((b) => b.level)).slice(0, BADGE_PINS)
  const facts = [
    { key: 'weeks', art: <Flame n={weeks} size={62} still />, text: t('tuần liền', weeks === 1 ? 'week' : 'weeks'), color: FIRE },
    { key: 'meals', art: <Bowl n={history.length} size={62} still />, text: t('bữa', history.length === 1 ? 'meal' : 'meals'), color: '#2459BE' },
    { key: 'wards', art: <View style={s.pin}><MapPinIcon size={62} color="#17A86B" weight="fill" /><View style={s.dot}><T kind="big" color={INK} maxFontSizeMultiplier={1} style={{ fontSize: 15, lineHeight: 21 }}>{wards}</T></View></View>, text: t('phường', wards === 1 ? 'ward' : 'wards'), color: '#0E7A4D' },
  ]
  return (
    <Sheet open={open} onClose={onClose}>
      <SharePicture title={t('Khoe hành trình', 'Share my journey')} words={words}>
        <View style={s.street}>
          <Cover area={sceneOf(me)} color={me.color} zoom={0.86} foot={52} mark={0.8} />
          <Face person={me} size={me.pins?.length ? 132 : 112} still />
        </View>
        <View style={{ padding: 16, gap: 14 }}>
          <T kind="big" color={INK} numberOfLines={1} maxFontSizeMultiplier={1} style={{ textAlign: 'center', fontSize: me.name.length > 14 ? 22 : 28, lineHeight: 38 }}>{me.name}</T>
          {shown.length > 0 && (
            <View style={{ flexDirection: 'row' }}>
              {shown.map((b) => (
                <View key={b.id} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
                  <Medal id={b.id} tier={tierOf(b.level, b.levels.length)} size={78} />
                  <T kind="bold" color={INK} numberOfLines={2} maxFontSizeMultiplier={1} style={{ fontSize: 13, lineHeight: 17, minHeight: 34, textAlign: 'center' }}>{t(...b.name)}</T>
                </View>
              ))}
            </View>
          )}
          <View style={s.facts}>
            {facts.map((x) => (
              <View key={x.key} style={{ flex: 1, alignItems: 'center', gap: 2 }}>
                {x.art}
                <T kind="title" color={x.color} numberOfLines={1} maxFontSizeMultiplier={1} style={{ fontSize: 14, lineHeight: 20 }}>{x.text}</T>
              </View>
            ))}
          </View>
        </View>
      </SharePicture>
    </Sheet>
  )
}

const s = sheet(() => ({
  street: { height: 184, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  facts: { flexDirection: 'row', backgroundColor: '#EEF3FF', borderRadius: 18, paddingVertical: 12 },
  pin: { width: 62, height: 62 },
  dot: { position: 'absolute', left: 17, top: 11, width: 28, height: 28, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
}))
