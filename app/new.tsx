import { router } from 'expo-router'
import { useEffect, useMemo, useRef, useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { dishes, lengths, pays, tableLangs, vibes } from '../shared/core'
import type { Dish, Pay, TableLang, Vibe } from '../shared/core'
import { areas, cities } from '../shared/places'
import { buzz } from '../src/AskSheet'
import { dismissMode, useKeepInView, useKeyboardOpen } from '../src/keyboard'
import { offerPush } from '../src/push'
import { revive } from '../src/draft'
import type { Draft } from '../src/draft'
import { dropDraft, keepDraft, savedDraft } from '../src/drafts'
import { dishArt } from '../src/art'
import { ArrowLeftIcon, MinusIcon, PlusIcon } from '../src/icons'
import { useData, useDo, useStore } from '../src/store'
import type { Found } from '../src/google'
import { PlacePicker } from '../src/PlacePicker'
import { TableArt } from '../src/TableArt'
import { Tint } from '../src/motion'
import { c, sheet } from '../src/theme'
import { Btn, Chip, Chips, Field, Pic, Round, T } from '../src/ui'
import { clockTime, day, long, money } from '../src/when'
import { dishName, forName, forNote, payName, payNote, tableLangName, vibeName, vibeNote } from '../src/words'
import { forLook, vibeLook } from '../src/vibes'
import type { Two } from '../src/words'
import { useFrame } from '../src/frame'

const DAY = 86400_000
const hours = [7, 8, 9, 10, 11, 11.5, 12, 12.5, 13, 14, 15, 16, 17, 18, 18.5, 19, 19.5, 20, 20.5, 21, 21.5, 22, 22.5, 23, 23.5]
const topics: Two[] = [
  ['Ăn trưa, không nói chuyện công việc', 'Lunch, no work talk'], ['Mới chuyển tới thành phố này', 'New in town'], ['Kể chuyện đi làm đầu tiên', 'First job stories'], ['Phim đang chiếu và popcorn', 'Films and popcorn'],
]
const questions: Two[] = [
  ['Món tủ của bạn là gì?', 'What’s your signature dish?'], ['Dạo này bạn mê cái gì?', 'What are you into lately?'], ['Kể mình nghe một điều bất ngờ về bạn', 'Tell me something surprising about you'],
]

/** Starting over draws the whole form afresh. */
export default function New() {
  const [round, setRound] = useState(0)
  return <Form key={round} onRestart={() => (dropDraft(), setRound(round + 1))} />
}

/** Hosting builds a real table as you go: dish, then place, then stools. */
function Form({ onRestart }: { onRestart: () => void }) {
  const { t, lang, me, call } = useStore()
  const { go, busy } = useDo()
  const { top, bottom } = useSafeAreaInsets()
  const typing = useKeyboardOpen()
  const keep = useKeepInView()
  const { height } = useFrame()
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => new Date(Date.now() + i * DAY).setHours(0, 0, 0, 0)), [])
  // Closed the form halfway last time? Carry on from there.
  const [old] = useState(() => revive(savedDraft(), me!.id, days, Date.now()))
  const [step, setStep] = useState(old?.step ?? 0)
  const [dish, setDish] = useState<Dish>(old?.dish ?? 'pho')
  const [city, setCity] = useState(old?.city ?? me!.city)
  const [area, setArea] = useState(old?.area ?? '')
  const [place, setPlace] = useState(old?.place ?? '')
  const [address, setAddress] = useState(old?.address ?? '')
  const [google, setGoogle] = useState<Found | null>(null)
  const [date, setDate] = useState(old?.date ?? days[0])
  const [hour, setHour] = useState<number | null>(old?.hour ?? null)
  const [mins, setMins] = useState(old?.mins ?? 120)
  const [title, setTitle] = useState(old?.title ?? '')
  const [seats, setSeats] = useState(old?.seats ?? 4)
  const [womenOnly, setWomenOnly] = useState(me!.gender === 'woman' && !!old?.womenOnly)
  const [lgbtq, setLgbtq] = useState(!!old?.lgbtq && !womenOnly)
  const [pay, setPay] = useState<Pay>(old?.pay ?? 'each')
  const [amount, setAmount] = useState(old?.amount ?? '60')
  const [question, setQuestion] = useState(old?.question ?? '')
  const [talk, setTalk] = useState<TableLang>(old?.talk ?? (me!.languages.includes('vi') ? 'vi' : 'en'))
  const [vibe, setVibe] = useState<Vibe | null>(old?.vibe ?? null)
  // Kept as you go. A place from Google is left out, since its details aren't ours to store: it gets picked again.
  const draft = JSON.stringify({
    step, dish, city, area, place: google ? '' : place, address: google ? '' : address, date, hour, title, seats, womenOnly, lgbtq, pay, amount, question, talk, vibe, mins,
  } satisfies Draft)
  const first = useRef(draft)
  const opened = useRef(false)
  useEffect(() => {
    if (draft !== first.current && !opened.current) keepDraft(me!.id, JSON.parse(draft) as Draft)
  }, [draft, me!.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const { data: here } = useData('tables', { city })
  const closed = here?.cityOpen === false
  // Scooch nights: Wednesday and Saturday dinners, Sunday lunch. Everyone looks there first.
  const nights = days.flatMap((d) => {
    const w = new Date(d).getDay()
    const h = w === 3 || w === 6 ? 19 : w === 0 ? 11.5 : null
    return h !== null && new Date(d).setHours(Math.floor(h), (h % 1) * 60) > Date.now() + 20 * 60_000 ? [[d, h] as const] : []
  })

  const at = hour === null ? 0 : new Date(date).setHours(Math.floor(hour), (hour % 1) * 60)
  const free = (h: number) => new Date(date).setHours(Math.floor(h), (h % 1) * 60) > Date.now() + 20 * 60_000
  const thousand = Number(amount)
  const ok = [
    true,
    !closed && hour !== null && free(hour) && !!area && place.trim().length >= 2 && address.trim().length >= 5,
    title.trim().length >= 3,
    question.trim().length >= 3 && (pay === 'treat' || (thousand >= 10 && thousand <= 5000)),
  ][step]
  const heads = [t('Ăn món gì?', 'What are you eating?'), t('Khi nào, ở đâu?', 'When and where?'), t('Nói chuyện gì?', 'What’s the talk?'), t('Tiền nong và câu hỏi', 'Money and one question')]

  const next = async () => {
    if (step < 3) return setStep(step + 1)
    let id = ''
    const done = await go(async () => {
      // Only a Google place the host didn't rename keeps its id and coordinates.
      const where = google && google.name.slice(0, 60) === place ? { placeId: google.placeId, lat: google.lat, lng: google.lng } : {}
      id = (await call('host', { dish, title, city, area, place, address, at, seats, pay, amount: pay === 'treat' ? 0 : Math.round(thousand) * 1000, womenOnly, lgbtq, question, lang: talk, vibe, mins, ...where })).id
    }, ['Đang mở bàn…', 'Opening your table…'])
    if (!done) return
    opened.current = true
    dropDraft()
    buzz('success')
    router.replace(`/table/${id}`)
    offerPush('host')
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? undefined : 'height'} style={{ flex: 1, backgroundColor: c.ground[dish] }}>
      <Tint color={c.ground[dish]} />
      <View style={[s.top, { paddingTop: top + 10 }]}>
        <Round label={t('Quay lại', 'Back')} onPress={() => (step ? setStep(step - 1) : router.canGoBack() ? router.back() : router.replace('/'))}><ArrowLeftIcon size={22} color={c.ink} weight="bold" /></Round>
        <View style={s.dots} accessibilityLabel={t(`Bước ${step + 1} trên 4`, `Step ${step + 1} of 4`)}>{[0, 1, 2, 3].map((i) => <View key={i} style={[s.dot, i <= step && { backgroundColor: c.ink }]} />)}</View>
      </View>
      {/* On iPhone the list makes room for the keyboard itself and keeps the box you're typing in above it. */}
      <ScrollView key={step} {...keep} keyboardShouldPersistTaps="handled" keyboardDismissMode={dismissMode} contentContainerStyle={s.in}>
        {step !== 1 && (
          <View style={{ alignItems: 'center' }}>
            <TableArt size={step === 3 ? Math.min(170, height * 0.19) : Math.min(270, height * 0.3)} dish={dish} people={[me!]} seats={seats} />
          </View>
        )}
        {old && step === old.step && (
          <View style={s.resume}>
            <T style={{ flex: 1 }}>{t('Tiếp tục bàn bạn đang mở dở.', 'Picking up where you left off.')}</T>
            <Btn tone="plain" label={t('Làm lại từ đầu', 'Start over')} disabled={busy} onPress={onRestart} style={{ minHeight: 44 }} />
          </View>
        )}
        <T kind="big">{heads[step]}</T>

        {step === 0 && (
          <View style={s.grid}>
            {dishes.map((d) => (
              <Pressable key={d} onPress={() => setDish(d)} accessibilityRole="button" accessibilityState={{ selected: d === dish }} style={[s.dish, d === dish && { backgroundColor: c.ink }]}>
                <Pic art={dishArt[d]} size={46} />
                <T kind="small" color={d === dish ? c.white : c.ink} style={{ textAlign: 'center', fontSize: 13, letterSpacing: -0.2 }}>{t(...dishName[d])}</T>
              </Pressable>
            ))}
          </View>
        )}

        {step === 1 && (
          <>
            {nights.length > 0 && (
              <View style={{ gap: 8 }}>
                <T kind="bold">{t('Đêm Scooch: nhiều người tìm bàn nhất', 'Scooch nights: when most people look')}</T>
                <Chips>
                  {nights.map(([d, h]) => (
                    <Chip key={d} label={`${day(d, lang)} ${clockTime(new Date(d).setHours(Math.floor(h), (h % 1) * 60))}`} on={d === date && h === hour} onPress={() => (setDate(d), setHour(h))} />
                  ))}
                </Chips>
              </View>
            )}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.bleed} contentContainerStyle={s.strip}>
              {days.map((d) => <Chip key={d} label={day(d, lang)} on={d === date} onPress={() => setDate(d)} />)}
            </ScrollView>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.bleed} contentContainerStyle={s.strip}>
              {hours.filter(free).map((h) => <Chip key={h} label={clockTime(new Date(date).setHours(Math.floor(h), (h % 1) * 60))} on={h === hour} onPress={() => setHour(h)} />)}
              {!hours.some(free) && <T>{t('Hôm nay trễ rồi, chọn ngày khác nhé.', 'Too late for today. Pick another day.')}</T>}
            </ScrollView>
            <View style={{ gap: 8 }}>
              <T kind="bold">{t('Ăn trong bao lâu?', 'How long will it be?')}</T>
              <Chips>{lengths.map((m) => <Chip key={m} label={long(m * 60_000, lang)} on={m === mins} onPress={() => setMins(m)} />)}</Chips>
              {hour !== null && <T kind="small" color={c.soft}>{t(`${clockTime(at)} tới khoảng ${clockTime(at + mins * 60_000)}. Xong sớm thì bạn kết thúc bữa ăn lúc nào cũng được.`, `${clockTime(at)} to about ${clockTime(at + mins * 60_000)}. You can end it sooner once it has started.`)}</T>}
            </View>
            <Chips>{cities.map((c) => <Chip key={c} label={c} on={c === city} onPress={() => (setCity(c), setArea(''), setGoogle(null))} />)}</Chips>
            {closed ? (
              <T kind="bold">{t(`Scooch chưa mở ở ${city}. Đã có ${here?.waiting ?? 0} người chờ, sắp rồi!`, `Scooch isn’t open in ${city} yet. ${here?.waiting ?? 0} people are waiting, soon!`)}</T>
            ) : (
              <Chips>{areas[city].map((a) => <Chip key={a} label={a} on={a === area} onPress={() => setArea(a)} />)}</Chips>
            )}
            {!closed && <PlacePicker city={city} area={area} dish={dish} picked={google} onPick={setGoogle} place={place} setPlace={setPlace} address={address} setAddress={setAddress} />}
          </>
        )}

        {step === 2 && (
          <>
            <Field label={t('Chủ đề của bàn', 'The table’s topic')} value={title} onChangeText={setTitle} maxLength={60} />
            <Chips>{topics.map((x) => <Chip key={x[0]} label={t(...x)} onPress={() => setTitle(t(...x))} />)}</Chips>
            <View style={s.count}>
              <T kind="bold" style={{ flex: 1 }}>{t(`${seats} ghế, tính cả bạn`, `${seats} stools, including yours`)}</T>
              <Round label={t('Bớt ghế', 'Fewer stools')} disabled={seats <= 2} onPress={() => setSeats(seats - 1)}><MinusIcon size={20} color={c.ink} weight="bold" /></Round>
              <Round label={t('Thêm ghế', 'More stools')} disabled={seats >= 8} onPress={() => setSeats(seats + 1)}><PlusIcon size={20} color={c.ink} weight="bold" /></Round>
            </View>
            <View style={{ gap: 8 }}>
              <T kind="bold">{t('Bàn nói tiếng gì?', 'What will the table speak?')}</T>
              <Chips>{tableLangs.map((l) => <Chip key={l} label={t(...tableLangName[l])} on={l === talk} onPress={() => setTalk(l)} />)}</Chips>
            </View>
            <View style={{ gap: 8 }}>
              <T kind="bold">{t('Không khí của bàn', 'The table’s vibe')}</T>
              <Chips>{vibes.map((v) => <Chip key={v} label={`${vibeLook[v].emoji} ${t(...vibeName[v])}`} on={v === vibe} onPress={() => setVibe(v === vibe ? null : v)} style={v === vibe ? { backgroundColor: vibeLook[v].color } : undefined} />)}</Chips>
              <T kind="small" color={c.soft}>{vibe ? t(...vibeNote[vibe]) : t('Không bắt buộc. Giúp mọi người biết bàn có hợp với mình không.', 'Optional. Helps people know if the table is for them.')}</T>
            </View>
            <View style={{ gap: 8 }}>
              <T kind="bold">{t('Bàn dành cho ai?', 'Who’s it for?')}</T>
              <Chips>
                <Chip label={t('Mọi người', 'Everyone')} on={!womenOnly && !lgbtq} onPress={() => (setWomenOnly(false), setLgbtq(false))} />
                {me!.gender === 'woman' && <Chip label={t(...forName.women)} look={forLook.women} on={womenOnly} onPress={() => (setWomenOnly(true), setLgbtq(false))} />}
                <Chip label="LGBTQ+" look={forLook.lgbtq} on={lgbtq} onPress={() => (setLgbtq(true), setWomenOnly(false))} />
              </Chips>
              <T kind="small" color={c.soft}>{womenOnly ? t(...forNote.women) : lgbtq ? t(...forNote.lgbtq) : t('Ai cũng xin ngồi được.', 'Anyone can ask to join.')}</T>
            </View>
          </>
        )}

        {step === 3 && (
          <>
            <View style={{ gap: 8 }}>
              <Chips>{pays.map((p) => <Chip key={p} label={t(...payName[p])} on={p === pay} onPress={() => setPay(p)} />)}</Chips>
              <T kind="small">{t(...payNote[pay])}</T>
            </View>
            {pay !== 'treat' && <Field label={pay === 'price' ? t('Giá mỗi người, nghìn đồng', 'Price each, in thousand ₫') : t('Dự kiến mỗi người, nghìn đồng', 'Likely cost each, in thousand ₫')} value={amount} onChangeText={(a) => setAmount(a.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={4} note={thousand >= 10 ? `${money(thousand * 1000)} = ${(thousand * 1000).toLocaleString('vi-VN')}₫` : undefined} />}
            <Field label={t('Hỏi người muốn ngồi ké', 'Ask people who want a seat')} value={question} onChangeText={setQuestion} maxLength={120} />
            <Chips>{questions.map((x) => <Chip key={x[0]} label={t(...x)} onPress={() => setQuestion(t(...x))} />)}</Chips>
          </>
        )}
      </ScrollView>
      <View style={[{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: bottom + 16 }, typing && s.away]}>
        <Btn label={step < 3 ? t('Tiếp', 'Next') : t('Mở bàn', 'Open the table')} onPress={next} disabled={!ok || busy} />
      </View>
    </KeyboardAvoidingView>
  )
}

const s = sheet(() => ({
  away: { position: 'absolute', opacity: 0, pointerEvents: 'none' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 18, paddingBottom: 6 },
  dots: { flex: 1, flexDirection: 'row', gap: 6, paddingRight: 8 },
  dot: { flex: 1, height: 8, borderRadius: 4, backgroundColor: '#FFFFFF99' },
  in: { padding: 20, gap: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  dish: { width: 80, minHeight: 92, borderRadius: 20, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center', paddingVertical: 6, paddingHorizontal: 2, gap: 2 },
  bleed: { marginHorizontal: -20, flexGrow: 0 },
  strip: { paddingHorizontal: 20, gap: 8 },
  resume: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.frost, borderRadius: 18, paddingLeft: 14, paddingVertical: 4 },
  count: { flexDirection: 'row', alignItems: 'center', gap: 10 },
}))
