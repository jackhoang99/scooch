import { useEffect, useState } from 'react'
import { Share, View } from 'react-native'
import { useReducedMotion } from 'react-native-reanimated'
import { BADGE_PINS } from '../shared/badges'
import type { BadgeId } from '../shared/badges'
import { INK } from './badgeArt'
import { badgeLook, nextUps, rewards, tierOf } from './badges'
import type { Badge } from './badges'
import { CaretRightIcon, CheckIcon, PencilSimpleIcon, PlusIcon, SparkleIcon } from './icons'
import { Face, LockedFrame } from './Face'
import { Medal, tilt } from './Medal'
import { Press } from './motion'
import { useBadges } from './newBadges'
import { useDo, useStore } from './store'
import { StreetCorner } from './StreetCorner'
import { c, sheet } from './theme'
import { Btn, Sheet, T } from './ui'
import type { Two } from './words'

const tier = (b: Badge, level = b.level) => tierOf(level, b.levels.length)

/** What a level looks like on you: your own mascot in its frame. Said in words only to a screen reader. */
export function FrameLook({ badge: b, level, size, live }: { badge: Badge; level: number; size: number; live?: boolean }) {
  const { t, me } = useStore()
  if (!me) return null
  return <View accessible accessibilityRole="image" accessibilityLabel={t(...rewards(b, level)[0])}><Face person={me} size={size} worn={{ id: b.id, tier: tier(b, level) }} live={live} still /></View>
}

/** Something a level lets you do, earned or not. How it looks is shown, never described. */
export function Perk({ words, on }: { words: Two; on: boolean }) {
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
 * nearest, with the two others you show stuck on the wall) and the next one to earn. The album with every sticker opens in a sheet, so the page stays short.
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
  // Before the first one, the nearest is out on the street and the one after it is listed.
  const [first, ...later] = nextUps(all, 2)
  const near = earned.length ? first : later[0]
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

  // Once there's something to wear, tapping the picture changes what's on it.
  const swap = canPin && earned.length > 0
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
        <View style={s.line}>
          <T kind="title" style={[s.head, { flex: 1 }]} accessibilityRole="header">{t('Huy hiệu của bạn', 'Your badges')}</T>
          <Press onPress={() => setEvery(true)} hitSlop={12} accessibilityRole="button" accessibilityLabel={t(`Xem tất cả huy hiệu, đã có ${earned.length} trên ${all.length}`, `See all badges, ${earned.length} of ${all.length} earned`)} style={s.all}>
            {news.length > 0 && <View style={s.dot} />}
            <T kind="bold">{`${earned.length}/${all.length}`}</T>
            <CaretRightIcon size={15} color={c.ink} weight="bold" />
          </Press>
        </View>
        <Press onPress={() => (swap ? setPicking(true) : setOpen(model.id))} accessibilityRole="button" accessibilityHint={swap ? t('Chọn huy hiệu để đeo', 'Choose badges to wear') : t('Xem huy hiệu này', 'See this badge')}>
          <StreetCorner
            person={me}
            worn={{ id: model.id, tier: tier(model) || tier(model, 1) }}
            over={wearing ? t('Đang đeo', 'Wearing') : model.level ? t('Có rồi, đeo thử', 'Yours to wear') : t('Đang thử', 'Trying on')}
            title={t(...model.name)}
            line={swap ? undefined : t(...model.how(model.levels[done(model) ? model.level - 1 : model.level]))}
            count={swap || done(model) ? undefined : `${model.have}/${model.levels[model.level]}`}
            stuck={swap && Array.from({ length: BADGE_PINS - 1 }, (_, i) => {
              const b = pinned[i + 1]
              return b
                ? <View key={i} style={{ transform: [{ rotate: tilt(i) }] }}><Medal id={b.id} tier={tier(b)} size={54} /></View>
                : earned.length > i + 1 && <View key={i} style={[s.empty, { transform: [{ rotate: tilt(i) }] }]}><PlusIcon size={16} color={INK} weight="bold" /></View>
            })}
          />
          {/* Its tip points right, like the one on your profile. */}
          {swap && <View style={s.pen}><View style={{ transform: [{ scaleX: -1 }] }}><PencilSimpleIcon size={17} color={c.ink} weight="bold" /></View></View>}
        </Press>
        {!earned.length && (
          <T color={c.soft}>{t('Bấm vào để xem huy hiệu này cho bạn gì. Đeo lên thì cả bàn đều thấy.', 'Tap to see what it gives you. Wear it and your whole table sees it.')}</T>
        )}
      </View>

      {near && (
        <Press onPress={() => setOpen(near.id)} accessibilityRole="button" accessibilityLabel={`${t('Kiếm tiếp theo', 'Next to earn')}: ${t(...near.name)}. ${t(...near.how(near.levels[near.level]))}. ${near.have}/${near.levels[near.level]}`} style={s.near}>
          {/* You in the frame it brings, so you see what you're working towards. */}
          <FrameLook badge={near} level={near.level + 1} size={62} live />
          <View style={{ flex: 1, gap: 5 }}>
            <T kind="small" color={c.soft}>{t('Kiếm tiếp theo', 'Next to earn')}</T>
            <T kind="bold" style={{ fontSize: 15, lineHeight: 20 }}>{t(...near.how(near.levels[near.level]))}</T>
            <Bar badge={near} />
            {near.perks[near.level + 1] && <Perk words={near.perks[near.level + 1]!} on={false} />}
          </View>
        </Press>
      )}

      <Sheet open={picking} onClose={() => setPicking(false)}>
        <T kind="title">{t('Đeo huy hiệu', 'Wear badges')}</T>
        <T color={c.soft}>{t(`Đeo tối đa ${BADGE_PINS} cái. Cái số 1 là khung của bạn.`, `Wear up to ${BADGE_PINS}. Number 1 is your frame.`)}</T>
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

      {/* One sheet with two pages: every badge, and the one you tapped. Closing a badge goes back to the rest. */}
      <Sheet open={!!shown || every} page={open ?? 'all'} onClose={() => (shown ? setOpen(null) : setEvery(false))}>
        {!shown && every && (
          <>
            <View style={{ paddingRight: 52 }}><T kind="title" accessibilityRole="header">{`${t('Huy hiệu', 'Badges')} · ${earned.length}/${all.length}`}</T></View>
            <View style={s.wall}>
              {wall.map((b, i) => {
                const hidden = b.secret && !b.level
                return (
                  <Press key={b.id} disabled={hidden} onPress={() => setOpen(b.id)} accessibilityRole="button" accessibilityLabel={hidden ? t('Huy hiệu bí mật', 'Secret badge') : `${t(...b.name)}. ${t(...b.how(b.levels[done(b) ? b.level - 1 : b.level]))}`} style={s.spotIn}>
                    <View style={{ transform: [{ rotate: tilt(i) }] }}><Medal id={hidden ? null : b.id} tier={tier(b)} size={88} live={b.level > 0} /></View>
                    {!hidden && !done(b) && <View style={s.count}><T kind="bold" color={c.white} style={{ fontSize: 12, lineHeight: 16 }}>{`${b.have}/${b.levels[b.level]}`}</T></View>}
                    <T kind="bold" style={s.name} numberOfLines={2}>{hidden ? '???' : t(...b.name)}</T>
                    {news.includes(b.id) && <View style={s.new}><T kind="bold" color="#101A3A" style={{ fontSize: 11, lineHeight: 15 }}>{t('Mới', 'New')}</T></View>}
                  </Press>
                )
              })}
            </View>
          </>
        )}
        {shown && (
          <>
            <StreetCorner
              person={me}
              worn={{ id: shown.id, tier: tier(shown) || tier(shown, 1) }}
              over={pins.includes(shown.id) ? t('Đang đeo', 'Wearing') : shown.level ? t('Của bạn', 'Yours') : t('Đang thử', 'Trying on')}
              title={t(...shown.name)}
              line={done(shown) ? t('Đã đạt hết!', 'All done!') : undefined}
            />
            {shown.levels.map((n, i) => {
              const on = i < shown.level
              const next = i === shown.level
              return (
                <View key={n} style={[s.level, on && { backgroundColor: c.goodFill }, next && { backgroundColor: c.white }]}>
                  {/* Room all round, because lanterns and chopsticks stick out. */}
                  <View style={{ marginVertical: 10, marginHorizontal: 12 }}>
                    {on ? <FrameLook badge={shown} level={i + 1} size={88} live />
                      : <View accessible accessibilityRole="image" accessibilityLabel={`${t(...rewards(shown, i + 1)[0])}, ${t('chưa mở khoá', 'locked')}`}><LockedFrame worn={{ id: shown.id, tier: tier(shown, i + 1) }} size={88} far={!next} /></View>}
                  </View>
                  <View style={{ flex: 1, gap: 8 }}>
                    <T kind="bold" color={on || next ? c.ink : c.soft} style={{ fontSize: 16.5, lineHeight: 22 }}>{t(...shown.how(n))}</T>
                    {shown.perks[i + 1] && <Perk words={shown.perks[i + 1]!} on={on} />}
                    {next && <Bar badge={shown} />}
                  </View>
                  {on && <View style={s.tick}><CheckIcon size={14} color="#FFFFFF" weight="bold" /></View>}
                </View>
              )
            })}
            {shown.level > 0 && canPin && (
              pins.includes(shown.id)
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
  empty: { width: 42, height: 42, margin: 6, borderRadius: 12, borderWidth: 2, borderStyle: 'dashed', borderColor: INK, backgroundColor: '#FFFFFF99', alignItems: 'center', justifyContent: 'center' },
  pen: { position: 'absolute', left: 12, top: 226, width: 34, height: 34, borderRadius: 17, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center' },
  head: { fontSize: 20, lineHeight: 30 },
  all: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: c.white, borderRadius: 15, paddingLeft: 12, paddingRight: 8, paddingVertical: 4 },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#F2402F' },
  wall: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -8 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  near: { flexDirection: 'row', alignItems: 'center', gap: 24, borderRadius: 16, backgroundColor: c.white, paddingVertical: 18, paddingLeft: 24, paddingRight: 16 },
  track: { flex: 1, height: 12, borderRadius: 6, backgroundColor: c.line, overflow: 'hidden' },
  fill: { height: 12, borderRadius: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: { flexGrow: 1, flexBasis: '30%', maxWidth: '32.4%', minHeight: 158, alignItems: 'center', gap: 4, borderRadius: 20, backgroundColor: c.well, paddingVertical: 12, paddingHorizontal: 6, overflow: 'hidden' },
  /** A place in the album: no box, the sticker is the shape. */
  spotIn: { width: '33.33%', alignItems: 'center', paddingHorizontal: 4, paddingBottom: 14 },
  count: { backgroundColor: c.ink, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 2, marginTop: -13 },
  name: { textAlign: 'center', fontSize: 14, lineHeight: 19, marginTop: 2 },
  new: { position: 'absolute', top: 7, right: 7, backgroundColor: '#FFC21A', borderRadius: 9, paddingHorizontal: 7, paddingVertical: 1 },
  spot: { position: 'absolute', top: 7, right: 7, width: 24, height: 24, borderRadius: 12, backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center' },
  level: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.well, borderRadius: 18, padding: 10, paddingRight: 16 },
  tick: { width: 26, height: 26, borderRadius: 13, backgroundColor: c.good, alignItems: 'center', justifyContent: 'center' },
}))
