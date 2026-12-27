import { useEffect, useState } from 'react'
import { ScrollView, Share, View } from 'react-native'
import { useReducedMotion } from 'react-native-reanimated'
import { BADGE_PINS } from '../shared/badges'
import type { BadgeId } from '../shared/badges'
import { badgeLook, nextUps, rewards, tierOf } from './badges'
import type { Badge } from './badges'
import { CheckIcon, LockSimpleIcon, PlusIcon, SparkleIcon } from './icons'
import { Medal, tilt } from './Medal'
import { Press } from './motion'
import { useBadges } from './newBadges'
import { useDo, useStore } from './store'
import { StreetCorner } from './StreetCorner'
import { c, sheet } from './theme'
import { Btn, Sheet, T } from './ui'
import type { Two } from './words'

const FEW = 6
const tier = (b: Badge, level = b.level) => tierOf(level, b.levels.length)

/** Something a level gives you, earned or not. */
function Reward({ words, on }: { words: Two; on: boolean }) {
  const { t } = useStore()
  const color = on ? c.good : c.ink
  return (
    <View style={s.line}>
      {on ? <CheckIcon size={15} color={color} weight="bold" /> : <SparkleIcon size={15} color={color} weight="fill" />}
      <T kind="bold" color={color} style={{ flex: 1, fontSize: 13.5, lineHeight: 19 }}>{t(...words)}</T>
    </View>
  )
}

function Bar({ badge: b }: { badge: Badge }) {
  const goal = b.levels[b.level]
  return (
    <View style={s.line}>
      <View style={s.track}><View style={[s.fill, { width: `${Math.min(100, (b.have / goal) * 100)}%`, backgroundColor: badgeLook[b.id].to }]} /></View>
      <T kind="bold" color={c.soft} style={{ fontSize: 13 }}>{`${b.have}/${goal}`}</T>
    </View>
  )
}

/**
 * Your badges as things to wear: your mascot out on the street in the one you've chosen (or trying on what's
 * nearest), the next three to earn with what they give, then an album with a place for every sticker.
 */
export function BadgeBoard() {
  const { t, me, call } = useStore()
  const { go, busy } = useDo()
  const still = useReducedMotion()
  const { all, fresh, seen } = useBadges()
  const [open, setOpen] = useState<BadgeId | null>(null)
  const [picking, setPicking] = useState(false)
  const [every, setEvery] = useState(false)
  const [turn, setTurn] = useState(0)
  // Marked new for this visit, then never again.
  const [news, setNews] = useState<BadgeId[]>([])
  useEffect(() => {
    if (!fresh.length) return
    setNews((x) => [...new Set([...x, ...fresh.map((b) => b.id)])])
    seen()
  }, [fresh]) // eslint-disable-line react-hooks/exhaustive-deps

  const earned = all.filter((b) => b.level > 0)
  // Before the first one, the nearest is out on the street and the three after it are listed.
  const [first, ...later] = nextUps(all, 4)
  const near = earned.length ? nextUps(all) : later
  // Servers from before pins don't send any, so there's nowhere to put one.
  const canPin = me?.pins !== undefined
  const pins = (me?.pins ?? []).map((p) => p.id)
  const pinned = pins.map((id) => all.find((b) => b.id === id)).filter((b) => !!b)
  const wearing = pinned[0]
  // With nothing on, the mascot tries on what you have, or what's nearest.
  const trying = earned.length || !first ? earned : [first]
  const changing = !wearing && trying.length > 1 && !still
  useEffect(() => {
    if (!changing) return
    const id = setInterval(() => setTurn((n) => n + 1), 2800)
    return () => clearInterval(id)
  }, [changing])
  if (!me || !all.length) return null

  const model = wearing ?? trying[turn % Math.max(1, trying.length)] ?? all[0]
  const save = (ids: BadgeId[]) => go(() => call('pins', { ids }))
  const wear = (id: BadgeId) => save([id, ...pins.filter((x) => x !== id)].slice(0, BADGE_PINS))
  const drop = (id: BadgeId) => save(pins.filter((x) => x !== id))
  const shown = open ? all.find((b) => b.id === open) : undefined
  const done = (b: Badge) => b.level === b.levels.length
  // Earned first, then the closest; secrets wait at the end.
  const wall = [...earned, ...all.filter((b) => !b.level).sort((a, b) => Number(a.secret) - Number(b.secret) || b.have / b.levels[0] - a.have / a.levels[0])]
  const share = (b: Badge) =>
    Share.share({ message: t(`Mình vừa có huy hiệu “${b.name[0]}” ${b.icon} trên Scooch: ${b.how(b.levels[b.level - 1])[0].toLowerCase()}. Ngồi ké một bàn đi!`, `I earned “${b.name[1]}” ${b.icon} on Scooch: ${b.how(b.levels[b.level - 1])[1].toLowerCase()}. Come scooch in!`) }).catch(() => {})

  return (
    <View style={{ gap: 18 }}>
      <View style={{ gap: 10 }}>
        <T kind="title" style={s.head} accessibilityRole="header">{t('Huy hiệu của bạn', 'Your badges')}</T>
        <Press onPress={() => setOpen(model.id)} accessibilityRole="button" accessibilityHint={t('Xem huy hiệu này', 'See this badge')}>
          <StreetCorner
            person={me}
            worn={{ id: model.id, tier: tier(model) || tier(model, 1) }}
            over={wearing ? t('Đang đeo', 'Wearing') : model.level ? t('Có rồi, đeo thử', 'Yours to wear') : t('Đang thử', 'Trying on')}
            title={t(...model.name)}
            line={t(...model.how(model.levels[done(model) ? model.level - 1 : model.level]))}
            count={done(model) ? undefined : `${model.have}/${model.levels[model.level]}`}
          />
        </Press>
        {!earned.length ? (
          <T color={c.soft}>{t('Bấm vào để xem huy hiệu này cho bạn gì. Đeo lên thì cả bàn đều thấy.', 'Tap to see what it gives you. Wear it and your whole table sees it.')}</T>
        ) : canPin && (
          <Press onPress={() => setPicking(true)} accessibilityRole="button" accessibilityLabel={t('Chọn huy hiệu để đeo và khoe', 'Choose badges to wear and show')} style={s.shelf}>
            {Array.from({ length: BADGE_PINS }, (_, i) => pinned[i]).map((b, i) => (
              <View key={i} style={s.slot}>
                {b ? <Medal id={b.id} tier={tier(b)} size={74} live /> : <View style={[s.empty, { transform: [{ rotate: tilt(i) }] }]}><PlusIcon size={20} color={c.soft} weight="bold" /></View>}
                <T kind="bold" color={c.soft} style={{ fontSize: 12.5 }}>{i === 0 ? (b ? t('Đang đeo', 'Wearing') : t('Đeo', 'Wear')) : b ? t('Đang khoe', 'On show') : t('Khoe', 'Show')}</T>
              </View>
            ))}
          </Press>
        )}
      </View>

      {near.length > 0 && (
        <View style={{ gap: 10 }}>
          <T kind="title" style={s.head} accessibilityRole="header">{t('Kiếm tiếp theo', 'Next to earn')}</T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -18, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 18, gap: 12 }}>
            {near.map((b) => (
              <Press key={b.id} onPress={() => setOpen(b.id)} accessibilityRole="button" accessibilityLabel={`${t(...b.name)}. ${t(...b.how(b.levels[b.level]))}. ${b.have}/${b.levels[b.level]}`} style={s.near}>
                <View style={[s.line, { gap: 12 }]}>
                  {/* In its next colour, so you see what you're working towards. */}
                  <Medal id={b.id} tier={tier(b, b.level + 1)} size={92} live />
                  <View style={{ flex: 1 }}>
                    <T kind="small" color={c.soft}>{t(...b.name)}</T>
                    <T kind="bold" style={{ fontSize: 17, lineHeight: 23 }}>{t(...b.how(b.levels[b.level]))}</T>
                  </View>
                </View>
                <Bar badge={b} />
                <View style={{ gap: 4 }}>{rewards(b, b.level + 1).map((r) => <Reward key={r[1]} words={r} on={false} />)}</View>
              </Press>
            ))}
          </ScrollView>
        </View>
      )}

      <View style={s.card}>
        <View style={s.line}>
          <T kind="title" style={[s.head, { flex: 1 }]} accessibilityRole="header">{t('Tất cả huy hiệu', 'All badges')}</T>
          <T kind="bold" color={c.soft}>{`${earned.length}/${all.length}`}</T>
        </View>
        <View style={[s.grid, { gap: 0, marginHorizontal: -8 }]}>
          {(every ? wall : wall.slice(0, Math.max(FEW, Math.ceil(earned.length / 3) * 3))).map((b, i) => {
            const hidden = b.secret && !b.level
            return (
              <Press key={b.id} disabled={hidden} onPress={() => setOpen(b.id)} accessibilityRole="button" accessibilityLabel={hidden ? t('Huy hiệu bí mật', 'Secret badge') : `${t(...b.name)}. ${t(...b.how(b.levels[done(b) ? b.level - 1 : b.level]))}`} style={s.spotIn}>
                <View style={{ transform: [{ rotate: tilt(i) }] }}><Medal id={hidden ? null : b.id} tier={tier(b)} size={100} live={b.level > 0} /></View>
                {!hidden && !done(b) && <View style={s.count}><T kind="bold" color={c.white} style={{ fontSize: 12, lineHeight: 16 }}>{`${b.have}/${b.levels[b.level]}`}</T></View>}
                <T kind="bold" style={s.name} numberOfLines={2}>{hidden ? '???' : t(...b.name)}</T>
                <T kind="small" color={c.soft} style={s.how}>{hidden ? t('Bí mật. Cứ ăn rồi biết.', 'Secret. Keep eating.') : done(b) ? t('Đã đạt hết!', 'All done!') : t(...b.how(b.levels[b.level]))}</T>
                {news.includes(b.id) && <View style={s.new}><T kind="bold" color="#101A3A" style={{ fontSize: 11, lineHeight: 15 }}>{t('Mới', 'New')}</T></View>}
              </Press>
            )
          })}
        </View>
        <Btn tone="white" label={every ? t('Thu gọn', 'Show less') : t(`Xem cả ${all.length} huy hiệu`, `See all ${all.length} badges`)} onPress={() => setEvery(!every)} style={s.edge} />
      </View>

      <Sheet open={picking} onClose={() => setPicking(false)}>
        <T kind="title">{t('Đeo và khoe', 'Wear and show')}</T>
        <T color={c.soft}>{t('Huy hiệu đầu tiên là khung và danh hiệu của bạn. Hai cái sau hiện trên hồ sơ.', 'The first one is your frame and title. The next two show on your profile.')}</T>
        <View style={s.grid}>
          {earned.map((b) => {
            const i = pins.indexOf(b.id)
            const full = i < 0 && pins.length >= BADGE_PINS
            return (
              <Press key={b.id} disabled={full || busy} onPress={() => (i < 0 ? save([...pins, b.id]) : drop(b.id))} accessibilityRole="button" accessibilityState={{ selected: i >= 0, disabled: full }} accessibilityLabel={t(...b.name)} style={[s.cell, { minHeight: 0 }, i >= 0 && { borderWidth: 2, borderColor: c.ink }, full && { opacity: 0.35 }]}>
                <Medal id={b.id} tier={tier(b)} size={76} />
                <T kind="bold" style={s.name} numberOfLines={2}>{t(...b.name)}</T>
                {i >= 0 && <View style={s.spot}><T kind="bold" color={c.white} style={{ fontSize: 13, lineHeight: 18 }}>{i + 1}</T></View>}
              </Press>
            )
          })}
        </View>
        <Btn label={t('Xong', 'Done')} onPress={() => setPicking(false)} />
      </Sheet>

      <Sheet open={!!shown} onClose={() => setOpen(null)}>
        {shown && (
          <>
            <StreetCorner
              person={me}
              worn={{ id: shown.id, tier: tier(shown) || tier(shown, 1) }}
              over={pins[0] === shown.id ? t('Đang đeo', 'Wearing') : shown.level ? t('Của bạn', 'Yours') : t('Đang thử', 'Trying on')}
              title={t(...shown.name)}
              line={shown.level === 0 ? t('Bạn sẽ trông thế này khi đạt được.', 'How you’ll look once you earn it.') : done(shown) ? t('Đã đạt hết!', 'All done!') : t('Khung đẹp hơn ở mỗi bậc.', 'The frame gets better with every level.')}
            />
            {!done(shown) && <Bar badge={shown} />}
            {shown.levels.map((n, i) => {
              const on = i < shown.level
              return (
                <View key={n} style={[s.level, on && { backgroundColor: c.goodFill }]}>
                  <Medal id={shown.id} tier={tier(shown, i + 1)} size={66} live={on} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <T kind="bold">{t(...shown.how(n))}</T>
                    {rewards(shown, i + 1).map((r) => <Reward key={r[1]} words={r} on={on} />)}
                  </View>
                  {!on && <LockSimpleIcon size={18} color={c.soft} weight="bold" />}
                </View>
              )
            })}
            {shown.level > 0 && canPin && (
              pins[0] === shown.id
                ? <Btn tone="white" disabled={busy} label={t('Tháo ra', 'Take it off')} onPress={() => drop(shown.id)} />
                : <Btn disabled={busy} label={t('Đeo huy hiệu này', 'Wear this badge')} onPress={() => wear(shown.id)} />
            )}
            {shown.level > 0 && <Btn tone="plain" label={t('Chia sẻ', 'Share')} onPress={() => share(shown)} />}
          </>
        )}
      </Sheet>
    </View>
  )
}

const s = sheet(() => ({
  shelf: { flexDirection: 'row', backgroundColor: c.white, borderRadius: 24, paddingVertical: 12 },
  slot: { flex: 1, alignItems: 'center', gap: 5 },
  empty: { width: 58, height: 58, margin: 8, borderRadius: 14, borderWidth: 2, borderStyle: 'dashed', borderColor: c.soft, alignItems: 'center', justifyContent: 'center' },
  head: { fontSize: 20, lineHeight: 30 },
  card: { backgroundColor: c.white, borderRadius: 26, padding: 16, gap: 14 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  near: { width: 290, borderRadius: 24, backgroundColor: c.white, padding: 14, gap: 12 },
  track: { flex: 1, height: 12, borderRadius: 6, backgroundColor: c.line, overflow: 'hidden' },
  fill: { height: 12, borderRadius: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: { flexGrow: 1, flexBasis: '30%', maxWidth: '32.4%', minHeight: 158, alignItems: 'center', gap: 4, borderRadius: 20, backgroundColor: c.well, paddingVertical: 12, paddingHorizontal: 6, overflow: 'hidden' },
  /** A place in the album: no box, the sticker is the shape. */
  spotIn: { width: '33.33%', alignItems: 'center', paddingHorizontal: 4, paddingBottom: 14 },
  count: { backgroundColor: c.ink, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 2, marginTop: -13 },
  name: { textAlign: 'center', fontSize: 14, lineHeight: 19, marginTop: 2 },
  how: { textAlign: 'center', fontSize: 12.5, lineHeight: 17 },
  new: { position: 'absolute', top: 7, right: 7, backgroundColor: '#FFC21A', borderRadius: 9, paddingHorizontal: 7, paddingVertical: 1 },
  spot: { position: 'absolute', top: 7, right: 7, width: 24, height: 24, borderRadius: 12, backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center' },
  level: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.well, borderRadius: 20, padding: 12 },
  edge: { borderWidth: 2, borderColor: c.line },
}))
