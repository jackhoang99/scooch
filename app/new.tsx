import { router } from 'expo-router'
import { useEffect, useMemo, useRef, useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { dishes, pays, tableLangs, vibes } from '../shared/core'
import type { Dish, Pay, TableLang, Vibe } from '../shared/core'
import { areas, cities } from '../shared/places'
import { buzz } from '../src/AskSheet'
import { dismissMode, useKeepInView, useKeyboardOpen } from '../src/keyboard'
import { offerPush } from '../src/push'
import { revive } from '../src/draft'
import type { Draft } from '../src/draft'
import { dropDraft, keepDraft, savedDraft } from '../src/drafts'
import { ArrowLeftIcon, MinusIcon, PlusIcon } from '../src/icons'
import { StoolSteps } from '../src/signupArt'
import { useData, useDo, useStore } from '../src/store'
import type { Found } from '../src/google'
import { PlacePicker } from '../src/PlacePicker'
import { INK } from '../src/badgeArt'
import { foodStickers } from '../src/foodArt'
import { Decal } from '../src/Medal'
import { WideSign } from '../src/StreetMoment'
import { TableSetup } from '../src/StreetTable'
import { c, sheet, paint } from '../src/theme'
import { Btn, Chip, Chips, Field, Round, T } from '../src/ui'
import { clockTime, day, money } from '../src/when'
import { WhenPicker, anyFree, atHour, isFree } from '../src/WhenPicker'
import { dishName, forName, forNote, payName, payNote, tableLangName, vibeName, vibeNote } from '../src/words'
import { forLook, vibeLook } from '../src/vibes'
import type { Two } from '../src/words'
import { useFrame } from '../src/frame'

const DAY = 86400_000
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
  const { height, width } = useFrame()
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => new Date(Date.now() + i * DAY).setHours(0, 0, 0, 0)), [])
  // Closed the form halfway last time? Carry on from there.
  const [old] = useState(() => revive(savedDraft(), me!.id, days, Date.now()))
  const [step, setStep] = useState(old?.step ?? 0)
  // Each step starts at the top, where the picture is.
  useEffect(() => keep.ref.current?.scrollTo({ y: 0, animated: false }), [step]) // eslint-disable-line react-hooks/exhaustive-deps
  // The furthest they've got, so going back doesn't take anything off the table.
  const [far, setFar] = useState(step)
  const [dish, setDish] = useState<Dish>(old?.dish ?? 'pho')
  const [city, setCity] = useState(old?.city ?? me!.city)
  const [area, setArea] = useState(old?.area ?? '')
  const [place, setPlace] = useState(old?.place ?? '')
  const [address, setAddress] = useState(old?.address ?? '')
  const [google, setGoogle] = useState<Found | null>(null)
  const [date, setDate] = useState(old?.date ?? days.find(anyFree) ?? days[0])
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
  const at = hour === null ? 0 : atHour(date, hour)
  const thousand = Number(amount)
  // The first thing still needed on this step, said above the grey button. Nothing missing means you can go on.
  const missing = [
    '',
    closed ? t('Chọn thành phố đã mở để tiếp tục.', 'Pick a city that’s open to go on.')
    : hour === null || !isFree(date, hour) ? t('Chọn giờ ăn nữa nhé.', 'Pick a time to go on.')
    : !area ? t('Chọn phường nữa nhé.', 'Pick a ward to go on.')
    : place.trim().length < 2 ? t('Chọn quán nữa nhé.', 'Pick the place to go on.')
    : address.trim().length < 5 ? t('Ghi địa chỉ quán, ít nhất 5 ký tự.', 'Add the address, at least 5 characters.')
    : '',
    title.trim().length < 3 ? t('Ghi chủ đề của bàn, ít nhất 3 ký tự.', 'Add a topic, at least 3 characters.') : '',
    pay !== 'treat' && !(thousand >= 10 && thousand <= 5000) ? t('Ghi số tiền mỗi người, từ 10 nghìn tới 5 triệu.', 'Add the cost each, from 10 thousand to 5 million ₫.')
    : question.trim().length < 3 ? t('Ghi một câu hỏi cho khách, ít nhất 3 ký tự.', 'Add a question for guests, at least 3 characters.')
    : '',
  ][step]
  const heads = [t('Ăn món gì?', 'What are you eating?'), t('Khi nào, ở đâu?', 'When and where?'), t('Nói chuyện gì?', 'What’s the talk?'), t('Tiền nong và câu hỏi', 'Money and one question')]

  const next = async () => {
    if (step < 3) return (setFar(Math.max(far, step + 1)), setStep(step + 1))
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
    // Close the form, sit Plans underneath, then open the new table on top: going back lands on Plans with it there.
    router.dismissAll()
    router.navigate('/plans')
    router.push(`/table/${id}`)
    offerPush('host')
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? undefined : 'height'} style={{ flex: 1, backgroundColor: c.paper }}>
      <View style={[s.top, { paddingTop: top + 10 }]}>
        <Round label={t('Quay lại', 'Back')} onPress={() => (step ? setStep(step - 1) : router.canGoBack() ? router.back() : router.replace('/'))}><ArrowLeftIcon size={22} color={c.ink} weight="bold" /></Round>
        <StoolSteps at={step} of={4} person={me!} label={t(`Bước ${step + 1} trên 4`, `Step ${step + 1} of 4`)} />
      </View>
      {/* On iPhone the list makes room for the keyboard itself and keeps the box you're typing in above it. */}
      <ScrollView {...keep} keyboardShouldPersistTaps="handled" keyboardDismissMode={dismissMode} contentContainerStyle={s.in}>
        {/* Your table, filling in as you answer. What you've already set stays when you go back a step. */}
        <TableSetup
          me={me!} dish={dish} area={area} vibe={vibe} title={title.trim()} width={width - 40} height={Math.round(Math.min(300, Math.max(212, height * 0.34)))}
          time={hour === null ? '' : `${day(at, lang)} ${clockTime(at)}`}
          seats={far >= 2 ? seats : undefined}
          cost={far < 3 ? undefined : pay === 'treat' ? t(...payName.treat) : thousand ? `${pay === 'price' ? '' : '~'}${money(thousand * 1000)}` : ''}
          question={far < 3 ? undefined : question.trim()}
        />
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
              <Pressable key={d} onPress={() => setDish(d)} accessibilityRole="button" accessibilityState={{ selected: d === dish }} style={({ pressed }) => [s.dish, d === dish && { backgroundColor: '#FFD65C', borderColor: INK }, pressed && { transform: [{ scale: 0.95 }] }]}>
                <Decal of={foodStickers[d]} tier={1} size={50} />
                {/* Always room for two lines, so picking one doesn't push the rest around. */}
                <T kind={d === dish ? 'bold' : 'small'} color={INK} numberOfLines={2} maxFontSizeMultiplier={1.15} style={{ textAlign: 'center', fontSize: 13, lineHeight: 18, letterSpacing: -0.2 }}>{t(...dishName[d])}</T>
              </Pressable>
            ))}
          </View>
        )}

        {step === 1 && (
          <>
            <WhenPicker days={days} date={date} setDate={setDate} hour={hour} setHour={setHour} mins={mins} setMins={setMins} />
            <Chips>{cities.map((c) => <Chip key={c} label={c} on={c === city} onPress={() => c !== city && (setCity(c), setArea(''), setGoogle(null), setPlace(''), setAddress(''))} />)}</Chips>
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
              <Chips>{vibes.map((v) => <Chip key={v} label={`${vibeLook[v].emoji} ${t(...vibeName[v])}`} on={v === vibe} onPress={() => setVibe(v === vibe ? null : v)} />)}</Chips>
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
            {pay !== 'treat' && <Field label={pay === 'price' ? t('Giá mỗi người, nghìn đồng', 'Price each, in thousand ₫') : t('Dự kiến mỗi người, nghìn đồng', 'Likely cost each, in thousand ₫')} value={amount} onChangeText={(a) => setAmount(a.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={4} note={amount && (thousand < 10 || thousand > 5000) ? t('Từ 10 nghìn tới 5 triệu. 80 nghĩa là 80.000₫.', 'Between 10 thousand and 5 million ₫. 80 means 80,000₫.') : thousand >= 10 ? `${money(thousand * 1000)} = ${(thousand * 1000).toLocaleString('vi-VN')}₫` : undefined} />}
            <Field label={t('Hỏi người muốn ngồi ké', 'Ask people who want a seat')} value={question} onChangeText={setQuestion} maxLength={120} />
            <Chips>{questions.map((x) => <Chip key={x[0]} label={t(...x)} onPress={() => setQuestion(t(...x))} />)}</Chips>
          </>
        )}
      </ScrollView>
      <View style={[{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: bottom + 16 }, typing && s.away]}>
        {!!missing && !busy && <T kind="small" color={c.soft} accessibilityLiveRegion="polite" style={{ textAlign: 'center', marginBottom: 8 }}>{missing}</T>}
        <WideSign label={step < 3 ? t('Tiếp', 'Next') : t('Mở bàn', 'Open the table')} onPress={() => void next()} disabled={!!missing || busy} />
      </View>
    </KeyboardAvoidingView>
  )
}

const s = sheet(() => ({
  away: { position: 'absolute', opacity: 0, pointerEvents: 'none' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 18, paddingBottom: 6 },
  in: { padding: 20, gap: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  dish: { width: 80, height: 106, borderRadius: 16, borderWidth: 2.2, borderColor: 'transparent', backgroundColor: paint.paper, alignItems: 'center', justifyContent: 'center', paddingVertical: 6, paddingHorizontal: 2, gap: 2 },
  resume: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.white, borderRadius: 16, paddingLeft: 14, paddingVertical: 4 },
  count: { flexDirection: 'row', alignItems: 'center', gap: 10 },
}))
