import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { Pressable, RefreshControl, StyleSheet, View } from 'react-native'
import type { ScrollView } from 'react-native'
import type { ComponentRef } from 'react'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { lasts } from '../../shared/core'
import type { TableView } from '../../shared/core'
import { extra } from '../../src/art'
import { useData, useDo, usePull, useStore } from '../../src/store'
import { useSaved } from '../../src/saved'
import { useReadMarks } from '../../src/unread'
import { Loading, Pulse, Rise } from '../../src/motion'
import { backToLive, useLive } from '../../src/liveMode'
import { TableArt } from '../../src/TableArt'
import { Head, useScrolled } from '../../src/Head'
import { useTop } from '../../src/top'
import { c, sheet } from '../../src/theme'
import { Btn, Label, Pic, Stuck, T } from '../../src/ui'
import { long, when } from '../../src/when'
import { reasonName } from '../../src/words'
import { CrownIcon } from '../../src/icons'

/** How many tables a section shows before "See all". */
const FEW = 3

export default function Plans() {
  const { t, me } = useStore()
  const { top } = useSafeAreaInsets()
  const { y, onScroll } = useScrolled()
  const list = useTop<ComponentRef<typeof ScrollView>>('plans')
  const { data, problem } = useData('tables', { city: me!.city })
  const { pulling, pull } = usePull()
  const { isSaved } = useSaved()
  // Sections opened past their first few, by name.
  const [open, setOpen] = useState<Record<string, boolean>>({})
  if (!data) return problem ? <Stuck problem={problem} /> : <Loading top={top} />
  // Saved tables you haven't asked at yet, still taking people.
  const saved = data.open.filter((x) => x.mine === 'none' && isSaved(x.id) && x.at > Date.now())
  const ahead = data.mine.filter((x) => !x.over)
  const going = ahead.filter((x) => x.mine !== 'waiting' && x.mine !== 'standby' && x.mine !== 'expired').sort((a, b) => a.at - b.at)
  const groups = [
    [t('Sau đó', 'After that'), going.slice(1)],
    [t('Đang chờ chủ bàn', 'Waiting for the host'), ahead.filter((x) => x.mine === 'waiting')],
    [t('Trong hàng chờ', 'On the waitlist'), ahead.filter((x) => x.mine === 'standby')],
    [t('Yêu cầu đã hết hạn', 'Requests that ran out'), ahead.filter((x) => x.mine === 'expired')],
    [t('Đã lưu', 'Saved'), saved],
    [t('Đã ăn', 'Eaten'), data.mine.filter((x) => x.over).reverse()],
  ] as const
  return (
    <View style={{ flex: 1 }}>
    <Animated.ScrollView ref={list} onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={{ padding: 18, paddingTop: top + 12, gap: 14, flexGrow: 1 }} refreshControl={<RefreshControl refreshing={pulling} onRefresh={pull} tintColor={c.ink} />}>
      <T kind="big">{t('Kèo của bạn', 'Your plans')}</T>
      {(me?.notices?.length ?? 0) > 0 && <Rise><CalledOff /></Rise>}
      {going[0] && <Rise><NextUp table={going[0]} /></Rise>}
      {!going[0] && (data.mine.length > 0 || saved.length > 0) && (
        <Rise style={s.nothing}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pic art={extra.eyes} size={52} />
            <View style={{ flex: 1, gap: 2 }}>
              <T kind="bold">{t('Chưa có kèo nào sắp tới', 'Nothing coming up')}</T>
              <T kind="small" color={c.soft}>{t('Tìm một bàn còn ghế, hoặc tự mở bàn.', 'Find a table with a free stool, or host one.')}</T>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Btn label={t('Tìm bàn', 'Find a table')} style={{ flex: 1, minHeight: 48 }} onPress={() => router.navigate('/')} />
            <Btn tone="white" label={t('Mở bàn', 'Host one')} style={{ flex: 1, minHeight: 48, borderWidth: 2, borderColor: c.ink }} onPress={() => router.push('/new')} />
          </View>
        </Rise>
      )}
      {/* Long sections show their first few, newest or soonest first, with "See all" beside the heading. */}
      {groups.map(([name, list]) => {
        if (!list.length) return null
        const many = list.length > FEW
        const all = !many || open[name]
        const toggle = () => setOpen((o) => ({ ...o, [name]: !o[name] }))
        return (
          <View key={name} style={{ gap: 10 }}>
            <View style={s.head}>
              <Label>{name}</Label>
              {many && (
                <Pressable onPress={toggle} hitSlop={10} accessibilityRole="button" accessibilityState={{ expanded: all }}>
                  <T kind="bold" color={c.soft} style={{ fontSize: 14 }}>{all ? t('Thu gọn', 'Show less') : t(`Xem tất cả (${list.length})`, `See all (${list.length})`)}</T>
                </Pressable>
              )}
            </View>
            {(all ? list : list.slice(0, FEW)).map((x, i) => <Rise key={x.id} i={i < FEW ? i + 1 : 0}><Row table={x} /></Rise>)}
            {many && all && (
              <Pressable onPress={toggle} hitSlop={8} accessibilityRole="button" style={s.less}>
                <T kind="bold" color={c.soft} style={{ fontSize: 14 }}>{t('Thu gọn', 'Show less')}</T>
              </Pressable>
            )}
          </View>
        )
      })}
      {data.mine.length === 0 && saved.length === 0 && (
        <View style={s.empty}>
          <Pic art={extra.eyes} size={96} />
          <T kind="title" style={{ textAlign: 'center' }}>{t('Chưa có kèo nào', 'Nothing planned yet')}</T>
          <Btn label={t('Tìm một bàn', 'Find a table')} onPress={() => router.navigate('/')} />
          <Btn tone="white" label={t('Tự mở bàn', 'Host your own')} onPress={() => router.push('/new')} />
        </View>
      )}
    </Animated.ScrollView>
    <Head y={y} title={t('Kèo của bạn', 'Your plans')} />
    </View>
  )
}

/** The next meal, big, counting down: half the fun is looking forward to it. */
function NextUp({ table: x }: { table: TableView }) {
  const { t, lang, me } = useStore()
  // This meal is happening now: the button takes you back to the live table.
  const { table: live } = useLive()
  const isLive = live?.id === x.id
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(id)
  }, [])
  const left = x.at - now
  const d = Math.floor(left / 86_400_000), h = Math.floor((left % 86_400_000) / 3_600_000), m = Math.max(1, Math.floor((left % 3_600_000) / 60_000))
  const big = left <= 0 ? t('Đang ăn!', 'Now!') : d ? t(`${d} ngày ${h} giờ`, `${d}d ${h}h`) : h ? `${h}h ${m}m` : `${m}m`
  const sure = !!me && (x.mine === 'host' || x.confirmed.includes(me.id))
  const { unread } = useReadMarks()
  const fresh = unread(x, me?.id)
  // Someone waiting for an answer comes first: that's what the red number on the tab is about.
  const asks = x.asks.length
  return (
    // The card opens the table; the button at the bottom is the shortcut to the chat.
    <View style={[s.next, { backgroundColor: c.ground[x.dish] }]}>
      <Pressable onPress={() => router.push(`/table/${x.id}`)} accessibilityRole="button" style={({ pressed }) => [{ gap: s.next.gap }, pressed && { opacity: 0.85 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={s.chip}><T kind="bold" color={c.white} style={{ fontSize: 13, lineHeight: 18 }}>{t('Kèo kế tiếp', 'Next up')}</T></View>
        {x.mine === 'host' && <Hosting />}
        {!sure && <View style={[s.chip, { backgroundColor: c.white }]}><T kind="bold" style={{ fontSize: 13, lineHeight: 18 }}>{t('Chưa chốt kèo', 'Not confirmed yet')}</T></View>}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1, gap: 2 }}>
          {left > 0 && <T kind="bold">{t('Còn', 'In')}</T>}
          <T kind="big" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 30, lineHeight: 44 }} accessibilityLabel={left > 0 ? t(`Còn ${big}`, `In ${big}`) : big}>{big}</T>
          <T kind="title" numberOfLines={2} style={{ fontSize: 18, lineHeight: 26 }}>{x.title}</T>
          <T kind="small">{`${when(x.at, lang)} (${long(lasts(x), lang, true)}) · ${x.area}`}</T>
        </View>
        <TableArt size={128} dish={x.dish} people={x.people} seats={x.seats} />
      </View>
      </Pressable>
      <Pressable onPress={() => (isLive ? (backToLive(), router.navigate('/')) : router.push(x.chat && !asks ? `/chat/${x.id}` : `/table/${x.id}`))} accessibilityRole="button" style={({ pressed }) => [s.go, pressed && { opacity: 0.85 }]}>
        {isLive && <Pulse color="#E8412F" size={7} />}
        <T kind="bold" color={c.white}>{isLive ? t('Vào bàn đang diễn ra', 'Go to your live table') : asks ? t(`${asks} người xin ngồi ké`, asks === 1 ? '1 person wants a seat' : `${asks} people want a seat`) : x.chat ? (fresh ? t('Có tin nhắn mới', 'New messages') : t('Vào nhóm chat', 'Open the chat')) : t('Xem bàn', 'See the table')}</T>
        {(fresh || asks > 0) && <View style={s.dot} />}
      </Pressable>
    </View>
  )
}

function Row({ table: x }: { table: TableView }) {
  const { t, lang, me } = useStore()
  const { unread } = useReadMarks()
  const fresh = !x.over && unread(x, me?.id)
  const last = x.chat?.at(-1)
  const note = x.toThank.length
    ? t('Dán sticker cho mọi người', 'Hand out stickers')
    : x.asks.length
      ? t(`${x.asks.length} người xin ngồi ké`, x.asks.length === 1 ? '1 person wants a seat' : `${x.asks.length} people want a seat`)
      : last && last.kind === 'text' && !x.over
        ? `${x.people.find((p) => p.id === last.from)?.name ?? '…'}: ${last.text}`
        : x.mine === 'none'
          ? t(`${x.area} · còn ${x.seats - x.people.length} ghế`, `${x.area} · ${x.seats - x.people.length === 1 ? '1 stool' : `${x.seats - x.people.length} stools`} left`)
          : x.area
  return (
    <Pressable onPress={() => router.push(x.toThank.length ? `/thanks/${x.id}` : fresh ? `/chat/${x.id}` : `/table/${x.id}`)} accessibilityRole="button" style={({ pressed }) => [s.row, { backgroundColor: c.ground[x.dish] }, pressed && { opacity: 0.8 }]}>
      <TableArt size={96} dish={x.dish} people={x.people} seats={x.seats} asking={x.mine === 'waiting' ? me : null} />
      <View style={{ flex: 1, gap: 3 }}>
        <T kind="bold" style={{ fontSize: 14 }}>{when(x.at, lang)}</T>
        {x.mine === 'host' && <Hosting />}
        <T kind="title" numberOfLines={2} style={{ fontSize: 17, lineHeight: 25 }}>{x.title}</T>
        <T kind={fresh ? 'bold' : 'small'} numberOfLines={1} style={[x.asks.length || x.toThank.length ? s.note : undefined, fresh && { fontSize: 13.5 }]}>{note}</T>
      </View>
      {fresh && <View style={s.dot} accessibilityLabel={t('Tin nhắn mới', 'New messages')} />}
    </Pressable>
  )
}

/** Says plainly that this table is yours to host. */
function Hosting() {
  const { t } = useStore()
  return (
    <View style={s.host}>
      <CrownIcon size={14} color="#F4A100" weight="fill" />
      <T kind="bold" color="#1B1B1F" style={{ fontSize: 13, lineHeight: 18 }}>{t('Bạn là chủ bàn', 'You’re hosting')}</T>
    </View>
  )
}

/** Tables a host called off under you, with their reason, until you've read them. */
function CalledOff() {
  const { t, me, call, lang } = useStore()
  const { go, busy } = useDo()
  return (
    <View style={s.off}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Pic art={extra.sleep} size={48} />
        <T kind="title" style={{ flex: 1, fontSize: 18, lineHeight: 25 }}>{me!.notices.every((n) => n.removed) ? t('Bạn không còn ghế', 'You lost a stool') : t('Có thay đổi ở bàn của bạn', 'Your plans changed')}</T>
      </View>
      {me!.notices.map((n) => (
        <View key={n.id} style={{ gap: 2 }}>
          <T kind="bold">{n.title} · {when(n.at, lang)}</T>
          {n.removed ? <T color={c.soft}>{t('Chủ bàn đã sắp xếp lại và bạn không còn ghế ở bàn này. Còn nhiều bàn khác đang chờ bạn!', 'The host changed who’s coming, and you no longer have a stool. Plenty of other tables would love to have you!')}</T> : <T color={c.soft}>{t(`${n.host}: ${reasonName[n.reason][0].toLowerCase()}`, `${n.host}: ${reasonName[n.reason][1].toLowerCase()}`)}{n.note ? ` · “${n.note}”` : ''}</T>}
        </View>
      ))}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Btn label={t('Tìm bàn khác', 'Find another table')} style={{ flex: 1, minHeight: 46 }} onPress={() => (void go(() => call('seen')), router.navigate('/'))} />
        <Btn tone="white" label={t('Đã hiểu', 'Got it')} disabled={busy} style={{ minHeight: 46 }} onPress={() => go(() => call('seen'))} />
      </View>
    </View>
  )
}
const s = sheet(() => ({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  less: { alignSelf: 'center', paddingVertical: 6, paddingHorizontal: 12 },
  off: { backgroundColor: c.white, borderRadius: 26, padding: 16, gap: 10, borderWidth: 2, borderColor: '#F3C9C2' },
  next: { borderRadius: 30, padding: 18, gap: 10 },
  host: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', backgroundColor: '#FFE7A3', borderRadius: 10, paddingHorizontal: 9, paddingVertical: 3 },
  chip: { backgroundColor: c.ink, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4 },
  go: { backgroundColor: c.ink, borderRadius: 16, minHeight: 48, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#D42A1A', borderWidth: 2, borderColor: c.white },
  nothing: { gap: 14, backgroundColor: c.white, borderRadius: 24, padding: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 26, padding: 12, paddingRight: 18 },
  note: { alignSelf: 'flex-start', backgroundColor: c.white, borderRadius: 9, overflow: 'hidden', paddingHorizontal: 9, paddingVertical: 3 },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 14, paddingBottom: 60 },
}))
