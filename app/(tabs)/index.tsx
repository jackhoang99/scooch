import { router, useIsFocused } from 'expo-router'
import { sentAsks } from '../../src/AskSheet'
import { useDeferredValue, useEffect, useRef, useState } from 'react'
import { FlatList, Keyboard, Pressable, RefreshControl, ScrollView, View } from 'react-native'
import Svg, { Circle, Path } from 'react-native-svg'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ASK_CUTOFF, allowed } from '../../shared/core'
import type { Me, StoryView, TableView } from '../../shared/core'
import { cities } from '../../shared/places'
import { extra } from '../../src/art'
import { INK } from '../../src/badgeArt'
import { Deck } from '../../src/Deck'
import type { DeckHandle } from '../../src/Deck'
import { distanceTo, findMe, useHere } from '../../src/here'
import { ArrowUUpLeftIcon, CardsIcon, CaretDownIcon, MagnifyingGlassIcon, ListBulletsIcon, MapPinIcon, MapTrifoldIcon, XIcon } from '../../src/icons'
import { CityMap } from '../../src/CityMap'
import { Appear, Bone, Pulse, Rise } from '../../src/motion'
import { useData, usePull, useStore } from '../../src/store'
import { useLive } from '../../src/liveMode'
import { LiveTable } from '../../src/LiveTable'
import { StoryMenu } from '../../src/PostMenu'
import { SignButton } from '../../src/SignButton'
import { StreetRow } from '../../src/StreetRow'
import { StreetTable, price } from '../../src/StreetTable'
import { useSaved } from '../../src/saved'
import { byArea, matches } from '../../src/search'
import { useTop } from '../../src/top'
import { c, sheet, body } from '../../src/theme'
import { INPUT, Btn, Chip, Chips, Input, Pic, Sheet, Stuck, T } from '../../src/ui'
import { clockTime, day } from '../../src/when'
import { plural } from '../../src/words'
import { useFrame } from '../../src/frame'
import { forLook } from '../../src/vibes'
import { AlertButton } from '../../src/TableAlert'

/** Room under the cards for the row of buttons. */
const ACTIONS = 92
const filters = {
  women: ['Chỉ nữ', 'Girls only', (x: TableView) => x.womenOnly],
  lgbtq: ['LGBTQ+', 'LGBTQ+', (x: TableView) => !!x.lgbtq],
  friends: ['Có bạn ăn', 'Food friends', (x: TableView) => x.friends.length > 0],
  likes: ['Món mình thích', 'Food I like', (x: TableView, me: Me) => me.foods.includes(x.dish)],
  today: ['Hôm nay', 'Today', (x: TableView) => new Date(x.at).toDateString() === new Date().toDateString()],
  weekend: ['Cuối tuần', 'This weekend', (x: TableView) => {
    // The coming Saturday and Sunday, or today and tomorrow when it already is the weekend.
    const d = new Date(x.at), now = new Date()
    const toSunday = (7 - now.getDay()) % 7
    const sunday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + toSunday, 23, 59)
    return (d.getDay() === 6 || d.getDay() === 0) && d.getTime() <= sunday.getTime()
  }],
  cheap: ['Dưới 70k', 'Under 70k', (x: TableView) => x.amount <= 70_000],
  small: ['Bàn nhỏ', 'Small tables', (x: TableView) => x.seats <= 4],
  english: ['Nói tiếng Anh', 'English OK', (x: TableView) => x.lang !== 'vi'],
} as const
type Filter = keyof typeof filters
/** "Today" and "This weekend", like "Girls only" and "LGBTQ+", replace each other rather than stacking, which would match nothing. */
const apart = { today: 'weekend', weekend: 'today', women: 'lgbtq', lgbtq: 'women' } as const

/** Home: the live table while you're at a meal, otherwise every table to scooch into. */
export default function Home() {
  const { table, focused } = useLive()
  const [menu, setMenu] = useState<StoryView | null>(null)
  if (focused && table)
    return (
      <>
        <LiveTable table={table} onMenu={setMenu} />
        <StoryMenu story={menu} onClose={() => setMenu(null)} />
      </>
    )
  return <Discover />
}

function Discover() {
  const { me, t, say } = useStore()
  const { top } = useSafeAreaInsets()
  const { width } = useFrame()
  const [city, setCity] = useState(me!.city)
  // Moving to another city in your profile moves this screen too.
  useEffect(() => setCity(me!.city), [me!.city]) // eslint-disable-line react-hooks/exhaustive-deps
  const [picking, setPicking] = useState(false)
  const [on, setOn] = useState<Filter[]>([])
  // A hidden screen measures 0 tall: ignoring that keeps the deck (and its animations) as they were when you come back.
  const [height, setHeight] = useState(0)
  // The district whose tables are listed, after tapping its pin.
  const [district, setDistrict] = useState<string | null>(null)
  const [near, setNear] = useState(false)
  const [mode, setMode] = useState<'cards' | 'list' | 'map'>('cards')
  const mapped = mode === 'map'
  const { pulling, pull } = usePull()
  const list = useTop<FlatList<TableView>>('index')
  // Tables swiped past this visit, newest last, so the last one can come back.
  const [seen, setSeen] = useState<string[]>([])
  const deck = useRef<DeckHandle>(null)
  const here = useHere()
  const { data, problem } = useData('tables', { city })
  const { isSaved } = useSaved()
  const [searching, setSearching] = useState(false)
  const [query, setQuery] = useState('')
  const [savedOnly, setSavedOnly] = useState(false)
  // The list follows a beat behind, so typing stays quick however many tables there are.
  const looking = useDeferredValue(query)
  const narrowed = on.length > 0 || savedOnly || query.trim() !== ''
  const clear = () => (setOn([]), setSavedOnly(false), setQuery(''), setSearching(false))
  // Only tables you can still ask for (asks close an hour before), plus ones you're waiting on.
  // An ask that ran out or was turned down is done with; it doesn't come back round.
  const filtered = data?.open.filter((x) => (x.mine === 'none' ? x.at - ASK_CUTOFF > Date.now() : x.mine === 'waiting' || x.mine === 'standby') && on.every((f) => filters[f][2](x, me!)) && (!savedOnly || isSaved(x.id)) && matches(x, looking))
  // Nearest first, by neighbourhood: the real place stays hidden until you have a seat.
  const shown = near && here && filtered ? [...filtered].sort((a, b) => (distanceTo(here, a) ?? Infinity) - (distanceTo(here, b) ?? Infinity)) : filtered
  const inDistrict = district ? (shown ?? []).filter((x) => x.area === district) : []
  const nearMe = async () => {
    if (near) return setNear(false)
    if (await findMe(true)) setNear(true)
    else say('location')
  }
  // The cards are for deciding, so tables you've already asked for live in Plans instead, and ones you can't join stay in the list and map.
  const left = shown?.filter((x) => !seen.includes(x.id) && x.mine === 'none' && (allowed(x, me!.gender) || on.includes('women'))) ?? []
  const card = height - ACTIONS
  // Right asks for a stool (or opens a table you can't ask at). Left passes for now.
  const swiped = (x: TableView, dir: 1 | -1) => {
    setSeen((v) => [...v, x.id])
  }
  // Right opens the table, to look it over and scooch in from there: at once, as the card starts to fly, so the page turns in right behind it.
  const leaving = (x: TableView, dir: 1 | -1) => {
    if (dir === -1) return
    pending.current = x.id
    router.push(`/table/${x.id}?from=swipe`)
  }
  const rewind = () => {
    if (!seen.length) return
    deck.current?.rewind()
    setSeen((v) => v.slice(0, -1))
  }
  // Back from a swiped table without asking: it goes back on top of the cards.
  const pending = useRef<string | null>(null)
  const focused = useIsFocused()
  useEffect(() => {
    const id = pending.current
    if (!focused || !id) return
    pending.current = null
    if (!sentAsks.has(id) && data?.open.find((x) => x.id === id)?.mine === 'none' && seen.at(-1) === id) rewind()
  }, [focused]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <View style={{ flex: 1, paddingTop: top + 6 }}>
      <View style={s.head}>
        <Pressable onPress={() => setPicking(true)} accessibilityRole="button" accessibilityLabel={t(`Thành phố: ${city}. Đổi`, `City: ${city}. Change`)} style={s.city}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <MapPinIcon size={20} color={c.ink} weight="fill" />
            <T kind="title" numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1} style={{ fontSize: 22, lineHeight: 31, flexShrink: 1 }}>{city}</T>
            <CaretDownIcon size={16} color={c.ink} weight="bold" />
          </View>
          {data && data.cityOpen && data.tonight.tables > 0 && (
            <View style={s.live}>
              <Pulse color="#17A86B" />
              <T kind="small" color={c.soft} numberOfLines={1} accessibilityLabel={t(`Hôm nay có ${data.tonight.tables} bàn, ${data.tonight.people} người`, `Today: ${plural(data.tonight.tables, 'table')}, ${plural(data.tonight.people, 'person', 'people')}`)}>
                {t(`Hôm nay có ${data.tonight.tables} bàn`, `${plural(data.tonight.tables, 'table')} today`)}
              </T>
            </View>
          )}
        </Pressable>
        <Pressable onPress={() => (searching ? (setSearching(false), setQuery('')) : setSearching(true))} accessibilityRole="button" accessibilityLabel={t('Tìm bàn', 'Search tables')} accessibilityState={{ expanded: searching }} style={[s.search, searching && { backgroundColor: c.ink }]}>
          <MagnifyingGlassIcon size={20} color={searching ? c.white : c.ink} weight="bold" />
        </Pressable>
        <View style={s.modes} accessibilityRole="tablist">
          {([['cards', CardsIcon, 'Dạng thẻ', 'Cards'], ['list', ListBulletsIcon, 'Danh sách', 'List'], ['map', MapTrifoldIcon, 'Bản đồ', 'Map']] as const).map(([m, Icon, vi, en]) => (
            <Pressable key={m} onPress={() => setMode(m)} accessibilityRole="tab" accessibilityLabel={t(vi, en)} accessibilityState={{ selected: mode === m }} style={[s.mode, mode === m && { backgroundColor: c.ink }]}>
              <Icon size={19} color={mode === m ? c.white : c.ink} weight="bold" />
            </Pressable>
          ))}
        </View>
      </View>
      {searching && (
        <Appear rise={-8} style={s.find}>
          <MagnifyingGlassIcon size={18} color={c.soft} weight="bold" />
          <Input
            autoFocus
            value={query}
            onChangeText={setQuery}
            placeholder={t('Phở, Bến Thành, chuyện công việc…', 'Phở, Bến Thành, work talk…')}
            placeholderTextColor={c.soft}
            returnKeyType="search"
            accessibilityLabel={t('Tìm bàn', 'Search tables')}
            style={s.findInput}
          />
          {query !== '' && (
            <Pressable onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel={t('Xoá chữ', 'Clear search')} hitSlop={14}>
              <XIcon size={18} color={c.soft} weight="bold" />
            </Pressable>
          )}
        </Appear>
      )}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={s.bar} keyboardShouldPersistTaps="handled">
        <Chip label={t('Gần tôi', 'Near me')} on={near && !!here} onPress={nearMe} />
        {(savedOnly || data?.open.some((x) => isSaved(x.id))) && <Chip label={t('Đã lưu', 'Saved')} on={savedOnly} onPress={() => setSavedOnly(!savedOnly)} />}
        {(Object.keys(filters) as Filter[])
          .filter((f) => (f !== 'friends' || me!.friends.length > 0) && (f !== 'likes' || me!.foods.length > 0))
          .map((f) => <Chip key={f} label={t(filters[f][0], filters[f][1])} look={f === 'women' || f === 'lgbtq' ? forLook[f] : undefined} on={on.includes(f)} onPress={() => setOn(on.includes(f) ? on.filter((x) => x !== f) : [...on.filter((x) => !(f in apart && x === apart[f as keyof typeof apart])), f])} />)}
      </ScrollView>
      <View style={{ flex: 1 }} onLayout={(e) => e.nativeEvent.layout.height > 0 && setHeight(e.nativeEvent.layout.height)}>
        {!data && problem && <Stuck problem={problem} />}
        {!data && !problem && height > 0 && <Bone style={{ height: card, marginHorizontal: 12, borderRadius: 34 }} />}
        {data && !data.cityOpen && (
          <View style={s.empty}>
            <Pic art={extra.bell} size={96} />
            <T kind="title" style={{ textAlign: 'center' }}>{t(`${city} sắp mở`, `${city} opens soon`)}</T>
            <T style={{ textAlign: 'center' }}>{t(`${data.waiting} người ở ${city} đang chờ. Rủ thêm bạn để mở sớm hơn!`, `${data.waiting} people in ${city} are waiting. Bring friends to open it sooner!`)}</T>
            <Btn tone="white" label={t('Xem Sài Gòn', 'See Sài Gòn')} onPress={() => setCity('Sài Gòn')} />
          </View>
        )}
        {height > 0 && shown && data?.cityOpen && mapped && (
          <Appear key="map" rise={0} style={{ paddingHorizontal: 12, gap: 8 }}>
            <CityMap
              city={city}
              height={height - 40}
              rest
              me={here}
              label={t(`Bản đồ các bàn ở ${city}`, `Map of tables in ${city}`)}
              marks={byArea(shown).map(({ area, list }) => ({
                area,
                n: list.length,
                label: `${area}: ${t(`${list.length} bàn`, plural(list.length, 'table'))}`,
                onPress: () => (list.length === 1 ? router.push(`/table/${list[0].id}`) : setDistrict(area)),
              }))}
            />
            <T kind="small" color={c.soft} style={{ textAlign: 'center' }}>{t('Chạm vào một phường để xem các bàn ở đó.', 'Tap a ward to see its tables.')}</T>
          </Appear>
        )}
        {height > 0 && shown && data?.cityOpen && mode === 'list' && (
          <FlatList
            ref={list}
            data={shown}
            keyExtractor={(x) => x.id}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            initialNumToRender={5}
            windowSize={5}
            contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 16, gap: 10, flexGrow: 1 }}
            refreshControl={<RefreshControl refreshing={pulling} onRefresh={pull} tintColor={c.ink} />}
            renderItem={({ item, index }) => <Rise i={index}><Line table={item} far={distanceTo(here, item)} /></Rise>}
            ListEmptyComponent={
              <View style={s.empty}>
                <Pic art={extra.sleep} size={96} />
                <T kind="title" style={{ textAlign: 'center' }}>{narrowed ? t('Không có bàn nào khớp', 'No tables match') : t('Chưa ai mở bàn ở đây', 'No tables here yet')}</T>
                {narrowed && <Btn tone="white" label={t('Xem tất cả', 'Show all tables')} onPress={clear} />}
                <Btn label={t('Tự mở một bàn', 'Host your own')} onPress={() => router.push('/new')} />
                <AlertButton city={city} />
              </View>
            }
          />
        )}
        {height > 0 && shown && data?.cityOpen && mode === 'cards' && (
          <Appear key="cards" rise={0} style={{ flex: 1, alignItems: 'center' }}>
            {left.length > 0 ? (
              <Deck
                ref={deck}
                items={left}
                keyOf={(x) => x.id}
                width={width - 24}
                height={card}
                yes={t('XIN GHẾ', 'SCOOCH')}
                no={t('ĐỂ SAU', 'PASS')}
                onSwipe={swiped}
                onLeave={leaving}
                render={(x) => <StreetTable table={x} height={card} width={width - 24} far={distanceTo(here, x)} />}
              />
            ) : (
              <View style={[s.empty, { height: card }]}>
                <Pic art={shown.length ? extra.eyes : extra.sleep} size={96} />
                <T kind="title" style={{ textAlign: 'center' }}>
                  {shown.length ? t('Bạn đã xem hết bàn rồi', 'That’s every table') : narrowed ? t('Không có bàn nào khớp', 'No tables match') : t('Chưa ai mở bàn ở đây', 'No tables here yet')}
                </T>
                {shown.length ? (
                  <Btn tone="white" label={t('Xem lại từ đầu', 'See them again')} onPress={() => setSeen([])} />
                ) : narrowed ? (
                  <Btn tone="white" label={t('Xem tất cả', 'Show all tables')} onPress={clear} />
                ) : null}
                <Btn label={t('Tự mở một bàn', 'Host your own')} onPress={() => router.push('/new')} />
                <AlertButton city={city} />
              </View>
            )}
            <View style={s.actions}>
              <SignButton label={t('Quay lại bàn trước', 'Bring back the last table')} size={48} paint="#FFC21A" rim="#FFF4DC" disabled={!seen.length} onPress={rewind}>
                <ArrowUUpLeftIcon size={21} color={INK} weight="bold" />
              </SignButton>
              <SignButton label={t('Để sau', 'Pass')} size={64} paint="#FFF9E8" rim="#F2402F" disabled={!left.length} onPress={() => deck.current?.swipe(-1)}>
                <XIcon size={30} color="#D42A1A" weight="bold" />
              </SignButton>
              {/* A word, not a plus: the empty stools and Host already have one. */}
              <SignButton label={t('Xin ngồi ké', 'Scooch in')} size={64} wide={122} paint="#17A86B" rim="#FFFFFF" disabled={!left.length} onPress={() => deck.current?.swipe(1)}>
                <T kind="bold" color="#FFFFFF" maxFontSizeMultiplier={1.15} style={{ fontSize: 18, lineHeight: 25 }}>{t('Xin ghế', 'Join')}</T>
              </SignButton>
              <SignButton label={t('Xem bàn', 'See the table')} size={48} paint="#2459BE" rim="#FFFFFF" disabled={!left.length} onPress={() => left[0] && router.push(`/table/${left[0].id}`)}>
                <Svg width={10} height={24} viewBox="0 0 10 24"><Circle cx={5} cy={4} r={3} fill="#FFFFFF" /><Path d="M5 11V20" stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" /></Svg>
              </SignButton>
            </View>
          </Appear>
        )}
      </View>
      <Sheet open={inDistrict.length > 0} onClose={() => setDistrict(null)}>
        <T kind="title">{t(`${inDistrict.length} bàn ở ${district}`, `${plural(inDistrict.length, 'table')} in ${district}`)}</T>
        {/* The sheet slides away before the table opens: iPhones won't do both at once. */}
        {inDistrict.map((x) => <Line key={x.id} table={x} far={null} onOpen={() => (setDistrict(null), setTimeout(() => router.push(`/table/${x.id}`), 400))} />)}
      </Sheet>
      <Sheet open={picking} onClose={() => setPicking(false)}>
        <T kind="title">{t('Ăn ở đâu hôm nay?', 'Where are you eating?')}</T>
        <Chips>{cities.map((c) => <Chip key={c} label={c} on={c === city} onPress={() => (setCity(c), setPicking(false))} />)}</Chips>
      </Sheet>
    </View>
  )
}

/** One table per row, to compare at a glance: when, what, how much and how many stools are left. */
function Line({ table: x, far, onOpen }: { table: TableView; far: number | null; onOpen?: () => void }) {
  const { t, lang } = useStore()
  return <StreetRow table={x} far={far} over={`${day(x.at, lang)} ${clockTime(x.at)}  ·  ${price(x, t)}`} onOpen={onOpen ?? (() => (Keyboard.dismiss(), router.push(`/table/${x.id}`)))} />
}

const s = sheet(() => ({
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingBottom: 8 },
  live: { flexDirection: 'row', alignItems: 'center', gap: 6, marginLeft: 2 },
  bar: { paddingHorizontal: 14, gap: 8, alignItems: 'center', paddingBottom: 10 },
  city: { flex: 1, minHeight: 44, justifyContent: 'center' },
  actions: { height: ACTIONS, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 11 },
  search: { width: 44, height: 44, borderRadius: 16, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center' },
  find: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 14, marginBottom: 10, backgroundColor: c.white, borderRadius: 16, borderWidth: 2, borderColor: c.line, paddingHorizontal: 14, minHeight: 48 },
  findInput: { flex: 1, fontFamily: body, fontSize: INPUT, color: c.ink, paddingVertical: 10, outlineStyle: 'none' } as object,
  modes: { flexDirection: 'row', backgroundColor: c.white, borderRadius: 16, padding: 3, gap: 2 },
  mode: { width: 40, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 },
}))
