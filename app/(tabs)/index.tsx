import { router, useIsFocused } from 'expo-router'
import { sentAsks } from '../../src/AskSheet'
import { useDeferredValue, useEffect, useRef, useState } from 'react'
import { FlatList, Keyboard, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ASK_CUTOFF, allowed, lasts } from '../../shared/core'
import type { Me, StoryView, TableView } from '../../shared/core'
import { areaMiddle, cityMiddle, cities, metres } from '../../shared/places'
import { extra } from '../../src/art'
import { Face } from '../../src/Face'
import { Deck } from '../../src/Deck'
import type { DeckHandle } from '../../src/Deck'
import { distanceTo, findMe, howFar, useHere } from '../../src/here'
import { ArrowUUpLeftIcon, CardsIcon, CaretDownIcon, MagnifyingGlassIcon, InfoIcon, ListBulletsIcon, MapPinIcon, MapTrifoldIcon, PlusIcon, XIcon } from '../../src/icons'
import { Map } from '../../src/Map'
import { Appear, Bone, Pulse, Rise } from '../../src/motion'
import { useData, usePull, useStore } from '../../src/store'
import { useLive } from '../../src/liveMode'
import { LiveTable } from '../../src/LiveTable'
import { StoryMenu } from '../../src/PostMenu'
import { TableArt } from '../../src/TableArt'
import { Save } from '../../src/Save'
import { useSaved } from '../../src/saved'
import { byArea, matches } from '../../src/search'
import { useTop } from '../../src/top'
import { c, sheet, body } from '../../src/theme'
import { INPUT, Btn, Chip, Chips, Glass, Input, Pic, Round, Sheet, Stuck, T } from '../../src/ui'
import { gen, long, money, when } from '../../src/when'
import { dishName, payName, plural } from '../../src/words'
import { useFrame } from '../../src/frame'
import { ForTag, forLook, VibeFloat, VibeTag, vibeLook } from '../../src/vibes'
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
  const { me, t, lang, say } = useStore()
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
            <Map
              height={height - 40}
              center={here && near && metres(here, cityMiddle[city]) < 50_000 ? here : cityMiddle[city]}
              showsMe={!!here}
              label={t(`Bản đồ các bàn ở ${city}`, `Map of tables in ${city}`)}
              rings={[...new Set(shown.map((x) => x.area))].filter((a) => areaMiddle[a]).map((a) => ({ id: a, ...areaMiddle[a], radius: 700 }))}
              // One pin per district with how many tables are there, so busy districts stay readable.
              pins={byArea(shown).map(({ area, list }) => ({
                id: area,
                ...(areaMiddle[area] ?? cityMiddle[city]),
                count: list.length,
                label: `${area}: ${t(`${list.length} bàn`, plural(list.length, 'table'))}`,
                onPress: () => (list.length === 1 ? router.push(`/table/${list[0].id}`) : setDistrict(area)),
              }))}
            />
            <T kind="small" color={c.soft} style={{ textAlign: 'center' }}>{t('Chạm vào số để xem các bàn trong phường đó.', 'Tap a number to see that ward’s tables.')}</T>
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
                render={(x) => <Card table={x} height={card} width={width - 24} far={distanceTo(here, x)} />}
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
              <Act label={t('Quay lại bàn trước', 'Bring back the last table')} size={50} disabled={!seen.length} onPress={rewind}>
                <ArrowUUpLeftIcon size={22} color="#E08A00" weight="bold" />
              </Act>
              <Act label={t('Để sau', 'Pass')} size={66} disabled={!left.length} onPress={() => deck.current?.swipe(-1)}>
                <XIcon size={30} color="#D42A1A" weight="bold" />
              </Act>
              <Act label={t('Xin ngồi ké', 'Scooch in')} size={66} tint={c.stool.green} disabled={!left.length} onPress={() => deck.current?.swipe(1)}>
                <PlusIcon size={32} color="#FFFFFF" weight="bold" />
              </Act>
              <Act label={t('Xem bàn', 'See the table')} size={50} disabled={!left.length} onPress={() => left[0] && router.push(`/table/${left[0].id}`)}>
                <InfoIcon size={24} color={c.stool.blue} weight="bold" />
              </Act>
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

/** One table per screen: what they'll talk about, and which stools are free. */
function Card({ table: x, height, width, far }: { table: TableView; height: number; width: number; far: number | null }) {
  const { t, lang, me } = useStore()
  const free = x.seats - x.people.length
  const both = me && x.mine !== 'host' ? x.host.foods.find((f) => me.foods.includes(f)) : undefined
  // The table fills whatever room the words leave, so it never runs into them on a short phone.
  const [room, setRoom] = useState(0)
  const art = Math.max(0, Math.min(width - 28, room - 6))
  const price = <Tag text={x.pay === 'treat' ? t(...payName.treat) : `${x.pay === 'price' ? '' : '~'}${money(x.amount)}`} />
  return (
    // A card is swiped: right to scooch in, left to pass. Only its stools take a tap: an empty one asks for it, a taken one opens the table.
    <View accessible accessibilityLabel={`${x.title}. ${when(x.at, lang)}. ${x.area}`} style={[s.card, { height, backgroundColor: c.ground[x.dish] }, x.vibe && { borderWidth: 5, borderColor: vibeLook[x.vibe].color }]}>
      {x.vibe && <VibeFloat vibe={x.vibe} />}
      {x.mine === 'none' && <Save id={x.id} style={s.cardSave} />}
      <View pointerEvents="none" style={[s.tags, height < 520 && { flexWrap: 'nowrap', overflow: 'hidden' }, x.mine === 'none' && { marginRight: 50 }]}>
        {/* A short card has room for one line of tags, so when and how much come first. */}
        {height < 520 && <Tag text={when(x.at, lang)} />}
        {height < 520 && price}
        <ForTag table={x} />
        {x.vibe && <VibeTag vibe={x.vibe} />}
        {height >= 520 && <Tag text={`${when(x.at, lang)} · ${long(lasts(x), lang, true)}`} />}
        {far !== null && <Tag text={howFar(far, true)} />}
        {height >= 520 && price}
        {x.lang !== 'vi' && <Tag text={x.lang === 'both' ? 'VI ⇄ EN' : 'English'} />}
        {x.friends.length > 0 && <Tag text={t(`♥ ${x.friends.length} bạn ăn`, `♥ ${x.friends.length} food ${x.friends.length === 1 ? 'friend' : 'friends'}`)} />}
      </View>
      <View pointerEvents="none"><T kind="big" numberOfLines={height < 520 ? 2 : 3} style={{ fontSize: height < 520 ? 24 : 29, lineHeight: height < 520 ? 33 : 41 }}>{x.title}</T></View>
      <View pointerEvents="box-none" style={s.art} onLayout={(e) => e.nativeEvent.layout.height > 0 && setRoom(e.nativeEvent.layout.height)}>
        {/* A soft spotlight, so the table sits in the card rather than on it. */}
        {art > 0 && <View pointerEvents="none" style={[s.glow, { width: art * 1.1, height: art * 1.1, borderRadius: art }]} />}
        {art > 0 && <TableArt size={art} dish={x.dish} vibe={x.vibe} people={x.people} seats={x.seats} asking={x.mine === 'waiting' ? me : null} onEmpty={() => router.push(x.mine === 'none' ? `/table/${x.id}?ask=1` : `/table/${x.id}`)} onPerson={() => router.push(`/table/${x.id}`)} />}
      </View>
      {height >= 520 && <View pointerEvents="none" style={s.who}>
        <T kind="bold" numberOfLines={1} style={{ fontSize: 14.5, lineHeight: 20 }}>{withWhom(x, t)}</T>
      </View>}
      <View pointerEvents="none" style={s.foot}>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <MapPinIcon size={18} color={c.ink} weight="fill" />
          <T kind="bold" numberOfLines={1} style={{ flexShrink: 1 }}>{x.area}</T>
        </View>
        <View style={s.left}>
          <T kind="bold" style={{ fontSize: 14, lineHeight: 20 }}>
            {x.mine === 'waiting' ? t('Đang chờ chủ bàn', 'Waiting for the host') : x.mine === 'declined' ? t('Hẹn bàn khác nhé', 'Maybe the next one') : t(`Còn ${free} ghế`, free === 1 ? '1 stool left' : `${free} stools left`)}
          </T>
        </View>
      </View>
      {/* The host's one question, up front, so you know what you'd answer before you swipe. */}
      <View pointerEvents="none" style={s.ask}>
        <Face person={x.host} size={46} />
        <View style={{ flex: 1 }}>
          <T kind="small" color={c.soft} numberOfLines={1}>{t(`${x.host.name}, ${gen(x.host.birthYear, lang)} hỏi`, `${x.host.name}, ${gen(x.host.birthYear, lang)} asks`)}{both ? t(` · cùng mê ${dishName[both][0].toLowerCase()}`, ` · you both love ${dishName[both][1].toLowerCase()}`) : ''}</T>
          <T kind="bold" numberOfLines={height < 520 ? 1 : 2} style={{ fontSize: 15.5, lineHeight: 21 }}>{x.question}</T>
        </View>
      </View>
    </View>
  )
}
/** Who you'd be eating with, by name, and how old they are: "With Linh, Bảo and Duy · 23–27". */
function withWhom(x: TableView, t: (vi: string, en: string) => string) {
  const names = x.people.map((p) => p.name)
  const n = names.length
  const list =
    n <= 1 ? names.join('')
    : n <= 4 ? t(`${names.slice(0, -1).join(', ')} và ${names[n - 1]}`, `${names.slice(0, -1).join(', ')} and ${names[n - 1]}`)
    : t(`${names.slice(0, 3).join(', ')} và ${n - 3} người nữa`, `${names.slice(0, 3).join(', ')} and ${n - 3} more`)
  const year = new Date().getFullYear()
  const ages = x.people.map((p) => year - p.birthYear)
  const lo = Math.min(...ages), hi = Math.max(...ages)
  const range = lo === hi ? `${lo}` : `${lo}–${hi}`
  return n === 1 ? t(`${list} đang chờ bạn · ${range} tuổi`, `${list} is waiting for company · ${range}`) : t(`Ngồi cùng ${list} · ${range} tuổi`, `With ${list} · ages ${range}`)
}

/** A round button under the deck, floating on glass like the cards' own controls. */
function Act({ label, size, tint, disabled, onPress, children }: { label: string; size: number; tint?: string; disabled?: boolean; onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} hitSlop={6}
      style={({ pressed }) => [{ opacity: disabled ? 0.4 : 1, transform: [{ scale: pressed ? 0.9 : 1 }] }]}>
      <Glass still tint={tint} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}>{children}</Glass>
    </Pressable>
  )
}
/** One table per row, to compare at a glance: when, what, how much and how many stools are left. */
function Line({ table: x, far, onOpen }: { table: TableView; far: number | null; onOpen?: () => void }) {
  const { t, lang } = useStore()
  const free = x.seats - x.people.length
  return (
    // Like the cards: the row opens the table from behind, so the save button isn't a button inside a button.
    <View style={[s.line, { backgroundColor: c.ground[x.dish] }, x.vibe && { borderLeftWidth: 6, borderLeftColor: vibeLook[x.vibe].color }]}>
      <Pressable onPress={onOpen ?? (() => (Keyboard.dismiss(), router.push(`/table/${x.id}`)))} accessibilityRole="button" accessibilityLabel={`${x.title}. ${when(x.at, lang)}. ${x.area}`} style={({ pressed }) => [StyleSheet.absoluteFill, { borderRadius: 24 }, pressed && { backgroundColor: '#FFFFFF33' }]} />
      {/* One thing stands out: the title. Time and place are quieter, each on its own line; money and stools sit below the line. */}
      <View style={{ flexDirection: 'row', gap: 12 }} pointerEvents="box-none">
        <View pointerEvents="none" style={s.slot}>
          <TableArt size={76} dish={x.dish} vibe={x.vibe} people={x.people} seats={x.seats} />
          <T kind="small" style={{ fontSize: 12.5, lineHeight: 16 }}>{t(`${x.people.length}/${x.seats} đã vào`, `${x.people.length}/${x.seats} joined`)}</T>
        </View>
        <View pointerEvents="none" style={{ flex: 1, gap: 4, paddingTop: 4 }}>
          <T kind="small" color={c.soft} style={{ fontSize: 13.5, lineHeight: 18 }}>{`${when(x.at, lang)} · ${long(lasts(x), lang, true)}`}</T>
          <T kind="title" numberOfLines={2} style={{ fontSize: 17, lineHeight: 24 }}>{x.title}</T>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <MapPinIcon size={14} color={c.soft} weight="bold" />
            <T kind="small" color={c.soft} numberOfLines={1} style={{ fontSize: 13.5, lineHeight: 18, flexShrink: 1 }}>{[x.area, far !== null ? howFar(far, true) : null].filter(Boolean).join(' · ')}</T>
          </View>
          {(x.vibe || x.lang !== 'vi' || x.womenOnly || x.lgbtq) && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 2 }}>
              <ForTag table={x} small />
              {x.vibe && <VibeTag vibe={x.vibe} small />}
              {x.lang !== 'vi' && <Mini text={x.lang === 'both' ? 'VI ⇄ EN' : 'English'} />}
            </View>
          )}
        </View>
        {x.mine === 'none' && <Save id={x.id} style={{ alignSelf: 'flex-start' }} />}
      </View>
      <View pointerEvents="none" style={s.rule} />
      {/* Below the line, two boxes: what it costs, and how many stools are free. */}
      <View pointerEvents="none" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <View style={s.box}><T kind="bold" style={{ fontSize: 14, lineHeight: 19 }}>{x.pay === 'treat' ? t(...payName.treat) : `${x.pay === 'price' ? '' : '~'}${money(x.amount)}${t('/người', '/person')}`}</T></View>
        <View style={s.box}><T kind="bold" style={{ fontSize: 14, lineHeight: 19 }}>{t(`Còn ${free} ghế`, free === 1 ? '1 stool left' : `${free} stools left`)}</T></View>
      </View>
    </View>
  )
}
const Mini = ({ text }: { text: string }) => <View style={s.mini}><T kind="bold" style={{ fontSize: 12.5, lineHeight: 17 }}>{text}</T></View>
const Tag = ({ text }: { text: string }) => <View style={s.tag}><T kind="bold" color={c.white} maxFontSizeMultiplier={1.15} style={{ fontSize: 14, lineHeight: 20 }}>{text}</T></View>

const s = sheet(() => ({
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingBottom: 8 },
  live: { flexDirection: 'row', alignItems: 'center', gap: 6, marginLeft: 2 },
  bar: { paddingHorizontal: 14, gap: 8, alignItems: 'center', paddingBottom: 10 },
  city: { flex: 1, minHeight: 44, justifyContent: 'center' },
  card: { borderRadius: 34, padding: 20, overflow: 'hidden' },
  actions: { height: ACTIONS, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 18 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  tag: { backgroundColor: c.ink, borderRadius: 11, paddingHorizontal: 11, paddingVertical: 5 },
  art: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', backgroundColor: '#FFFFFF2E', boxShadow: '0 0 60px 30px #FFFFFF26' },
  who: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  left: { backgroundColor: c.frost, borderRadius: 11, paddingHorizontal: 10, paddingVertical: 4 },
  ask: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.white, borderRadius: 22, borderBottomLeftRadius: 6, padding: 10, paddingRight: 14 },
  search: { width: 44, height: 44, borderRadius: 16, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center' },
  find: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 14, marginBottom: 10, backgroundColor: c.white, borderRadius: 16, borderWidth: 2, borderColor: c.line, paddingHorizontal: 14, minHeight: 48 },
  findInput: { flex: 1, fontFamily: body, fontSize: INPUT, color: c.ink, paddingVertical: 10, outlineStyle: 'none' } as object,
  cardSave: { position: 'absolute', top: 16, right: 16, zIndex: 2 },
  modes: { flexDirection: 'row', backgroundColor: c.white, borderRadius: 16, padding: 3, gap: 2 },
  mode: { width: 40, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  line: { gap: 10, borderRadius: 24, padding: 12, paddingRight: 14 },
  slot: { width: 96, alignItems: 'center', gap: 2, paddingTop: 4, paddingBottom: 8, borderRadius: 18, backgroundColor: c.frost },
  box: { backgroundColor: c.frost, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6 },
  rule: { height: 1, backgroundColor: c.shade + '26', marginHorizontal: 2 },
  mini: { backgroundColor: c.frost, borderRadius: 9, paddingHorizontal: 8, paddingVertical: 2 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 },
}))
