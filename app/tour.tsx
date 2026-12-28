import { router, useLocalSearchParams } from 'expo-router'
import { useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Animated, Platform, Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Path } from 'react-native-svg'
import type { Dish, Person, TableView } from '../shared/core'
import { areas } from '../shared/places'
import { INK, stickers } from '../src/badgeArt'
import { Deck } from '../src/Deck'
import type { DeckHandle } from '../src/Deck'
import { useFrame } from '../src/frame'
import { ArrowLeftIcon, XIcon } from '../src/icons'
import { Decal } from '../src/Medal'
import { CART, Cart, Polaroid, Rope, StoolRow } from '../src/momentArt'
import { Appear, useLoop } from '../src/motion'
import { SignButton } from '../src/SignButton'
import { StoolSteps } from '../src/signupArt'
import { play } from '../src/sound'
import { useStore } from '../src/store'
import { Says, StreetPicture, WideSign } from '../src/StreetMoment'
import { StreetTable } from '../src/StreetTable'
import { c, sheet } from '../src/theme'
import { Round, T } from '../src/ui'

const someone = (id: string, name: string, mascot: Person['mascot'], color: Person['color'], birthYear: number, foods: Dish[]): Person => ({
  id, name, username: name.toLowerCase(), mascot, color, birthYear, foods, diets: [], avoid: '', talk: 2, languages: ['vi'], prompts: [], work: '', home: '', sign: '', mbti: '', spice: 0, drinks: 0, picks: [], meals: 3, absent: 0, lateCancels: 0, stickers: {},
})
// Made up, for practice: these tables aren't real, and nobody hears about a swipe here.
const linh = someone('tour-a', 'Linh', 'cat', 'red', 1999, ['pho'])
const khoa = someone('tour-b', 'Khoa', 'frog', 'blue', 1998, ['oc'])
const mai = someone('tour-c', 'Mai', 'chick', 'green', 2000, ['caphe'])
const DAY = 86_400_000
const SLIDES = 5

/** How Scooch works: two practice swipes, then what happens after. Shown once after sign-up, and any time from Settings. */
export default function Tour() {
  const { t, me } = useStore()
  const { first } = useLocalSearchParams<{ first?: string }>()
  const { top, bottom } = useSafeAreaInsets()
  const { width } = useFrame()
  const [at, setAt] = useState(0)
  const [wrong, setWrong] = useState(false)
  const [room, setRoom] = useState(0)
  const deck = useRef<DeckHandle>(null)
  // Fixed when the page opens, so a card doesn't change its time under your finger.
  const [seven] = useState(() => new Date(Date.now() + DAY).setHours(19, 0, 0, 0))
  if (!me) return null

  const area = areas[me.city][0]
  const table = (id: string, dish: Dish, title: string, question: string, people: Person[], amount: number): TableView => ({
    id, dish, title, city: me.city, area: areas[me.city][Number(id.slice(-1)) % areas[me.city].length], at: seven, seats: 4, pay: 'each', amount, womenOnly: false, question, lang: 'both',
    host: people[0], people, mine: 'none', over: false, where: null, rated: false, spots: [], sharing: false, chat: null, confirmed: [], asks: [], standby: 0, toThank: [], friends: [], payTo: null, paid: [], plus: null,
  })
  const cards = [
    table('tour-0', 'pho', t('Phở tối, thêm một ghế', 'Evening phở, one more stool'), t('Bạn ăn phở với gì?', 'What do you put in your phở?'), [linh, khoa], 60_000),
    table('tour-1', 'oc', t('Ốc và chuyện trên trời dưới đất', 'Snails and small talk'), t('Món ốc bạn mê nhất?', 'Which snail dish do you love most?'), [khoa, mai], 120_000),
    table('tour-2', 'caphe', t('Cà phê sáng cuối tuần', 'Weekend morning coffee'), t('Đen hay sữa?', 'Black or with milk?'), [mai, linh], 40_000),
  ]
  const leave = () => {
    // On a phone, the permissions page comes right after, the first time.
    if (first && Platform.OS !== 'web') return router.replace('/allow')
    return router.canGoBack() ? router.back() : router.replace('/')
  }
  const next = () => (at < SLIDES - 1 ? (setWrong(false), setAt(at + 1)) : leave())
  const back = () => {
    if (at === 1) deck.current?.rewind()
    setWrong(false)
    setAt(at - 1)
  }
  const swiping = at < 2
  const want = at === 0 ? 1 : -1
  const swiped = (_: TableView, dir: 1 | -1) => {
    // The other way: the card comes back by itself, and the words say which way to go.
    if (dir !== want) return setWrong(true)
    play('pop')
    next()
  }
  // What to do, one short step to a line.
  const words: [string, string[]][] = [
    [t('Vuốt phải để vào', 'Swipe right to join'), [t('Kéo thẻ sang phải, hoặc bấm Xin ghế', 'Drag the card right, or tap Join'), t('Bàn mở ra, bạn xin một ghế ở đó', 'The table opens: ask for a stool')]],
    [t('Vuốt trái để qua', 'Swipe left to pass'), [t('Kéo thẻ sang trái, hoặc bấm dấu X', 'Drag the card left, or tap the X'), t('Xem bàn tiếp theo. Không ai biết đâu', 'See the next table. Nobody is told')]],
    [t('Chờ chủ bàn gật', 'Wait for a yes'), [t('Trả lời câu hỏi của chủ bàn', 'Answer the host’s question'), t('Chủ bàn đồng ý cho bạn ngồi', 'The host says you can sit'), t('Xem địa chỉ và chat ở mục Kèo', 'Get the address and chat in Plans')]],
    [t('Tặng nhau sticker', 'Swap stickers'), [t('Đi ăn cùng nhau', 'Go and eat together'), t('Ăn xong, tặng mỗi người một sticker', 'After, give each person a sticker'), t('Xem huy hiệu của bạn ở mục Tôi', 'Find the badges you earn in You')]],
    [t('Tự mở một bàn', 'Host your own'), [t('Bấm Mở bàn ở thanh dưới', 'Tap Host in the bottom bar'), t('Chọn món, chỗ ăn và số ghế', 'Pick a dish, a place and stools'), t('Chọn ai được ngồi cùng bạn', 'Choose who gets to sit with you')]],
  ]
  const [title, steps] = words[at]
  const inner = width - 40
  const mine = { ...me, id: me.id }
  const scenes: ReactNode[] = [
    null,
    null,
    <StreetPicture key="yes" dish="pho" area={area} height={Math.min(room, 480)}>
      {(w) => (
        <View style={{ width: w, flex: 1, justifyContent: 'space-between' }}>
          {room > 210 ? <Says text={t(`Ngồi đi ${me.name}, còn ghế!`, `Sit down ${me.name}, there’s room!`)} at={w / 10} /> : <View />}
          <StoolRow people={[linh, khoa, mai, mine]} seats={5} width={w} scooch />
        </View>
      )}
    </StreetPicture>,
    <View key="after" style={{ width: inner, alignItems: 'center' }}>
      <View style={{ position: 'absolute', top: 0, left: -20 }}><Rope width={width} /></View>
      <View style={{ marginTop: 44 }}><Polaroid people={[linh, mine, khoa, mai]} area={area} dish="oc" width={Math.min(inner * 0.72, Math.max(150, (room - 150) * 1.1), 290)} caption={t('Bữa đầu tiên', 'First meal')} by="peg" tilt={-3} /></View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 8 }}>
        {(['dishes', 'friends', 'snails'] as const).map((b, i) => <View key={b} style={{ transform: [{ rotate: `${[-8, 3, 9][i]}deg` }] }}><Decal live seed={i} of={stickers[b]} tier={3 - i} size={Math.min(88, inner / 4)} /></View>)}
      </View>
    </View>,
    <StreetPicture key="host" dish="banhmi" area={area} height={Math.min(room, 480)}>
      {(w) => <Cart width={Math.min(w, (Math.min(room, 480) - 30) / CART)} sign={t(`Bàn ${me.name}`, `${me.name}’s`)} dish={me.foods[0]} />}
    </StreetPicture>,
  ]

  return (
    <View style={{ flex: 1, backgroundColor: c.paper, paddingTop: top + 8, paddingBottom: bottom + 14 }}>
      <View style={s.top}>
        {at > 0 && <Round label={t('Quay lại', 'Back')} onPress={back}><ArrowLeftIcon size={22} color={c.ink} weight="bold" /></Round>}
        <StoolSteps at={at} of={SLIDES} person={me} label={t(`Trang ${at + 1} trên ${SLIDES}`, `Page ${at + 1} of ${SLIDES}`)} />
        <Pressable onPress={leave} accessibilityRole="button" hitSlop={12} style={{ minHeight: 44, justifyContent: 'center' }}><T kind="bold">{t('Bỏ qua', 'Skip')}</T></Pressable>
      </View>
      <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 12 }}>
        <Appear key={at} style={{ gap: 5 }}>
          <T kind="big" style={{ fontSize: 25, lineHeight: 35 }} numberOfLines={1} adjustsFontSizeToFit>{title}</T>
          {steps.map((words, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 28 }}>
              <View style={s.number}><T kind="bold" color={INK} maxFontSizeMultiplier={1.1} style={{ fontSize: 13, lineHeight: 18 }}>{i + 1}</T></View>
              <T kind={i ? undefined : 'bold'} accessibilityLiveRegion={i ? undefined : 'polite'} style={{ flex: 1, fontSize: width < 350 ? 13.5 : 15, lineHeight: 21 }}>{!i && wrong ? (want === 1 ? t('Ngược rồi! Kéo thẻ sang phải nhé', 'Other way! Drag the card right') : t('Ngược rồi! Kéo thẻ sang trái nhé', 'Other way! Drag the card left')) : words}</T>
            </View>
          ))}
        </Appear>
      </View>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }} onLayout={(e) => setRoom(e.nativeEvent.layout.height)}>
        {room > 0 && (swiping ? (
          <>
            {/* The faces and stools on a practice card don't lead anywhere, so only the swipe is live. */}
            <Deck ref={deck} items={cards.slice(at)} keyOf={(x) => x.id} width={width - 24} height={room} yes={t('XIN GHẾ', 'SCOOCH')} no={t('ĐỂ SAU', 'PASS')} onSwipe={swiped}
              render={(x) => <View pointerEvents="none"><StreetTable table={x} height={room} width={width - 24} far={null} /></View>} />
            <Finger key={at} dir={want} far={width * 0.3} />
          </>
        ) : <Appear key={at} style={{ width: inner }}>{scenes[at]}</Appear>)}
      </View>
      {swiping ? (
        // The same two signs that sit under the real cards.
        <View style={s.signs}>
          <SignButton label={t('Để sau', 'Pass')} size={64} paint="#FFFFFF" rim="#F2402F" disabled={at === 0} onPress={() => deck.current?.swipe(-1)}><XIcon size={30} color="#D42A1A" weight="bold" /></SignButton>
          <SignButton label={t('Xin ngồi ké', 'Scooch in')} size={64} wide={122} paint="#0E8A57" rim="#FFFFFF" disabled={at === 1} onPress={() => deck.current?.swipe(1)}><T kind="bold" color="#FFFFFF" maxFontSizeMultiplier={1.15} style={{ fontSize: 18, lineHeight: 25 }}>{t('Xin ghế', 'Join')}</T></SignButton>
        </View>
      ) : (
        <View style={{ paddingHorizontal: 20, paddingTop: 14 }}>
          <WideSign label={at < SLIDES - 1 ? t('Tiếp', 'Next') : first ? t('Xem bàn nào còn chỗ', 'See who has room') : t('Xong', 'Done')} onPress={next} />
        </View>
      )}
    </View>
  )
}

/** A hand sliding the way to go, over and over, until the card has gone. */
function Finger({ dir, far }: { dir: 1 | -1; far: number }) {
  const { t, still } = useLoop(2400)
  const move = still ? undefined : {
    opacity: t.interpolate({ inputRange: [0, 0.12, 0.62, 0.78, 1], outputRange: [0, 1, 1, 0, 0] }),
    transform: [{ translateX: t.interpolate({ inputRange: [0, 0.18, 0.62, 1], outputRange: [-dir * far * 0.5, -dir * far * 0.5, dir * far * 0.7, dir * far * 0.7] }) }],
  }
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', bottom: '14%' }, move]}>
      <Svg width={92} height={92} viewBox="0 0 92 92">
        <Path d={dir === 1 ? 'M44 14H76M66 5L77 14L66 23' : 'M48 14H16M26 5L15 14L26 23'} fill="none" stroke="#FFFFFF" strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" />
        <Path d={dir === 1 ? 'M44 14H76M66 5L77 14L66 23' : 'M48 14H16M26 5L15 14L26 23'} fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M34 66V34Q34 27 40 27Q46 27 46 34V50Q47 45 52 46Q56 47 56 52Q58 48 62 50Q66 51 66 56Q69 53 72 56Q74 58 74 63V70Q74 88 56 88H50Q42 88 37 80L25 64Q22 58 27 56Q31 55 34 60Z" fill="#FFF9E8" stroke={INK} strokeWidth={2.8} strokeLinejoin="round" />
        <Path d="M46 50V60M56 52V61M66 56V63" stroke={INK} strokeWidth={2.6} strokeLinecap="round" />
      </Svg>
    </Animated.View>
  )
}

const s = sheet(() => ({
  top: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18 },
  number: { width: 25, height: 25, borderRadius: 13, borderWidth: 2.2, borderColor: INK, backgroundColor: '#FFD65C', alignItems: 'center', justifyContent: 'center' },
  signs: { flexDirection: 'row', justifyContent: 'center', gap: 18, paddingTop: 14 },
}))
