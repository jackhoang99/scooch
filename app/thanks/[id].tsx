import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { Animated, Pressable, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Circle, Path } from 'react-native-svg'
import { guestNotes, hostNotes, stickers } from '../../shared/core'
import { buzz } from '../../src/AskSheet'
import { stickerArt } from '../../src/art'
import { ImagesIcon, XIcon } from '../../src/icons'
import { Appear, Confetti, Loading } from '../../src/motion'
import { useData, useDo, useStore } from '../../src/store'
import { INK } from '../../src/badgeArt'
import { useFrame } from '../../src/frame'
import { WideSign } from '../../src/StreetMoment'
import { Polaroid, Rings, Squares, StoolStack } from '../../src/momentArt'
import { TableMates } from '../../src/TableMates'
import { c, sheet } from '../../src/theme'
import { Btn, Chip, Chips, Field, Pic, Round, Sheet, Stuck, T } from '../../src/ui'
import { noteName, softNotes, stickerName } from '../../src/words'

/** No stars. One sticker per person, a quiet note that they never came, or nothing at all. */
export default function Thanks() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { t, call, me } = useStore()
  const [off, setOff] = useState(false)
  const [why, setWhy] = useState('')
  // Private feedback besides the sticker, cleared for each new person.
  const [notes, setNotes] = useState<string[]>([])
  const [line, setLine] = useState('')
  const { go, busy } = useDo()
  const { top, bottom } = useSafeAreaInsets()
  const { data: x, problem } = useData('table', { id })
  const close = () => (router.canGoBack() ? router.back() : router.replace('/plans'))
  // Skipped just now: the next person comes up at once, without waiting for the server.
  const [passed, setPassed] = useState<string[]>([])
  const { width, height } = useFrame()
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
  const left = x.toThank.filter((y) => !passed.includes(y))
  const p = x.people.find((y) => y.id === left[0])
  const done = total.current - left.length
  // Tapping a sticker only picks it (and stamps it on), so the notes below still get their turn. The button at the bottom sends it all.
  const choose = (sticker: (typeof stickers)[number]) => {
    setStamped(sticker)
    buzz()
  }
  const give = (sticker: (typeof stickers)[number] | 'absent') =>
    go(async () => {
      await call('thank', { id, person: p!.id, sticker })
      if (sticker !== 'absent' && (notes.length || line.trim())) await call('feedback', { id, person: p!.id, notes, text: line.trim() }).catch(() => {})
      setNotes([])
      setLine('')
      setStamped(null)
    })
  const skip = () => {
    setPassed([...passed, p!.id])
    setNotes([])
    setLine('')
    setStamped(null)
    // If this doesn't get through, you're only asked again another time.
    void call('skipThank', { id, person: p!.id }).catch(() => {})
  }
  const photo = Math.min(178, width * 0.46)
  return (
    // A page of a lưu bút, the book friends write in for each other: their photo, and a place for your sticker.
    <View style={[s.page, { paddingTop: top + 12 }]}>
      <Squares width={width} height={height} />
      <View style={s.bar}>
        <Round label={t('Đóng', 'Close')} onPress={close}><XIcon size={21} color={c.ink} weight="bold" /></Round>
        {total.current > 1 && (
          <View style={s.dots} accessibilityLabel={t(`${done}/${total.current} người`, `${done} of ${total.current} people`)}>
            {Array.from({ length: total.current }, (_, i) => <View key={i} style={[s.dot, i < done && { backgroundColor: '#17A86B' }, i === done && p && { backgroundColor: '#FFD65C', width: 28 }]} />)}
          </View>
        )}
      </View>
      <View style={{ height: 30, flexShrink: 0 }}><Rings width={width} /></View>
      {p ? (
        <ScrollView key={p.id} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: bottom + 18 }}>
          <Appear rise={24} style={s.top}>
            <View>
              <Polaroid by="tape" tilt={-4} people={[p]} area={x.area} dish={x.dish} width={photo} caption={p.name} />
              <View style={s.slot} accessible={!!stamped} accessibilityLabel={stamped ? t(...stickerName[stamped]) : undefined}>
                {stamped ? (
                  <Animated.View style={{ opacity: stamp, transform: [{ scale: stamp.interpolate({ inputRange: [0, 1], outputRange: [2.2, 1] }) }, { rotate: stamp.interpolate({ inputRange: [0, 1], outputRange: ['-30deg', '10deg'] }) }] }}>
                    <View style={s.stuck}><Pic art={stickerArt[stamped]} size={56} /></View>
                  </Animated.View>
                ) : (
                  <Svg width={76} height={76} viewBox="0 0 76 76"><Circle cx={38} cy={38} r={34} fill="#FFF9E8" stroke={INK} strokeWidth={2.6} strokeDasharray="7 6" /><Path d="M38 28V48M28 38H48" stroke={INK} strokeWidth={3.4} strokeLinecap="round" /></Svg>
                )}
              </View>
            </View>
            <View style={{ flex: 1, gap: 6, paddingBottom: 26 }}>
              <T kind="big" style={{ fontSize: 28, lineHeight: 40 }}>{t(`${p.name} thế nào?`, `How was ${p.name}?`)}</T>
              <T kind="small" color={c.soft} numberOfLines={3}>{x.title}</T>
            </View>
          </Appear>
          <View style={s.under}>
          <View style={s.sheet}>
            {stickers.map((x) => (
              <Pressable key={x} onPress={() => choose(x)} disabled={busy} accessibilityRole="radio" accessibilityState={{ selected: stamped === x }} style={({ pressed }) => [s.sticker, stamped === x && s.chosen, pressed && { transform: [{ scale: 0.93 }, { rotate: '-3deg' }] }]}>
                {/* Peeled off the sheet once it's on the page. */}
                <View style={stamped === x && { opacity: 0.3 }}><Pic art={stickerArt[x]} size={52} /></View>
                <T kind="bold" color={stamped === x ? INK : c.ink} style={{ fontSize: 13.5, lineHeight: 18, textAlign: 'center' }}>{t(...stickerName[x])}</T>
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
          <WideSign
            label={!stamped ? t('Chọn một sticker', 'Pick a sticker') : left.length > 1 ? t(`Gửi cho ${p.name}, tới người tiếp`, `Send to ${p.name}, next person`) : t(`Gửi cho ${p.name}`, `Send to ${p.name}`)}
            disabled={busy || !stamped}
            onPress={() => stamped && void give(stamped)}
          />
          <WideSign tone="paper" label={t(`Bỏ qua ${p.name}`, `Skip ${p.name}`)} disabled={busy} onPress={skip} />
          <T kind="small" style={{ textAlign: 'center', marginTop: -4 }}>{t(`${p.name} sẽ không biết bạn bỏ qua.`, `${p.name} won’t know you skipped.`)}</T>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}>
            {/* Someone who checked in at the table did come, so there's nothing to say about that. */}
            {!x.arrived?.includes(p.id) && <Btn tone="plain" label={t(`${p.name} không tới`, `${p.name} didn’t come`)} disabled={busy} onPress={() => give('absent')} style={{ minHeight: 44 }} />}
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
              if (await go(() => call('report', { id, person: p.id, why: `After the meal: ${why}` }))) (setOff(false), setWhy(''), setNotes([]), setLine(''), setStamped(null))
            }} />
          </Sheet>
          </View>
        </ScrollView>
      ) : (
        <View style={{ flex: 1 }}>
          <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 16 }}>
            <View style={{ alignItems: 'center', gap: 14, paddingTop: 22 }}>
              <T kind="big">{t('Xong! Hẹn bữa sau', 'All done!')}</T>
              {me && <StoolStack person={me} count={x.people.length} />}
            </View>
            <View style={s.under}>
              <TableMates table={x} style={s.card} />
              {x.album && <T style={{ textAlign: 'center' }}>{t('Có ảnh đẹp? Thêm vào album của bàn, chỉ người trong bàn thấy.', 'Got good photos? Add them to the table’s album. Only the table sees them.')}</T>}
            </View>
          </ScrollView>
          <View style={{ gap: 10, paddingHorizontal: 16, paddingTop: 8, paddingBottom: bottom + 16 }}>
            {x.album && <WideSign icon={<ImagesIcon size={20} color="#FFFFFF" weight="fill" />} label={t('Mở album của bàn', 'Open the table’s album')} onPress={() => router.replace(`/table/${id}`)} />}
            <WideSign tone={x.album ? 'paper' : 'go'} label={t('Về lại kèo', 'Back to plans')} onPress={close} />
          </View>
          <Confetti play={total.current > 0 ? id : null} />
        </View>
      )}
    </View>
  )
}

const s = sheet(() => ({
  page: { flex: 1, backgroundColor: c.paper },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingBottom: 6 },
  dots: { flex: 1, flexDirection: 'row', gap: 5, justifyContent: 'flex-end' },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2.2, borderColor: INK, backgroundColor: '#FFFFFF' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 30, paddingHorizontal: 20, paddingTop: 22 },
  /** Where the sticker goes, over the corner of the photo. */
  slot: { position: 'absolute', right: -24, bottom: -14, width: 76, height: 76, alignItems: 'center', justifyContent: 'center' },
  stuck: { backgroundColor: '#FFFFFF', borderRadius: 38, borderWidth: 2.4, borderColor: INK, padding: 7 },
  under: { paddingHorizontal: 16, paddingTop: 32, gap: 14 },
  card: { borderRadius: 18 },
  sheet: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-around', rowGap: 6, backgroundColor: c.white, borderRadius: 18, padding: 8 },
  sticker: { width: '32%', minHeight: 98, borderRadius: 14, borderWidth: 2.2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center', gap: 5, padding: 6 },
  chosen: { backgroundColor: '#FFD65C', borderColor: INK },
  more: { backgroundColor: c.paper, borderRadius: 18, padding: 14, gap: 8 },
}))
