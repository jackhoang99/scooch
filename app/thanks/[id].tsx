import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { Animated, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { guestNotes, hostNotes, stickers } from '../../shared/core'
import { buzz } from '../../src/AskSheet'
import { extra, mascotArt, stickerArt } from '../../src/art'
import { ImagesIcon, XIcon } from '../../src/icons'
import { Confetti, Loading } from '../../src/motion'
import { useData, useDo, useStore } from '../../src/store'
import { Stool } from '../../src/TableArt'
import { TableMates } from '../../src/TableMates'
import { c, sheet } from '../../src/theme'
import { Btn, Chip, Chips, Field, Pic, Round, Sheet, Stuck, T } from '../../src/ui'
import { noteName, softNotes, stickerName } from '../../src/words'

/** No stars. One sticker per person, or a quiet note that they never came. */
export default function Thanks() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { t, call, me } = useStore()
  const [again, setAgain] = useState<Record<string, boolean>>({})
  const [off, setOff] = useState(false)
  const [why, setWhy] = useState('')
  // Private feedback besides the sticker, cleared for each new person.
  const [notes, setNotes] = useState<string[]>([])
  const [line, setLine] = useState('')
  const { go, busy } = useDo()
  const { top, bottom } = useSafeAreaInsets()
  const { data: x, problem } = useData('table', { id })
  const close = () => (router.canGoBack() ? router.back() : router.replace('/plans'))
  // The sticker just given, stamped onto the person for a moment before the next one comes up.
  const [stamped, setStamped] = useState<(typeof stickers)[number] | null>(null)
  const stamp = useRef(new Animated.Value(0)).current
  // How many people there were to thank when the screen opened, for the dots.
  const total = useRef(0)
  if (x && !total.current) total.current = x.toThank.length
  useEffect(() => {
    if (!stamped) return
    stamp.setValue(0)
    Animated.spring(stamp, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }).start()
  }, [stamped, stamp])
  if (!x) return problem ? <Stuck problem={problem} /> : <Loading top={top} />
  const p = x.people.find((y) => y.id === x.toThank[0])
  const want = p ? (again[p.id] ?? me?.again.includes(p.id) ?? false) : false
  const done = total.current - x.toThank.length
  // Tapping a sticker only picks it (and stamps it on), so the notes and "again" below still get their turn. The button at the bottom sends it all.
  const choose = (sticker: (typeof stickers)[number]) => {
    setStamped(sticker)
    buzz()
  }
  const give = (sticker: (typeof stickers)[number] | 'absent') =>
    go(async () => {
      if (sticker !== 'absent' && want !== !!me?.again.includes(p!.id)) await call('again', { person: p!.id, yes: want })
      await call('thank', { id, person: p!.id, sticker })
      if (sticker !== 'absent' && (notes.length || line.trim())) await call('feedback', { id, person: p!.id, notes, text: line.trim() }).catch(() => {})
      setNotes([])
      setLine('')
      setStamped(null)
    })
  return (
    <View style={[s.page, { backgroundColor: c.ground[x.dish], paddingTop: top + 12, paddingBottom: bottom + 18 }]}>
      <View style={s.bar}>
        <Round label={t('Đóng', 'Close')} onPress={close}><XIcon size={21} color={c.ink} weight="bold" /></Round>
        {total.current > 1 && (
          <View style={s.dots} accessibilityLabel={t(`${done}/${total.current} người`, `${done} of ${total.current} people`)}>
            {Array.from({ length: total.current }, (_, i) => <View key={i} style={[s.dot, i < done && { backgroundColor: c.ink }, i === done && p && { backgroundColor: c.white, width: 26 }]} />)}
          </View>
        )}
      </View>
      {p ? (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingBottom: 12 }}>
          <View style={s.who}>
            <Stool size={150} color={p.color} />
            <Pic art={mascotArt[p.mascot]} size={118} style={{ position: 'absolute', top: 12 }} />
            {stamped && (
              <Animated.View
                pointerEvents="none"
                style={[s.stamp, { opacity: stamp, transform: [{ scale: stamp.interpolate({ inputRange: [0, 1], outputRange: [2.4, 1] }) }, { rotate: stamp.interpolate({ inputRange: [0, 1], outputRange: ['-30deg', '-12deg'] }) }] }]}
              >
                <Pic art={stickerArt[stamped]} size={70} />
              </Animated.View>
            )}
          </View>
          <T kind="big" style={{ textAlign: 'center' }}>{t(`${p.name} thế nào?`, `How was ${p.name}?`)}</T>
          <View style={s.grid}>
            {stickers.map((x) => (
              <Pressable key={x} onPress={() => choose(x)} disabled={busy} accessibilityRole="radio" accessibilityState={{ selected: stamped === x }} style={({ pressed }) => [s.sticker, stamped === x && s.chosen, pressed && { transform: [{ scale: 0.93 }, { rotate: '-3deg' }] }]}>
                <Pic art={stickerArt[x]} size={54} />
                <T kind="bold" style={{ fontSize: 13.5, lineHeight: 18, textAlign: 'center' }}>{t(...stickerName[x])}</T>
              </Pressable>
            ))}
          </View>
          <View style={s.more}>
            <T kind="bold">{t('Thêm vài lời (không bắt buộc)', 'Anything else? (optional)')}</T>
            <T kind="small" color={c.soft}>{t(`Chỉ ${p.name} đọc được, và không biết ai viết.`, `Only ${p.name} sees this, and never who said it.`)}</T>
            <Chips>
              {(p.id === x.host.id ? hostNotes : guestNotes).map((n) => (
                <Chip key={n} label={t(...noteName[n])} on={notes.includes(n)} onPress={() => setNotes(notes.includes(n) ? notes.filter((y) => y !== n) : [...notes, n])} style={softNotes.has(n) && !notes.includes(n) ? { opacity: 0.8 } : undefined} />
              ))}
            </Chips>
            <Field label={p.id === x.host.id ? t('Nhắn chủ bàn', 'A line for the host') : t(`Nhắn ${p.name}`, `A line for ${p.name}`)} value={line} onChangeText={setLine} maxLength={300} multiline style={{ minHeight: 56, textAlignVertical: 'top' }} />
          </View>
          <Pressable onPress={() => setAgain({ ...again, [p.id]: !want })} accessibilityRole="checkbox" accessibilityState={{ checked: want }} style={[s.again, want && { backgroundColor: c.ink }]}>
            <T kind="bold" color={want ? c.white : c.ink}>{want ? '♥  ' : '♡  '}{t(`Muốn ăn cùng ${p.name} lần nữa`, `I’d eat with ${p.name} again`)}</T>
            <T kind="small" color={want ? c.white : c.ink} style={{ opacity: 0.75 }}>{t('Chỉ khi cả hai cùng chọn, hai bạn mới thành bạn ăn. Không ai biết ai không chọn.', 'You only become food friends if you both pick each other. Nobody learns who didn’t.')}</T>
          </Pressable>
          <Btn
            label={!stamped ? t('Chọn một sticker', 'Pick a sticker') : x.toThank.length > 1 ? t(`Gửi cho ${p.name}, tới người tiếp`, `Send to ${p.name}, next person`) : t(`Gửi cho ${p.name}`, `Send to ${p.name}`)}
            disabled={busy || !stamped}
            onPress={() => stamped && give(stamped)}
          />
          <View style={{ flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap' }}>
            {x.arrived?.includes(p.id) ? (
              <T kind="small" color={c.soft} style={{ textAlign: 'center' }}>{t(`${p.name} đã điểm danh ở bàn`, `${p.name} checked in at the table`)}</T>
            ) : (
              <Btn tone="plain" label={t(`${p.name} không tới`, `${p.name} didn’t come`)} disabled={busy} onPress={() => give('absent')} style={{ minHeight: 44 }} />
            )}
            <Btn tone="plain" label={t('Có gì không ổn?', 'Something felt off?')} disabled={busy} onPress={() => setOff(true)} style={{ minHeight: 44 }} />
          </View>
          <Sheet open={off} onClose={() => (setOff(false), setWhy(''))}>
            <T kind="title">{t(`Chuyện gì với ${p.name}?`, `What happened with ${p.name}?`)}</T>
            <T color={c.soft}>{t(`Chỉ Scooch đọc được. ${p.name} không biết ai báo, hai bạn sẽ không còn thấy nhau hay ngồi chung bàn nữa.`, `Only Scooch reads this. ${p.name} won’t know it was you, and you won’t see each other or share a table again.`)}</T>
            <Chips>
              {[t('Khiến mình khó chịu', 'Made me uncomfortable'), t('Quấy rối', 'Harassment'), t('Không giống hồ sơ', 'Not who their profile said'), t('Bán hàng, lừa đảo', 'Selling or scams')].map((r) => <Chip key={r} label={r} on={why === r} onPress={() => setWhy(r)} />)}
            </Chips>
            <Field label={t('Kể thêm nếu muốn', 'Tell us more if you like')} value={why} onChangeText={setWhy} multiline maxLength={500} style={{ minHeight: 80, textAlignVertical: 'top' }} />
            <Btn tone="danger" label={t('Gửi riêng cho Scooch', 'Send privately to Scooch')} disabled={busy || !why.trim()} onPress={async () => {
              if (await go(() => call('report', { id, person: p.id, why: `After the meal: ${why}` }))) (setOff(false), setWhy(''))
            }} />
          </Sheet>
        </ScrollView>
      ) : (
        <View style={s.done}>
          <Pic art={extra.party} size={120} />
          <T kind="big" style={{ textAlign: 'center' }}>{t('Xong! Hẹn bữa sau', 'All done. Until the next one')}</T>
          <TableMates table={x} />
          {x.album ? (
            <>
              <T color={c.soft} style={{ textAlign: 'center' }}>{t('Có ảnh đẹp? Thêm vào album của bàn, chỉ người trong bàn thấy.', 'Got good photos? Add them to the table’s album. Only the table sees them.')}</T>
              <Btn icon={<ImagesIcon size={20} color={c.white} weight="fill" />} label={t('Mở album của bàn', 'Open the table’s album')} onPress={() => router.replace(`/table/${id}`)} />
              <Btn tone="plain" label={t('Về lại kèo', 'Back to plans')} onPress={close} />
            </>
          ) : (
            <Btn label={t('Về lại kèo', 'Back to plans')} onPress={close} />
          )}
          <Confetti play={total.current > 0 ? id : null} />
        </View>
      )}
    </View>
  )
}

const s = sheet(() => ({
  page: { flex: 1, paddingHorizontal: 20, gap: 14 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  dots: { flex: 1, flexDirection: 'row', gap: 6, justifyContent: 'flex-end' },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#FFFFFF80' },
  who: { alignItems: 'center', marginTop: 6 },
  stamp: { position: 'absolute', right: '22%', top: -6, backgroundColor: c.white, borderRadius: 26, padding: 6, boxShadow: `0 8px 20px ${c.shade}33` },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
  sticker: { width: '31%', minHeight: 116, backgroundColor: c.white, borderRadius: 24, alignItems: 'center', justifyContent: 'center', gap: 5, padding: 8 },
  chosen: { borderWidth: 3, borderColor: c.ink },
  again: { backgroundColor: c.white, borderRadius: 20, padding: 14, gap: 2 },
  more: { backgroundColor: '#FFFFFFB3', borderRadius: 20, padding: 14, gap: 8 },
  done: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 18 },
}))
