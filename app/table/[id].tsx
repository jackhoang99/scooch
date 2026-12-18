import * as ExpoLinking from 'expo-linking'
import { router, useLocalSearchParams } from 'expo-router'
import { backToLive } from '../../src/liveMode'
import { EndMeal } from '../../src/EndMeal'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { HERE_FROM, LATE_CANCEL, MEAL, SHARE_FROM, STORY_POST, cancelReasons, endOf } from '../../shared/core'
import { areaMiddle } from '../../shared/places'
import type { CancelReason, Person } from '../../shared/core'
import { Album } from '../../src/Album'
import { Countdown } from '../../src/Countdown'
import { AskSheet, buzz } from '../../src/AskSheet'
import { extra, mascotArt } from '../../src/art'
import { ArrowLeftIcon, BellRingingIcon, CalendarPlusIcon, ChatCircleDotsIcon, CheckIcon, ClockIcon, CoinsIcon, FlagIcon, MapPinIcon, NavigationArrowIcon, PencilSimpleIcon, SealCheckIcon, ShareNetworkIcon, StarIcon, TranslateIcon } from '../../src/icons'
import { calendarLink } from '../../src/calendar'
import { EditTable } from '../../src/EditTable'
import { useRating } from '../../src/google'
import { distanceTo, findMe, howFar, tableSpot, useHere } from '../../src/here'
import { Head, useScrolled } from '../../src/Head'
import { Map } from '../../src/Map'
import { offerPush } from '../../src/push'
import { Confetti, Loading, Pop, Rise } from '../../src/motion'
import type { Pin } from '../../src/Map'
import { openLink } from '../../src/open'
import { PayBack } from '../../src/PayBack'
import { stars } from '../../src/PlacePicker'
import { PersonCard, PersonGlance, reliable } from '../../src/PersonCard'
import { troubleWords, useData, useDo, useStore } from '../../src/store'
import { Save } from '../../src/Save'
import { TableArt } from '../../src/TableArt'
import { c, sheet } from '../../src/theme'
import { Btn, Chip, Chips, Field, Pic, Round, Sheet, T } from '../../src/ui'
import { clockTime, gen, money, timeLeft, when } from '../../src/when'
import { dietName, dishName, payName, reasonName, tableLangName, vibeName, vibeNote } from '../../src/words'
import { vibeLook } from '../../src/vibes'
import { useFrame } from '../../src/frame'

export default function TableScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { t, lang, me, call } = useStore()
  const { go, busy } = useDo()
  const [cheered, setCheered] = useState(0)
  const { top, bottom } = useSafeAreaInsets()
  const { width, height } = useFrame()
  const { data: x, problem } = useData('table', { id })
  const [asking, setAsking] = useState(false)
  const [person, setPerson] = useState<Person | null>(null)
  const [reporting, setReporting] = useState(false)
  const [why, setWhy] = useState('')
  const [leaving, setLeaving] = useState(false)
  const [reason, setReason] = useState<CancelReason | null>(null)
  const [note, setNote] = useState('')
  const [full, setFull] = useState(false)
  const [editing, setEditing] = useState(false)
  const here = useHere()
  const { y, onScroll } = useScrolled()
  const rating = useRating(id, !!x?.rated, lang)
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'))

  if (!x && !problem) return <Loading top={top} />
  if (!x || problem)
    return (
      <View style={[s.gone, { paddingTop: top }]}>
        {problem && (
          <>
            <Pic art={extra.sleep} size={96} />
            <T kind="title" style={{ textAlign: 'center' }}>{t(...troubleWords[problem])}</T>
            <Btn label={t('Quay lại', 'Go back')} onPress={back} />
          </>
        )}
      </View>
    )

  const started = Date.now() >= x.at
  const inside = !!x.where
  const shared = x.mine === 'host' ? [] : x.host.foods.filter((f) => me?.foods.includes(f))
  const avoid = [...new Set(x.people.flatMap((p) => p.diets))]
  const place = x.where && `${x.where.place}, ${x.where.address}, ${x.city}`
  const tell = () =>
    Share.share({
      message: t(
        `Mình đi ăn với một nhóm trên Scooch: ${when(x.at, lang)}, ${place}. Tới ${clockTime(x.at + 2 * 3600_000)} mà chưa thấy nhắn thì gọi mình nha.`,
        `I’m eating with a group from Scooch: ${when(x.at, lang)}, ${place}. If you haven’t heard from me by ${clockTime(x.at + 2 * 3600_000)}, call me.`,
      ),
    }).catch(() => {})
  const closePerson = () => (setPerson(null), setReporting(false), setWhy(''), setFull(false))
  const free = x.seats - x.people.length
  const soon = x.at - Date.now()
  const iConfirmed = !!me && x.confirmed.includes(me.id)
  const canLate = inside && Math.abs(soon) <= 30 * 60_000
  const canPost = inside && started && Date.now() <= endOf(x) + STORY_POST - MEAL
  const canShare = inside && !x.over && Date.now() >= x.at - SHARE_FROM
  const arrived = x.arrived ?? []
  const canCheckIn = inside && !!x.arrived && Date.now() >= x.at - HERE_FROM && Date.now() <= endOf(x)
  const iArrived = !!me && arrived.includes(me.id)
  const notYet = x.people.filter((p) => !arrived.includes(p.id))
  const checkIn = (person?: string) =>
    go(async () => {
      await call('here', person ? { id, person } : { id })
      buzz('success')
      // Your own check-in gets a little party.
      if (!person) setCheered(Date.now())
    })
  const far = distanceTo(here, x)
  const spot = tableSpot(x)
  const onMap: Pin[] = [
    ...(x.where?.lat != null && x.where.lng != null ? [{ id: 'place', lat: x.where.lat, lng: x.where.lng, label: x.where.place }] : []),
    ...x.spots
      .filter((p) => p.person !== me?.id)
      .map((p) => {
        const who = x.people.find((y) => y.id === p.person)
        return { id: p.person, lat: p.lat, lng: p.lng, label: who?.name ?? '…', color: who ? c.stool[who.color] : c.ink }
      }),
  ]
  const directions = () =>
    openLink(
      rating?.url ??
        (x.where?.lat != null
          ? `https://www.google.com/maps/search/?api=1&query=${x.where.lat},${x.where.lng}${x.where.placeId ? `&query_place_id=${x.where.placeId}` : ''}`
          : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place!)}`),
    )
  const share = () =>
    go(async () => {
      if (x.sharing) return void (await call('spot', { id, off: true }))
      const at = await findMe(true)
      if (!at) throw new Error('location')
      await call('spot', { id, lat: at.lat, lng: at.lng })
      buzz()
    })
  // Shared to Zalo or Messenger: what, where roughly, when and how many stools. Never the address.
  const invite = () =>
    Share.share({
      message: t(
        `${x.title}\n${t(...dishName[x.dish])} · ${x.area}, ${x.city} · ${when(x.at, lang)}\nCòn ${free} ghế. Xin ngồi ké trên Scooch: ${ExpoLinking.createURL(`/table/${x.id}`)}`,
        `${x.title}\n${t(...dishName[x.dish])} · ${x.area}, ${x.city} · ${when(x.at, lang)}\n${free} ${free === 1 ? 'stool' : 'stools'} left. Ask for one on Scooch: ${ExpoLinking.createURL(`/table/${x.id}`)}`,
      ),
    }).catch(() => {})

  return (
    <View style={{ flex: 1, backgroundColor: c.ground[x.dish] }}>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={{ paddingTop: top + 68, paddingHorizontal: 20, paddingBottom: bottom + 110, gap: 18 }}>
        <T kind="big" style={{ fontSize: 30, lineHeight: 43 }} accessibilityRole="header">{x.title}</T>
        <View style={{ alignItems: 'center' }}>
          <TableArt size={Math.min(width - 40, height * 0.42)} dish={x.dish} vibe={x.vibe} people={x.people} seats={x.seats} asking={x.mine === 'waiting' ? me : null} onEmpty={x.mine === 'none' && !started ? () => setAsking(true) : undefined} onPerson={(p) => setPerson(x.people.find((y) => y.id === p)!)} here={canCheckIn ? arrived : undefined} />
        </View>

        {x.mine !== 'host' && (
          <Rise i={1} style={s.box}>
            <View style={s.line}>
              <T kind="bold" color={c.soft} style={{ fontSize: 14, flex: 1 }}>{t('Chủ bàn', 'Your host')}</T>
              <Pressable
                onPress={() => go(async () => (await call('follow', { person: x.host.id, yes: !x.followed }), x.followed || (buzz(), offerPush('follow'))))}
                disabled={busy}
                accessibilityRole="button"
                accessibilityState={{ selected: x.followed }}
                accessibilityHint={t('Được báo khi người này mở bàn mới', 'Hear when they open a new table')}
                style={({ pressed }) => [s.follow, x.followed && { backgroundColor: c.ink }, pressed && { opacity: 0.8 }]}
              >
                <Pop when={x.followed} big={1.5}><BellRingingIcon size={17} color={x.followed ? c.white : c.ink} weight={x.followed ? 'fill' : 'bold'} /></Pop>
                <T kind="bold" color={x.followed ? c.white : c.ink} style={{ fontSize: 14 }}>{x.followed ? t('Đang theo dõi', 'Following') : t('Theo dõi', 'Follow')}</T>
              </Pressable>
            </View>
            <PersonGlance person={x.host} onPress={() => setPerson(x.host)} />
            {reliable(x.host) && (
              <View style={s.badge}>
                <SealCheckIcon size={17} color="#17A86B" weight="fill" />
                <T kind="bold" style={{ fontSize: 13.5, flexShrink: 1 }}>{t('Chủ bàn uy tín: luôn có mặt, không huỷ sát giờ', 'Reliable host: always shows up, never cancels late')}</T>
              </View>
            )}
            {!inside && (
              <Pressable onPress={x.mine === 'none' && !started ? () => setAsking(true) : undefined} disabled={x.mine !== 'none' || started} accessibilityRole="button" style={({ pressed }) => [s.question, pressed && { opacity: 0.85 }]}>
                <T kind="small" color={c.white}>{t(`${x.host.name} hỏi người xin ghế`, `${x.host.name} asks everyone who wants a stool`)}</T>
                <T kind="title" color={c.white} style={{ fontSize: 20, lineHeight: 29 }}>{x.question}</T>
                {x.mine === 'none' && !started && <T kind="bold" color={c.white} style={{ opacity: 0.8 }}>{t('Trả lời để xin ngồi ké →', 'Answer it to scooch in →')}</T>}
              </Pressable>
            )}
          </Rise>
        )}
        {x.people.filter((p) => p.id !== x.host.id).length > 0 && (
          <Rise i={2} style={{ gap: 10 }}>
            <T kind="bold">{t(`Ai đang ngồi (${x.people.length}/${x.seats})`, `Who’s going (${x.people.length}/${x.seats})`)}</T>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
              {x.people.map((p) => (
                <Pressable key={p.id} onPress={() => setPerson(p)} accessibilityRole="button" accessibilityLabel={t(`Xem hồ sơ ${p.name}`, `See ${p.name}’s profile`)} style={({ pressed }) => [s.guest, pressed && { transform: [{ scale: 0.96 }] }]}>
                  <View style={[s.guestFace, { backgroundColor: c.stool[p.color] }]}><Pic art={mascotArt[p.mascot]} size={46} /></View>
                  <T kind="bold" numberOfLines={1} style={{ fontSize: 14 }}>{p.name}</T>
                  <T kind="small" color={c.soft} numberOfLines={1}>{p.id === x.host.id ? t('Chủ bàn', 'Host') : gen(p.birthYear, lang)}</T>
                </Pressable>
              ))}
            </ScrollView>
          </Rise>
        )}

        {x.asks.map((a) => (
          <View key={a.person.id} style={s.box}>
            <PersonGlance person={a.person} note={a.answer} onPress={() => setPerson(a.person)} />
            {a.state === 'waiting' && a.expires && <T kind="small" color={c.soft}>{t(`Hết hạn sau ${timeLeft(a.expires - Date.now(), lang)} nếu chưa trả lời`, `Runs out in ${timeLeft(a.expires - Date.now(), lang)} if you don’t answer`)}</T>}
            {a.plus && (
              <View style={{ gap: 6 }}>
                <T kind="small" color={c.soft}>{t(`Đi cùng bạn ăn của ${a.person.name} (cần 2 ghế)`, `Bringing a food friend (needs 2 stools)`)}</T>
                <PersonGlance person={a.plus} onPress={() => setPerson(a.plus)} />
              </View>
            )}
            {a.state === 'standby' ? (
              <View style={s.line}>
                <T kind="small" style={{ flex: 1 }}>{t('Trong hàng chờ: có ghế trống là vào ngay.', 'On the waitlist: gets the next free stool.')}</T>
                <Btn tone="plain" label={t('Bỏ', 'Remove')} disabled={busy} style={{ minHeight: 44 }} onPress={() => go(() => call('decide', { id, person: a.person.id, yes: false }))} />
              </View>
            ) : (
              <View style={s.line}>
                <Btn tone="plain" label={t('Hẹn bàn sau', 'Next time')} disabled={busy} style={s.half} onPress={() => go(() => call('decide', { id, person: a.person.id, yes: false }))} />
                <Btn label={free >= (a.plus ? 2 : 1) ? t('Xích vô đi', 'Scooch over') : t('Cho vào hàng chờ', 'Waitlist')} disabled={busy} style={s.half} onPress={() => go(async () => (await call('decide', { id, person: a.person.id, yes: true }), buzz('success')))} />
              </View>
            )}
          </View>
        ))}

        {inside && !started && soon < 24 * 3600_000 && (
          <Rise>
            <Countdown
              at={x.at}
              dish={`${clockTime(x.at)} · ${x.where?.place ?? x.area}`}
              busy={busy}
              onCheckIn={canCheckIn && !iArrived ? () => void checkIn().then((ok) => ok && setTimeout(() => (backToLive(), router.navigate('/')), 1400)) : undefined}
            />
          </Rise>
        )}
        {inside && !started && x.mine !== 'host' && !iConfirmed && soon < 48 * 3600_000 && (
          <View style={[s.box, { backgroundColor: c.ink }]}>
            <T kind="title" color={c.white} style={{ fontSize: 21, lineHeight: 31 }}>{t('Chốt kèo không?', 'Still coming?')}</T>
            <T color={c.white}>{t('Chốt để cả bàn yên tâm. Không đi được thì nhường ghế sớm cho người trong hàng chờ.', 'Confirm so the table can count on you. Can’t make it? Give up your stool early for the waitlist.')}</T>
            <View style={s.line}>
              <Btn tone="white" label={t('Không đi được', 'Can’t make it')} disabled={busy} style={s.half} onPress={() => setLeaving(true)} />
              <Btn tone="white" icon={<CheckIcon size={19} color={c.ink} weight="bold" />} label={t('Chốt kèo', 'I’m coming')} disabled={busy} style={s.half} onPress={() => go(async () => (await call('confirm', { id }), buzz('success')))} />
            </View>
          </View>
        )}
        {canCheckIn && !iArrived && started && (
          <Rise>
            <View style={[s.box, { backgroundColor: c.ink }]}>
              <T kind="title" color={c.white} style={{ fontSize: 21, lineHeight: 31 }}>{t('Tới quán rồi?', 'Made it to the table?')}</T>
              <T color={c.white}>{t('Điểm danh để cả bàn biết bạn đã tới. Ai đã điểm danh thì không bị tính là bùng kèo.', 'Check in so the table knows you’re here. Nobody who checked in can be marked as a no-show.')}</T>
              <Btn tone="white" icon={<MapPinIcon size={19} color={c.ink} weight="fill" />} label={t('Tôi tới rồi', 'I’m here')} disabled={busy} onPress={() => void checkIn()} />
            </View>
          </Rise>
        )}
        {canCheckIn && (iArrived || x.mine === 'host') && (
          <View style={s.box}>
            <View style={s.line}>
              <SealCheckIcon size={24} color={c.ink} weight="fill" />
              <T kind="bold" style={{ flex: 1 }}>{t(`${arrived.length}/${x.people.length} đã tới`, `${arrived.length} of ${x.people.length} here`)}</T>
            </View>
            {arrived.length > 0 && (
              <View style={[s.line, { flexWrap: 'wrap', gap: 8 }]}>
                {/* Each face pops in as its person arrives. */}
                {x.people.filter((p) => arrived.includes(p.id)).map((p) => (
                  <Rise key={p.id}>
                    <Pop when={arrived.length} big={1.15}>
                      <View style={s.here}>
                        <View style={[s.dot, { backgroundColor: c.stool[p.color] }]}><Pic art={mascotArt[p.mascot]} size={22} /></View>
                        <T kind="small" style={{ fontWeight: '700' }}>{p.name}</T>
                      </View>
                    </Pop>
                  </Rise>
                ))}
              </View>
            )}
            {x.mine === 'host' && notYet.filter((p) => p.id !== me?.id).map((p) => (
              <View key={p.id} style={s.line}>
                <View style={[s.dot, { backgroundColor: c.stool[p.color] }]}><Pic art={mascotArt[p.mascot]} size={22} still /></View>
                <T style={{ flex: 1 }}>{p.name}</T>
                <Btn tone="white" style={[s.edge, { minHeight: 40, paddingHorizontal: 14 }]} label={t('Đã tới', 'Check in')} disabled={busy} onPress={() => void checkIn(p.id)} accessibilityLabel={t(`Điểm danh ${p.name}`, `Check in ${p.name}`)} />
              </View>
            ))}
          </View>
        )}
        {canLate && !iArrived && (
          <View style={s.box}>
            <T kind="bold">{t('Tới trễ? Báo cả bàn một tiếng', 'Running late? Tell the table')}</T>
            <View style={s.line}>
              {[10, 20, 30].map((m) => <Btn key={m} tone="white" label={t(`${m} phút`, `${m} min`)} disabled={busy} style={[s.half, s.edge]} onPress={() => go(() => call('late', { id, minutes: m }))} />)}
            </View>
          </View>
        )}
        {canShare && !iArrived && (
          <View style={s.box}>
            <T kind="bold">{x.sharing ? t('Bạn đang chia sẻ vị trí với bàn', 'You’re sharing where you are with the table') : t('Đang trên đường? Cho cả bàn biết bạn ở đâu', 'On your way? Let the table see where you are')}</T>
            <T color={c.soft}>{t('Chỉ người trong bàn thấy, khi app đang mở. Tự tắt khi bữa ăn kết thúc.', 'Only people at this table see it, while the app is open. It stops by itself when the meal ends.')}</T>
            {x.spots.filter((p) => p.person !== me?.id).length > 0 && (
              <T>{t('Đang chia sẻ: ', 'Sharing: ') + x.spots.filter((p) => p.person !== me?.id).map((p) => x.people.find((y) => y.id === p.person)?.name ?? '…').join(', ')}</T>
            )}
            <Btn tone={x.sharing ? 'white' : 'ink'} style={x.sharing ? s.edge : undefined} icon={<NavigationArrowIcon size={19} color={x.sharing ? c.ink : c.white} weight="fill" />} label={x.sharing ? t('Dừng chia sẻ', 'Stop sharing') : t('Chia sẻ vị trí', 'Share my location')} disabled={busy} onPress={share} />
          </View>
        )}
        {inside && started && x.album && <Album table={x} album={x.album} />}
        <EndMeal x={x} />
        {inside && (started || x.pay === 'price') && <PayBack table={x} />}
        {inside && !x.over && (
          <View style={[s.box, { gap: 10 }]}>
            <T kind="bold">{t('An toàn là trên hết', 'Safety first')}</T>
            <T color={c.soft}>{t('Thấy không ổn thì cứ về. Gặp chuyện khẩn cấp:', 'If something feels off, just leave. In an emergency:')}</T>
            <View style={s.line}>
              <Btn tone="white" style={[s.half, s.edge]} label={t('113 Công an', '113 Police')} onPress={() => openLink('tel:113')} />
              <Btn tone="white" style={[s.half, s.edge]} label={t('115 Cấp cứu', '115 Ambulance')} onPress={() => openLink('tel:115')} />
            </View>
            <Btn tone="white" style={s.edge} icon={<ShareNetworkIcon size={19} color={c.ink} weight="bold" />} label={t('Gửi bàn này cho người thân', 'Send this table to someone you trust')} onPress={tell} />
          </View>
        )}
        {x.mine === 'host' && x.over && (
          <Btn tone="white" label={t('Mở lại bàn này tuần sau', 'Same table next week')} disabled={busy} onPress={() => go(async () => {
            const r = await call('repeat', { id })
            buzz('success')
            router.replace(`/table/${r.id}`)
          })} />
        )}
        {canPost && (
          <Btn label={t('Đăng ảnh bữa ăn', 'Post a photo of the meal')} onPress={() => router.push(`/post/${id}`)} />
        )}

        <View style={s.box}>
          <Fact icon={<ClockIcon size={24} color={c.ink} weight="fill" />} head={when(x.at, lang)} text={t(...dishName[x.dish])} />
          {x.vibe && <Fact icon={<View style={[s.vibe, { backgroundColor: vibeLook[x.vibe].color }]}><T style={{ fontSize: 15, lineHeight: 20 }}>{vibeLook[x.vibe].emoji}</T></View>} head={t(...vibeName[x.vibe])} text={t(...vibeNote[x.vibe])} />}
          <Fact icon={<TranslateIcon size={24} color={c.ink} weight="fill" />} head={t(...tableLangName[x.lang])} text={x.lang === 'both' ? t('Nửa Việt nửa Anh, ai cũng tập', 'Half and half, everyone practises') : t('Ngôn ngữ chính của bàn', 'What the table will mostly speak')} />
          {inside && !x.over && (
            <Fact icon={<CheckIcon size={24} color={c.ink} weight="bold" />} head={t(`${x.confirmed.length}/${x.people.length} đã chốt kèo`, `${x.confirmed.length} of ${x.people.length} confirmed`)} text={x.people.filter((p) => x.confirmed.includes(p.id)).map((p) => p.name).join(', ') || '…'} />
          )}
          <Fact icon={<CoinsIcon size={24} color={c.ink} weight="fill" />} head={x.amount ? `${x.pay === 'price' ? '' : t('Khoảng ', 'About ')}${money(x.amount)}${t('/người', ' each')}` : t('Miễn phí cho bạn', 'Free for you')} text={`${t(...payName[x.pay])}${x.pay === 'treat' ? '' : t(', trả tại quán', ', paid at the table')}`} />
          <Fact
            icon={<MapPinIcon size={24} color={c.ink} weight="fill" />}
            head={x.where?.place ?? x.area}
            text={[
              x.where ? x.where.address || x.area : t('Địa chỉ hiện ra khi bạn có ghế', 'You’ll see the address once you have a seat'),
              far !== null ? t(`Cách bạn ${howFar(far, !inside || x.where?.lat == null)}`, `${howFar(far, !inside || x.where?.lat == null)} from you`) : null,
            ].filter(Boolean).join('\n')}
          />
          {rating?.rating != null && (
            <Fact icon={<StarIcon size={24} color={c.ink} weight="fill" />} head={stars(rating.rating, rating.count, rating.price, lang)} text={t('Đánh giá trên Google Maps', 'Rating on Google Maps')} />
          )}
          {spot && !x.over && (
            <Map
              height={inside ? 220 : 160}
              center={spot}
              showsMe={!!here}
              label={inside ? t('Bản đồ tới quán', 'Map to the place') : t(`Bàn này ở khu ${x.area}`, `This table is in ${x.area}`)}
              pins={inside ? onMap : []}
              rings={inside && x.where?.lat != null ? [] : [{ id: 'area', ...(areaMiddle[x.area] ?? spot), radius: 700 }]}
            />
          )}
        </View>

        {!x.over && (
          <View style={s.tiles}>
            {x.where?.address ? <Tile icon={<NavigationArrowIcon size={22} color={c.ink} weight="fill" />} label={t('Chỉ đường', 'Directions')} onPress={directions} /> : null}
            {inside && !started && (
              <Tile icon={<CalendarPlusIcon size={22} color={c.ink} weight="bold" />} label={t('Thêm lịch', 'Calendar')} onPress={() => openLink(calendarLink(x, t(`Bàn ăn trên Scooch với ${x.people.map((p) => p.name).join(', ')}`, `A Scooch table with ${x.people.map((p) => p.name).join(', ')}`)))} />
            )}
            <Tile icon={<ShareNetworkIcon size={22} color={c.ink} weight="bold" />} label={t('Rủ bạn', 'Invite')} onPress={invite} />
            {x.where ? <Tile icon={<MapPinIcon size={22} color={c.ink} weight="bold" />} label={t('Báo người thân', 'Tell someone')} onPress={tell} /> : null}
            {x.mine === 'host' && !started && <Tile icon={<PencilSimpleIcon size={22} color={c.ink} weight="bold" />} label={t('Sửa bàn', 'Edit')} onPress={() => setEditing(true)} />}
          </View>
        )}

        {(shared.length > 0 || avoid.length > 0 || x.friends.length > 0) && (
          <View style={{ gap: 4 }}>
            {x.friends.length > 0 && !inside && <T kind="bold">{t(`Bạn ăn của bạn ở bàn này: ${x.people.filter((p) => x.friends.includes(p.id)).map((p) => p.name).join(', ')}`, `Your food friends at this table: ${x.people.filter((p) => x.friends.includes(p.id)).map((p) => p.name).join(', ')}`)}</T>}
            {shared.length > 0 && <T kind="bold">{t(`Bạn và ${x.host.name} cùng mê ${shared.map((f) => dishName[f][0].toLowerCase()).join(', ')}`, `You and ${x.host.name} both love ${shared.map((f) => dishName[f][1].toLowerCase()).join(', ')}`)}</T>}
            {avoid.length > 0 && <T>{t('Trong bàn có người: ', 'At this table: ') + avoid.map((d) => t(...dietName[d]).toLowerCase()).join(', ')}</T>}
          </View>
        )}
        {inside && !started && <Btn tone="plain" label={x.mine === 'host' ? t('Huỷ bàn này', 'Call it off') : t('Nhường ghế lại', 'Give up my seat')} onPress={() => setLeaving(true)} />}
      </Animated.ScrollView>
      <Confetti play={cheered || null} />
      {/* The back and save buttons stay put; the title joins them once it has scrolled away. */}
      <Head
        y={y}
        title={x.title}
        color={c.ground[x.dish]}
        from={60}
        left={<Round label={t('Quay lại', 'Back')} onPress={back}><ArrowLeftIcon size={22} color={c.ink} weight="bold" /></Round>}
        right={x.mine === 'none' && !started ? <Save id={x.id} style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c.white }} /> : <View style={{ width: 48 }} />}
      />

      <View style={[s.bottom, { paddingBottom: bottom + 14, backgroundColor: c.ground[x.dish] }]}>
        {x.toThank.length > 0 ? (
          <Btn label={t('Dán sticker cho cả bàn', 'Hand out stickers')} onPress={() => router.push(`/thanks/${id}`)} />
        ) : inside ? (
          <Btn icon={<ChatCircleDotsIcon size={22} color={c.white} weight="fill" />} label={t('Vào nhóm chat', 'Open the chat')} onPress={() => router.push(`/chat/${id}`)} />
        ) : x.mine === 'waiting' ? (
          <View style={{ gap: 6 }}>
            {x.expires && <T kind="small" style={{ textAlign: 'center' }}>{t(`Yêu cầu tự hết hạn sau ${timeLeft(x.expires - Date.now(), lang)} nếu chủ bàn chưa trả lời`, `Your request runs out in ${timeLeft(x.expires - Date.now(), lang)} if the host doesn’t answer`)}</T>}
            <Btn tone="white" label={t('Đang chờ chủ bàn. Rút lại?', 'Waiting for the host. Take it back?')} disabled={busy} onPress={() => go(() => call('leave', { id }))} />
          </View>
        ) : x.mine === 'expired' ? (
          <View style={{ gap: 6 }}>
            <T kind="bold" style={{ textAlign: 'center' }}>{t('Yêu cầu đã hết hạn: chủ bàn chưa kịp trả lời.', 'Your request ran out: the host didn’t answer in time.')}</T>
            {soon > 3600_000 && <Btn label={t('Xin lại lần nữa', 'Ask again')} onPress={() => setAsking(true)} />}
          </View>
        ) : x.mine === 'standby' ? (
          <Btn tone="white" label={t('Trong hàng chờ. Rút lại?', 'On the waitlist. Take it back?')} disabled={busy} onPress={() => go(() => call('leave', { id }))} />
        ) : x.mine === 'declined' ? (
          <T kind="bold" style={{ textAlign: 'center' }}>{t('Bàn này chưa hợp. Còn nhiều bàn khác lắm!', 'Not this one. There are plenty of other tables!')}</T>
        ) : (
          <Btn label={free <= 0 ? t('Kín rồi. Xin vào hàng chờ', 'Full. Join the waitlist') : t('Xin ngồi ké', 'Scooch in')} disabled={started} onPress={() => setAsking(true)} />
        )}
      </View>

      <AskSheet table={asking ? x : null} onClose={() => setAsking(false)} />
      {x.mine === 'host' && <EditTable table={x} open={editing} onClose={() => setEditing(false)} />}
      <Sheet open={leaving} onClose={() => setLeaving(false)}>
        <T kind="title">{x.mine === 'host' ? t('Huỷ bàn này?', 'Call this table off?') : t('Nhường ghế cho người khác?', 'Give your seat to someone else?')}</T>
        <T>{x.mine === 'host' ? t('Bàn sẽ biến mất. Mọi người trong bàn và đang xin ghế sẽ nhận được lý do của bạn.', 'The table disappears. Everyone seated or asking hears why.') : t('Muốn quay lại, bạn phải xin chủ bàn lần nữa.', 'To come back, you’d have to ask the host again.')}</T>
        {x.mine === 'host' && (
          <>
            <Chips>{cancelReasons.map((r) => <Chip key={r} label={t(...reasonName[r])} on={reason === r} onPress={() => setReason(r)} />)}</Chips>
            <Field label={t('Nhắn cả bàn (không bắt buộc)', 'A note for the table (optional)')} value={note} onChangeText={setNote} maxLength={200} multiline style={{ minHeight: 64, textAlignVertical: 'top' }} />
          </>
        )}
        {soon < LATE_CANCEL && (x.mine !== 'host' || x.people.length > 1) && (
          <View style={s.warn}>
            <T kind="bold" color={c.danger}>{t('Còn chưa tới 4 tiếng', 'Less than 4 hours to go')}</T>
            <T color={c.danger}>{t(
              `Huỷ sát giờ sẽ hiện trên hồ sơ và tạm khoá xin ghế, mở bàn 1 ngày. Lần thứ 3 trong tháng: khoá 7 ngày.${(me?.lateRecent ?? 0) > 0 ? ` Tháng này bạn đã huỷ sát giờ ${me!.lateRecent} lần.` : ''}`,
              `A late cancel shows on your profile and pauses joining and hosting for a day. The third in a month pauses you for a week.${(me?.lateRecent ?? 0) > 0 ? ` You have ${me!.lateRecent} this month.` : ''}`,
            )}</T>
          </View>
        )}
        <Btn tone="danger" label={x.mine === 'host' ? t('Huỷ bàn', 'Call it off') : t('Nhường ghế', 'Give up my seat')} disabled={busy || (x.mine === 'host' && !reason)} onPress={async () => (await go(() => call('leave', x.mine === 'host' ? { id, reason: reason!, note: note.trim() } : { id }))) && (setLeaving(false), x.mine === 'host' && back())} />
        <Btn tone="white" label={t('Vẫn đi', 'Still going')} onPress={() => setLeaving(false)} />
      </Sheet>
      <Sheet open={!!person} onClose={closePerson}>
        {person && !full && <PersonGlance person={person} />}
        {person && !full && <Btn tone="white" label={t('Xem hồ sơ đầy đủ', 'See full profile')} onPress={() => setFull(true)} />}
        {person && full && <PersonCard person={person} />}
        {person && person.id !== me?.id && !reporting && (
          <Btn tone="plain" icon={<FlagIcon size={19} color={c.ink} weight="bold" />} label={t('Báo cáo và chặn', 'Report and block')} onPress={() => setReporting(true)} />
        )}
        {person && reporting && (
          <>
            <T color={c.soft}>{t('Hai người sẽ không còn thấy nhau, và không ngồi chung bàn nào nữa.', 'You two won’t see each other again, or share any table.')}</T>
            <Chips>
              {[t('Quấy rối', 'Harassment'), t('Hồ sơ giả', 'Fake profile'), t('Bán hàng, lừa đảo', 'Selling or scams')].map((r) => <Chip key={r} label={r} on={why === r} onPress={() => setWhy(r)} />)}
            </Chips>
            <Field label={t('Chuyện gì đã xảy ra?', 'What happened?')} value={why} onChangeText={setWhy} multiline maxLength={500} style={{ minHeight: 80, textAlignVertical: 'top' }} />
            <Btn tone="danger" label={t('Gửi và chặn', 'Send and block')} disabled={busy || !why.trim()} onPress={async () => { if (await go(() => call('report', { id, person: person.id, why }))) closePerson() }} />
          </>
        )}
      </Sheet>
    </View>
  )
}

/** A round action under the table's facts, like the row under an event on Luma or Partiful. */
const Tile = ({ icon, label, onPress }: { icon: ReactNode; label: string; onPress: () => void }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [s.tile, pressed && { transform: [{ scale: 0.94 }] }]}>
    <View style={s.tileIcon}>{icon}</View>
    <T kind="bold" numberOfLines={2} style={{ fontSize: 12.5, lineHeight: 16, textAlign: 'center' }}>{label}</T>
  </Pressable>
)

const Fact = ({ icon, head, text }: { icon: ReactNode; head: string; text: string }) => (
  <View style={s.line}>
    {icon}
    <View style={{ flex: 1 }}>
      <T kind="bold">{head}</T>
      <T color={c.soft}>{text}</T>
    </View>
  </View>
)

const s = sheet(() => ({
  gone: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18, padding: 28 },
  vibe: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  warn: { backgroundColor: '#FDECEA', borderRadius: 16, padding: 12, gap: 2 },
  box: { backgroundColor: c.white, borderRadius: 26, padding: 18, gap: 14 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  half: { flex: 1, paddingHorizontal: 8, minHeight: 50 },
  edge: { borderWidth: 2, borderColor: c.ink },
  dot: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  here: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingRight: 12, padding: 3, borderRadius: 14, backgroundColor: c.paper },
  question: { backgroundColor: c.ink, borderRadius: 22, borderBottomLeftRadius: 6, padding: 16, gap: 4 },
  guest: { width: 84, alignItems: 'center', gap: 2, backgroundColor: c.white, borderRadius: 22, paddingVertical: 10, paddingHorizontal: 6 },
  guestFace: { width: 58, height: 58, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  badge: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: c.goodFill, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6 },
  follow: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 14, borderWidth: 2, borderColor: c.ink, paddingHorizontal: 12, minHeight: 40 },
  tiles: { flexDirection: 'row', gap: 8 },
  tile: { flex: 1, alignItems: 'center', gap: 6, backgroundColor: c.white, borderRadius: 22, paddingVertical: 12, paddingHorizontal: 4 },
  tileIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: c.well, alignItems: 'center', justifyContent: 'center' },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12 },
}))
