import * as ExpoLinking from 'expo-linking'
import { router, useLocalSearchParams } from 'expo-router'
import { backToLive } from '../../src/liveMode'
import { EndMeal } from '../../src/EndMeal'
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Pressable, ScrollView, Share, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Circle, Path } from 'react-native-svg'
import { ASK_CUTOFF, CANCEL_CUTOFF, GAP, allowed, HERE_FROM, LATE_CANCEL, badReasons, cancelReasons, endOf, lasts, removeReasons } from '../../shared/core'
import type { CancelReason, Person, RemoveReason } from '../../shared/core'
import { Album } from '../../src/Album'
import { Countdown } from '../../src/Countdown'
import { AskSheet, buzz } from '../../src/AskSheet'
import { extra } from '../../src/art'
import { INK, box } from '../../src/badgeArt'
import { Face } from '../../src/Face'
import { ArrowLeftIcon, CalendarPlusIcon, ChatCircleDotsIcon, CheckIcon, ClockIcon, CoinsIcon, CrownIcon, FlagIcon, MapPinIcon, NavigationArrowIcon, PencilSimpleIcon, SealCheckIcon, ShareNetworkIcon, StarIcon, TranslateIcon, TrashIcon } from '../../src/icons'
import { calendarLink } from '../../src/calendar'
import { EditTable } from '../../src/EditTable'
import { useRating } from '../../src/google'
import { distanceTo, howFar, tableSpot, useHere } from '../../src/here'
import { Head, useScrolled } from '../../src/Head'
import { CityMap } from '../../src/CityMap'
import { SignButton } from '../../src/SignButton'
import { Map } from '../../src/Map'
import { Confetti, Loading, Pop, Rise, useSettled } from '../../src/motion'
import type { Pin } from '../../src/Map'
import { openLink } from '../../src/open'
import { PayBack } from '../../src/PayBack'
import { stars } from '../../src/PlacePicker'
import { PersonCard, PersonGlance, reliable } from '../../src/PersonCard'
import { peekTable, troubleWords, useData, useDo, useStore } from '../../src/store'
import { Save } from '../../src/Save'
import { TableMates } from '../../src/TableMates'
import { c, sheet } from '../../src/theme'
import { Btn, Chip, Chips, Field, Group, Pic, Round, Row, Sheet, T } from '../../src/ui'
import { clockTime, gen, long, money, timeLeft, when } from '../../src/when'
import { dishName, forName, forNote, payName, reasonName, removeName, tableLangName, vibeName, vibeNote } from '../../src/words'
import { forLook, vibeLook } from '../../src/vibes'
import { useFrame } from '../../src/frame'
import { Board, StreetHero } from '../../src/StreetTable'
import { pavement } from '../../src/wardScene'

export default function TableScreen() {
  const { id, ask } = useLocalSearchParams<{ id: string; ask?: string }>()
  const { t, lang, me, call, say } = useStore()
  const { go, busy } = useDo()
  const settled = useSettled()
  const [cheered, setCheered] = useState(0)
  const { top, bottom } = useSafeAreaInsets()
  const { width, height } = useFrame()
  // Opens with the table as the list already has it, so it rises in whole; the full copy (album, places) fills in when it lands.
  const { data: loaded, problem } = useData('table', { id })
  const x = loaded ?? peekTable(id)
  // Tapped the host's question on a card: the table opens first, then the question pops up over it.
  const popped = useRef(false)
  const tryIt = useRef(() => {})
  const canAsk = !!x && x.mine === 'none' && !x.invited && allowed(x, me?.gender) && Date.now() < x.at - ASK_CUTOFF
  useEffect(() => {
    if (!ask || popped.current || !canAsk) return
    popped.current = true
    const k = setTimeout(() => tryIt.current(), 450)
    return () => clearTimeout(k)
  }, [ask, canAsk])
  const [asking, setAsking] = useState(false)
  const [person, setPerson] = useState<Person | null>(null)
  // Food friends the host is picking from.
  const [handing, setHanding] = useState(false)
  const [inviting, setInviting] = useState(false)
  // The host taking someone off: why, and whether to report them too.
  const [removing, setRemoving] = useState(false)
  const [removeWhy, setRemoveWhy] = useState<RemoveReason | null>(null)
  const [alsoReport, setAlsoReport] = useState(true)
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
  // Check-in opens, cancelling closes and the meal starts by the clock, so look again now and then even when nothing else changes.
  const [, tick] = useState(0)
  useEffect(() => {
    const k = setInterval(() => tick((n) => n + 1), 15_000)
    return () => clearInterval(k)
  }, [])
  const { data: plans } = useData('tables', { city: me?.city ?? 'Sài Gòn' })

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
  // Asks close an hour before the meal, so the host isn't deciding at the last minute.
  const closed = Date.now() >= x.at - ASK_CUTOFF
  // A women-only table, seen by someone else: they can look, not ask.
  const notForMe = !allowed(x, me?.gender)
  // Trying for a stool opens the question, or says why it can't.
  // Say so before they write an answer, not after.
  const clash = !!plans?.mine.some((y) => y.id !== x.id && (y.mine === 'host' || y.mine === 'seated') && Math.abs(y.at - x.at) < GAP)
  const tryAsk = () => (notForMe ? say('women-only') : Date.now() >= x.at - ASK_CUTOFF ? say('too-late') : (me?.pausedUntil ?? 0) > Date.now() ? say('paused') : clash ? say('clash') : setAsking(true))
  tryIt.current = tryAsk
  const inside = !!x.where
  const shared = x.mine === 'host' ? [] : x.host.foods.filter((f) => me?.foods.includes(f))
  const place = x.where && `${x.where.place}, ${x.where.address}, ${x.city}`
  const tell = () =>
    Share.share({
      message: t(
        `Mình đi ăn với một nhóm trên Scooch: ${when(x.at, lang)}, ${place}. Tới ${clockTime(endOf(x))} mà chưa thấy nhắn thì gọi mình nha.`,
        `I’m eating with a group from Scooch: ${when(x.at, lang)}, ${place}. If you haven’t heard from me by ${clockTime(endOf(x))}, call me.`,
      ),
    }).catch(() => {})
  const closePerson = () => (setPerson(null), setRemoving(false), setRemoveWhy(null), setAlsoReport(true), setReporting(false), setWhy(''), setFull(false))
  const heir = x.heir ? x.people.find((p) => p.id === x.heir) : undefined
  const canRemove = x.mine === 'host' && !started && !!person && person.id !== me?.id && x.people.some((p) => p.id === person.id)
  const bad = !!removeWhy && badReasons.includes(removeWhy)
  const free = x.seats - x.people.length
  // Stools nobody has and nobody has been offered.
  const room = free - (x.invites ?? []).filter((i) => i.state === 'waiting').length
  const canInvite = (me?.friends ?? []).filter((f) => !x.people.some((p) => p.id === f.id) && !x.invites?.some((i) => i.person.id === f.id))
  const answer = async (yes: boolean) => {
    if ((await go(() => call('answer', { id, yes }), yes ? ['Đang giữ ghế…', 'Saving your stool…'] : undefined)) && yes) buzz('match')
  }
  const soon = x.at - Date.now()
  // In the last hour people are on their way, so a table with guests goes ahead.
  const noCancel = x.mine === 'host' && x.people.length > 1 && soon < CANCEL_CUTOFF
  const iConfirmed = !!me && x.confirmed.includes(me.id)
  // How late you last said you'd be, so the buttons show it and the same thing isn't sent twice.
  const told = Number(x.chat?.findLast((m) => m.kind === 'late' && m.from === me?.id)?.text ?? 0)
  const canLate = inside && !x.over && Math.abs(soon) <= 30 * 60_000
  const canPost = inside && started && Date.now() < endOf(x)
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
  // The host, with stools to fill: inviting comes before everything else.
  const filling = x.mine === 'host' && !started && room > 0
  const alone = x.mine === 'host' && !started && x.people.length === 1
  // Shared to Zalo or Messenger: what, where roughly, when and how many stools. Never the address.
  const invite = () =>
    Share.share({
      message: t(
        `${x.title}\n${t(...dishName[x.dish])} · ${x.area}, ${x.city} · ${when(x.at, lang)}\nCòn ${free} ghế. Xin ngồi ké trên Scooch: ${ExpoLinking.createURL(`/table/${x.id}`)}`,
        `${x.title}\n${t(...dishName[x.dish])} · ${x.area}, ${x.city} · ${when(x.at, lang)}\n${free} ${free === 1 ? 'stool' : 'stools'} left. Ask for one on Scooch: ${ExpoLinking.createURL(`/table/${x.id}`)}`,
      ),
    }).catch(() => {})

  return (
    <View style={{ flex: 1, backgroundColor: pavement(x.area) }}>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={{ paddingBottom: bottom + 110 }}>
        <StreetHero
          table={x}
          width={width}
          room={Math.min(270, height * 0.29)}
          top={top}
          place={far === null ? x.area : `${x.area} · ${howFar(far, !inside || x.where?.lat == null)}`}
          question={x.mine !== 'host' && !inside}
          onQuestion={canAsk ? tryAsk : undefined}
          asked={x.mine === 'host' ? x.asks.filter((a) => a.state === 'waiting').flatMap((a) => (a.plus ? [a.person, a.plus] : [a.person])) : x.mine === 'waiting' && me ? [me] : undefined}
          onAsked={x.mine === 'host' ? setPerson : undefined}
          onEmpty={filling ? () => setInviting(true) : x.mine === 'none' && !x.invited && !started ? tryAsk : undefined}
          onPerson={(p) => setPerson(x.people.find((y) => y.id === p)!)}
          here={canCheckIn ? arrived : undefined}
        />
        <View style={s.page}>
        {/* For the host, people asking come first: it's the one thing waiting on you. */}
        {x.asks.length > 0 && (
          <T kind="bold" style={{ marginBottom: -8 }}>{t(`Xin ngồi ké (${x.asks.length})`, `Scooch requests (${x.asks.length})`)}</T>
        )}
        {x.asks.map((a) => (
          <View key={a.person.id} style={s.box}>
            <PersonGlance person={a.person} note={a.answer} asking onPress={() => setPerson(a.person)} />
            {a.state === 'waiting' && a.expires && <T kind="small" color={c.soft}>{t(`Hết hạn sau ${timeLeft(a.expires - Date.now(), lang)} nếu chưa trả lời`, `Runs out in ${timeLeft(a.expires - Date.now(), lang)} if you don’t answer`)}</T>}
            {a.plus && (
              <View style={{ gap: 6 }}>
                <T kind="small" color={c.soft}>{t(`Đi cùng bạn ăn của ${a.person.name} (cần 2 ghế)`, `Bringing a food friend (needs 2 stools)`)}</T>
                <PersonGlance person={a.plus} asking onPress={() => setPerson(a.plus)} />
              </View>
            )}
            {a.state === 'waiting' && free >= (a.plus ? 2 : 1) && room < (a.plus ? 2 : 1) && (
              <T kind="small" color={c.danger}>{t('Ghế này bạn đã mời bạn ăn và đang chờ trả lời. Cho người này vào thì có thể hết chỗ.', 'You’ve offered this stool to a food friend who hasn’t answered yet. Letting this person in may leave them without one.')}</T>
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

        {x.mine === 'host' && !started && (room > 0 || (x.invites ?? []).length > 0) && (
          <View style={s.box}>
            <T kind="title" style={{ fontSize: 20, lineHeight: 29 }}>{room > 0 ? t(`Còn ${room} ghế trống`, `${room} ${room === 1 ? 'stool' : 'stools'} to fill`) : t('Bạn đã rủ', 'You invited')}</T>
            {(x.invites ?? []).map((i) => (
              <View key={i.person.id} style={s.line}>
                <View style={{ flex: 1 }}><PersonMini person={i.person} /></View>
                <T kind="bold" color={i.state === 'accepted' ? '#17A86B' : c.soft} style={{ fontSize: 14 }}>{i.state === 'accepted' ? t('Đi nha!', 'Coming') : i.state === 'declined' ? t('Không đi được', 'Can’t make it') : t('Đang chờ', 'Waiting')}</T>
              </View>
            ))}
            {room > 0 && (
              <View style={s.line}>
                <Btn tone="white" style={[s.half, s.edge]} label={t('Rủ bạn ăn', 'Invite a friend')} onPress={() => setInviting(true)} />
                {/* Alone, sharing is the big button below. */}
                {!alone && <Btn tone="white" style={[s.half, s.edge]} label={t('Chia sẻ', 'Share')} onPress={invite} />}
              </View>
            )}
          </View>
        )}

        {x.mine !== 'host' && (
          <Rise i={1} style={s.box}>
            <T kind="bold" color={c.soft} style={{ fontSize: 14 }}>{t('Chủ bàn', 'Your host')}</T>
            <PersonGlance person={x.host} sure={reliable(x.host)} onPress={() => setPerson(x.host)} />
            {reliable(x.host) && (
              <View style={s.badge}>
                <SealCheckIcon size={17} color="#17A86B" weight="fill" />
                <T kind="bold" style={{ fontSize: 13.5, flexShrink: 1 }}>{t('Chủ bàn uy tín: luôn có mặt, không huỷ sát giờ', 'Reliable host: always shows up, never cancels late')}</T>
              </View>
            )}
          </Rise>
        )}
        {inside && x.over && <TableMates table={x} onPerson={setPerson} style={s.box} />}
        {x.people.filter((p) => p.id !== x.host.id).length > 0 && !(inside && x.over) && (
          <Rise i={2} style={{ gap: 10 }}>
            <T kind="bold">{t(`Ai đang ngồi (${x.people.length}/${x.seats})`, `Who’s going (${x.people.length}/${x.seats})`)}</T>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
              {x.people.map((p) => (
                <Pressable key={p.id} onPress={() => setPerson(p)} accessibilityRole="button" accessibilityLabel={t(`Xem hồ sơ ${p.name}`, `See ${p.name}’s profile`)} style={({ pressed }) => [s.guest, pressed && { transform: [{ scale: 0.96 }] }]}>
                  <View style={{ marginTop: 4, marginBottom: 10 }}><Face person={p} size={50} /></View>
                  <T kind="bold" numberOfLines={1} style={{ fontSize: 14 }}>{p.name}</T>
                  <T kind="small" color={c.soft} numberOfLines={1}>{p.id === x.host.id ? t('Chủ bàn', 'Host') : gen(p.birthYear, lang)}</T>
                </Pressable>
              ))}
            </ScrollView>
          </Rise>
        )}

        {x.heir === me?.id && !started && (
          <Rise>
            <View style={s.box}>
              <View style={s.line}>
                <CrownIcon size={28} color="#F4A100" weight="fill" />
                <T kind="title" style={{ flex: 1, fontSize: 19, lineHeight: 27 }}>{t(`${x.host.name} nhờ bạn làm chủ bàn`, `${x.host.name} wants you to host`)}</T>
              </View>
              <T color={c.soft}>{t('Bạn sẽ duyệt người xin ghế, sửa bàn và lo chuyện tới quán.', 'You’d answer requests, edit the table and look after the meal.')}{x.pay === 'treat' ? t(' Bàn này chủ bàn mời, nên bạn sẽ trả tiền cho cả bàn.', ' The host is paying at this table, so the bill would be yours.') : ''}</T>
              <View style={s.line}>
                <Btn tone="white" label={t('Không được', 'No, sorry')} disabled={busy} style={[s.half, s.edge]} onPress={() => go(() => call('takeHost', { id, yes: false }))} />
                <Btn label={t('Để mình lo', 'I’ll host')} disabled={busy} style={s.half} onPress={() => go(async () => (await call('takeHost', { id, yes: true }), buzz('success')))} />
              </View>
            </View>
          </Rise>
        )}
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
            <View style={s.box}>
              <T kind="title" style={{ fontSize: 21, lineHeight: 31 }}>{t('Tới quán rồi?', 'Made it to the table?')}</T>
              <T color={c.soft}>{t('Điểm danh để cả bàn biết bạn đã tới. Ai đã điểm danh thì không bị tính là bùng kèo.', 'Check in so the table knows you’re here. Nobody who checked in can be marked as a no-show.')}</T>
              <SignButton label={t('Tôi tới rồi', 'I’m here')} size={54} wide="100%" paint="#17A86B" rim="#FFFFFF" disabled={busy} onPress={() => void checkIn()}>
                <MapPinIcon size={19} color="#FFFFFF" weight="fill" /><T kind="bold" color="#FFFFFF">{t('Tôi tới rồi', 'I’m here')}</T>
              </SignButton>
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
                        <Face person={p} size={34} />
                        <T kind="small" style={{ fontWeight: '700' }}>{p.name}</T>
                      </View>
                    </Pop>
                  </Rise>
                ))}
              </View>
            )}
            {x.mine === 'host' && notYet.filter((p) => p.id !== me?.id).map((p) => (
              <View key={p.id} style={s.line}>
                <Face person={p} size={34} still />
                <T style={{ flex: 1 }}>{p.name}</T>
                <Btn tone="white" style={[s.edge, { minHeight: 40, paddingHorizontal: 14 }]} label={t('Đã tới', 'Check in')} disabled={busy} onPress={() => void checkIn(p.id)} accessibilityLabel={t(`Điểm danh ${p.name}`, `Check in ${p.name}`)} />
              </View>
            ))}
          </View>
        )}
        {canLate && !iArrived && (
          <View style={s.box}>
            <T kind="bold">{told ? t(`Cả bàn đã biết bạn trễ khoảng ${told} phút`, `The table knows you’re about ${told} min late`) : t('Tới trễ? Báo cả bàn một tiếng', 'Running late? Tell the table')}</T>
            {told > 0 && <T kind="small" color={c.soft}>{t('Đổi giờ? Chọn số khác.', 'Changed? Pick another time.')}</T>}
            <View style={s.line}>
              {[10, 20, 30].map((m) => <Btn key={m} tone={told === m ? 'ink' : 'white'} label={`${told === m ? '✓ ' : ''}${t(`${m} phút`, `${m} min`)}`} disabled={busy} accessibilityState={{ selected: told === m }} style={[s.half, s.edge]} onPress={() => told !== m && go(async () => (await call('late', { id, minutes: m }), buzz('success')))} />)}
            </View>
          </View>
        )}
        {inside && started && x.album && <Album table={x} album={x.album} style={s.box} />}
        <EndMeal x={x} />
        {inside && (started || x.pay === 'price') && <PayBack table={x} style={s.box} />}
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
        {canPost && (
          <View style={s.line}>
            <Btn style={s.half} label={t('Đăng bài', 'Post')} onPress={() => router.push(`/post/${id}`)} />
            <Btn tone="white" style={[s.half, s.edge]} label={t('Thêm tin', 'Add story')} onPress={() => router.push(`/post/${id}?as=story`)} />
          </View>
        )}

        <Board style={s.board}>
          <Fact icon={<ClockIcon size={24} color={INK} weight="fill" />} head={`${when(x.at, lang)} – ${clockTime(x.at + lasts(x))}`} text={t(`${t(...dishName[x.dish])} · khoảng ${long(lasts(x), 'vi')}`, `${t(...dishName[x.dish])} · about ${long(lasts(x), 'en')}`)} />
          {(x.womenOnly || x.lgbtq) && <Fact icon={<View style={[{ width: 24, height: 24, borderRadius: 12 }, forLook[x.womenOnly ? 'women' : 'lgbtq']]} />} head={t(...forName[x.womenOnly ? 'women' : 'lgbtq'])} text={t(...forNote[x.womenOnly ? 'women' : 'lgbtq'])} />}
          {x.vibe && <Fact icon={<Bulb color={vibeLook[x.vibe].color} />} head={t(...vibeName[x.vibe])} text={t(...vibeNote[x.vibe])} />}
          <Fact icon={<TranslateIcon size={24} color={INK} weight="fill" />} head={t(...tableLangName[x.lang])} text={x.lang === 'both' ? t('Nửa Việt nửa Anh, ai cũng tập', 'Half and half, everyone practises') : t('Ngôn ngữ chính của bàn', 'What the table will mostly speak')} />
          {inside && !x.over && (
            <Fact icon={<CheckIcon size={24} color={INK} weight="bold" />} head={t(`${x.confirmed.length}/${x.people.length} đã chốt kèo`, `${x.confirmed.length} of ${x.people.length} confirmed`)} text={x.people.filter((p) => x.confirmed.includes(p.id)).map((p) => p.name).join(', ') || '…'} />
          )}
          <Fact icon={<CoinsIcon size={24} color={INK} weight="fill" />} head={x.amount ? `${x.pay === 'price' ? '' : t('Khoảng ', 'About ')}${money(x.amount)}${t('/người', ' each')}` : t('Miễn phí cho bạn', 'Free for you')} text={`${t(...payName[x.pay])}${x.pay === 'treat' ? '' : t(', trả tại quán', ', paid at the table')}`} />
          <Fact
            icon={<MapPinIcon size={24} color={INK} weight="fill" />}
            head={x.where?.place ?? x.area}
            text={[
              x.where ? x.where.address || x.area : t('Địa chỉ hiện ra khi bạn có ghế', 'You’ll see the address once you have a seat'),
              far !== null ? t(`Cách bạn ${howFar(far, !inside || x.where?.lat == null)}`, `${howFar(far, !inside || x.where?.lat == null)} from you`) : null,
            ].filter(Boolean).join('\n')}
          />
          {rating?.rating != null && (
            <Fact icon={<StarIcon size={24} color={INK} weight="fill" />} head={stars(rating.rating, rating.count, rating.price, lang)} text={t('Đánh giá trên Google Maps', 'Rating on Google Maps')} />
          )}
          {/* Until you have a seat it's only the ward, on our own map. With one, it's the real street. */}
          {!x.over && !(inside && x.where?.lat != null) && <CityMap city={x.city} height={170} focus={x.area} marks={[{ area: x.area, label: x.area }]} label={t(`Bàn này ở phường ${x.area}`, `This table is in ${x.area}`)} />}
          {!x.over && inside && x.where?.lat != null && (settled && spot ? <Map height={220} center={spot} showsMe={!!here} label={t('Bản đồ tới quán', 'Map to the place')} pins={onMap} /> : <View style={{ height: 220 }} />)}
        </Board>

        {!x.over && (
          <View style={s.tiles}>
            {x.where?.address ? <Tile icon={<NavigationArrowIcon size={22} color={INK} weight="fill" />} label={t('Chỉ đường', 'Directions')} onPress={directions} /> : null}
            {inside && !started && (
              <Tile icon={<CalendarPlusIcon size={22} color={INK} weight="bold" />} label={t('Thêm lịch', 'Calendar')} onPress={() => openLink(calendarLink(x, t(`Bàn ăn trên Scooch với ${x.people.map((p) => p.name).join(', ')}`, `A Scooch table with ${x.people.map((p) => p.name).join(', ')}`)))} />
            )}
            {!filling && <Tile icon={<ShareNetworkIcon size={22} color={INK} weight="bold" />} label={t('Rủ bạn', 'Invite')} onPress={invite} />}
            {x.where ? <Tile icon={<MapPinIcon size={22} color={INK} weight="bold" />} label={t('Báo người thân', 'Tell someone')} onPress={tell} /> : null}
          </View>
        )}

        {(shared.length > 0 || x.friends.length > 0) && (
          <View style={{ gap: 4 }}>
            {x.friends.length > 0 && !inside && <T kind="bold">{t(`Bạn ăn của bạn ở bàn này: ${x.people.filter((p) => x.friends.includes(p.id)).map((p) => p.name).join(', ')}`, `Your food friends at this table: ${x.people.filter((p) => x.friends.includes(p.id)).map((p) => p.name).join(', ')}`)}</T>}
            {shared.length > 0 && <T kind="bold">{t(`Bạn và ${x.host.name} cùng mê ${shared.map((f) => dishName[f][0].toLowerCase()).join(', ')}`, `You and ${x.host.name} both love ${shared.map((f) => dishName[f][1].toLowerCase()).join(', ')}`)}</T>}
          </View>
        )}
        {x.mine === 'host' && !started && (
          <Group title={t('Quản lý bàn', 'Manage your table')} style={s.outline}>
            <Row icon={<PencilSimpleIcon size={20} color={c.ink} weight="bold" />} label={t('Sửa bàn', 'Edit table')} onPress={() => setEditing(true)} />
            {x.people.length > 1 && <Row icon={<CrownIcon size={20} color={c.ink} weight="bold" />} label={t('Nhờ người khác làm chủ', 'Make someone else host')} value={heir ? t(`Chờ ${heir.name}`, `Asked ${heir.name}`) : undefined} onPress={() => setHanding(true)} />}
            <Row danger icon={<TrashIcon size={20} color={c.danger} weight="bold" />} label={t('Huỷ bàn', 'Cancel table')} value={noCancel ? t('Đã quá hạn', 'Too late') : undefined} onPress={() => (noCancel ? say('too-late-cancel') : setLeaving(true))} />
          </Group>
        )}
        {x.mine === 'seated' && !started && <Btn tone="plain" label={t('Nhường ghế lại', 'Give up my seat')} onPress={() => setLeaving(true)} />}
        </View>
      </Animated.ScrollView>
      <Confetti play={cheered || null} />
      {/* The back and save buttons stay put; the title joins them once it has scrolled away. */}
      <Head
        y={y}
        title={x.title}
        color={c.ground[x.dish]}
        from={100}
        left={<Round label={t('Quay lại', 'Back')} onPress={back}><ArrowLeftIcon size={22} color={c.ink} weight="bold" /></Round>}
        right={x.mine === 'none' && !started ? <Save id={x.id} style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c.white }} /> : <View style={{ width: 48 }} />}
      />

      <View style={[s.bottom, { paddingBottom: bottom + 14, backgroundColor: pavement(x.area) }]}>
        {x.toThank.length > 0 ? (
          <Btn label={t('Dán sticker cho cả bàn', 'Hand out stickers')} onPress={() => router.push(`/thanks/${id}`)} />
        ) : alone ? (
          <Btn icon={<ShareNetworkIcon size={21} color={c.white} weight="bold" />} label={t('Chia sẻ bàn này', 'Share table')} onPress={invite} />
        ) : inside ? (
          <Btn icon={<ChatCircleDotsIcon size={22} color={c.white} weight="fill" />} label={t('Vào nhóm chat', 'Open the chat')} onPress={() => router.push(`/chat/${id}`)} />
        ) : x.invited ? (
          <View style={{ gap: 8 }}>
            <T kind="bold" style={{ textAlign: 'center' }}>{t(`${x.host.name} rủ bạn vào bàn này`, `${x.host.name} invited you to this table`)}</T>
            <View style={s.line}>
              <Btn tone="white" label={t('Từ chối', 'Decline')} disabled={busy} style={s.half} onPress={() => void answer(false)} />
              <Btn label={t('Đi chứ!', 'Accept')} disabled={busy} style={s.half} onPress={() => void answer(true)} />
            </View>
          </View>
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
        ) : notForMe && !started ? (
          <View style={{ gap: 8 }}>
            <View style={{ gap: 2 }}>
              <T kind="bold" style={{ textAlign: 'center' }}>{t('Bàn này chỉ dành cho nữ', 'This table is for women only')}</T>
              <T kind="small" style={{ textAlign: 'center' }}>{t('Chủ bàn chỉ nhận nữ, nên bạn không xin ghế được.', 'The host is only taking women, so you can’t ask for a stool.')}</T>
            </View>
            <Btn label={t('Xem bàn khác', 'See other tables')} onPress={() => router.dismissTo('/')} />
          </View>
        ) : closed ? (
          <View style={{ gap: 8 }}>
            <View style={{ gap: 2 }}>
              <T kind="bold" style={{ textAlign: 'center' }}>{started ? t('Bàn này đã bắt đầu rồi', 'This table has already started') : t('Trễ mất rồi, không xin ghế được nữa', 'Too late to join this table')}</T>
              <T kind="small" style={{ textAlign: 'center' }}>{t(`Bàn ngừng nhận người 1 tiếng trước giờ ăn, lúc ${clockTime(x.at - ASK_CUTOFF)}.`, `Requests closed at ${clockTime(x.at - ASK_CUTOFF)}, 1 hour before it starts.`)}</T>
            </View>
            <Btn label={t('Xem bàn khác', 'See other tables')} onPress={() => router.dismissTo('/')} />
          </View>
        ) : (
          <View style={{ gap: 6 }}>
            {soon < 4 * 3600_000 && <T kind="small" style={{ textAlign: 'center' }}>{t(`Xin ghế trước ${clockTime(x.at - ASK_CUTOFF)}, 1 tiếng trước giờ ăn`, `Ask before ${clockTime(x.at - ASK_CUTOFF)}, 1 hour before it starts`)}</T>}
            <Btn label={free <= 0 ? t('Kín rồi. Xin vào hàng chờ', 'Full. Join the waitlist') : t('Xin ghế', 'Join')} onPress={tryAsk} />
          </View>
        )}
      </View>

      <AskSheet table={asking ? x : null} onClose={() => setAsking(false)} />
      <Sheet open={inviting} onClose={() => setInviting(false)}>
        <T kind="title">{t('Rủ ai đi cùng?', 'Who’s coming along?')}</T>
        <T color={c.soft}>{canInvite.length ? t('Bạn ấy nhận thông báo và lời mời trong khung chat của hai bạn.', 'They get a notification, and the invite in your chat together.') : me?.friends.length ? t('Bạn đã rủ hết bạn ăn của mình rồi.', 'You’ve already asked all your food friends.') : t('Bạn chưa có bạn ăn nào. Sau bữa ăn, bấm "Kết bạn" với người ngồi cùng bàn.', 'No food friends yet. After a meal, tap “Add friend” next to someone you ate with.')}</T>
        {canInvite.map((f) => (
          <View key={f.id} style={s.line}>
            <View style={{ flex: 1 }}><PersonMini person={f} /></View>
            <Btn label={t('Rủ', 'Invite')} disabled={busy || room <= 0} style={{ minHeight: 44, paddingHorizontal: 20 }} onPress={async () => {
              if (await go(() => call('invite', { id, person: f.id }), ['Đang gửi lời mời…', 'Sending the invite…'])) (buzz('send'), setInviting(false))
            }} />
          </View>
        ))}
        {/* The sheet slides away first: iPhones won't open the share sheet over one that's closing. */}
        <Btn tone={canInvite.length ? 'white' : undefined} style={canInvite.length ? s.edge : undefined} label={t('Chia sẻ qua Zalo, Messenger…', 'Share it somewhere else')} onPress={() => (setInviting(false), setTimeout(() => void invite(), 400))} />
      </Sheet>
      <Sheet open={handing && x.mine === 'host'} onClose={() => setHanding(false)}>
        <T kind="title">{t('Ai làm chủ bàn?', 'Who should host?')}</T>
        <T color={c.soft}>{x.people.length > 1 ? t('Bạn ấy phải đồng ý trước. Sau đó bạn vẫn giữ ghế như một khách.', 'They have to say yes first. After that you keep your stool as a guest.') : t('Chưa có ai khác trong bàn. Khi có khách, bạn có thể nhờ họ làm chủ.', 'Nobody else is at the table yet. Once a guest joins, you can ask them to take over.')}</T>
        {x.people.filter((p) => p.id !== me?.id).map((p) => (
          <View key={p.id} style={s.line}>
            <View style={{ flex: 1 }}><PersonMini person={p} /></View>
            {x.heir === p.id ? (
              <Btn tone="white" label={t('Thôi nhờ', 'Take back')} disabled={busy} style={{ minHeight: 44, paddingHorizontal: 16 }} onPress={() => go(() => call('offerHost', { id, person: null }))} />
            ) : (
              <Btn label={t('Nhờ', 'Ask')} disabled={busy} style={{ minHeight: 44, paddingHorizontal: 20 }} onPress={async () => { if (await go(() => call('offerHost', { id, person: p.id }))) (buzz('send'), setHanding(false)) }} />
            )}
          </View>
        ))}
      </Sheet>
      {x.mine === 'host' && <EditTable table={x} open={editing} onClose={() => setEditing(false)} />}
      <Sheet open={leaving} onClose={() => setLeaving(false)}>
        <T kind="title">{x.mine === 'host' ? t('Huỷ bàn này?', 'Cancel this table?') : t('Nhường ghế cho người khác?', 'Give your seat to someone else?')}</T>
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
        {x.mine === 'host' && x.people.length > 1 && soon >= LATE_CANCEL && soon < 24 * 3600_000 && (
          <View style={s.warn}>
            <T kind="bold" color={c.danger}>{t('Còn chưa tới 24 tiếng', 'Less than 24 hours to go')}</T>
            <T color={c.danger}>{t('Huỷ bây giờ sẽ hiện trên hồ sơ của bạn là một lần huỷ sát giờ.', 'Cancelling now shows on your profile as a late cancel.')}</T>
          </View>
        )}
        <Btn tone="danger" label={x.mine === 'host' ? t('Huỷ bàn', 'Cancel table') : t('Nhường ghế', 'Give up my seat')} disabled={busy || (x.mine === 'host' && !reason)} onPress={async () => (await go(() => call('leave', x.mine === 'host' ? { id, reason: reason!, note: note.trim() } : { id }))) && (setLeaving(false), x.mine === 'host' && back())} />
        <Btn tone="white" label={t('Vẫn đi', 'Still going')} onPress={() => setLeaving(false)} />
        {x.mine === 'host' && x.people.length > 1 && <Btn tone="plain" label={t('Nhờ người khác làm chủ bàn', 'Make someone else host instead')} onPress={() => (setLeaving(false), setTimeout(() => setHanding(true), 400))} />}
      </Sheet>
      <Sheet open={!!person} onClose={closePerson}>
        {person && !full && !removing && <PersonGlance person={person} />}
        {person && !full && !removing && <Btn tone="white" label={t('Xem hồ sơ đầy đủ', 'See full profile')} onPress={() => setFull(true)} />}
        {canRemove && !full && !removing && <Btn tone="plain" label={t('Mời rời bàn', 'Remove from this table')} onPress={() => setRemoving(true)} />}
        {person && canRemove && removing && (
          <>
            <View style={{ gap: 4 }}>
              <T kind="title">{t(`Mời ${person.name} rời bàn?`, `Remove ${person.name}?`)}</T>
              <T color={c.soft}>{t(`Vì sao? Chỉ đội Scooch thấy lý do. ${person.name} chỉ được báo là không còn ghế.`, `Why? Only the Scooch team sees the reason. ${person.name} is only told they no longer have a stool.`)}</T>
            </View>
            <Chips>{removeReasons.map((r) => <Chip key={r} label={t(...removeName[r])} on={removeWhy === r} onPress={() => setRemoveWhy(r)} />)}</Chips>
            <Field label={removeWhy === 'other' ? t('Chuyện gì đã xảy ra?', 'What happened?') : t('Kể thêm (không bắt buộc)', 'Tell us more (optional)')} value={why} onChangeText={setWhy} multiline maxLength={300} style={{ minHeight: 64, textAlignVertical: 'top' }} />
            {bad && <Chip label={`${alsoReport ? '✓ ' : ''}${t('Báo cáo với Scooch và chặn người này', 'Also report to Scooch and block')}`} on={alsoReport} onPress={() => setAlsoReport(!alsoReport)} style={{ alignSelf: 'flex-start' }} />}
            {soon < LATE_CANCEL && <T kind="bold" color={c.danger}>{t('Còn chưa tới 4 tiếng, có thể bạn ấy đã chuẩn bị đi. Chỉ làm vậy khi thật cần.', 'Less than 4 hours to go, so they may be getting ready. Only do this if you really need to.')}</T>}
            <T kind="small" color={c.soft}>{t('Mời khách rời bàn nhiều lần thì đội Scooch sẽ xem lại.', 'Removing guests often gets looked at by the Scooch team.')}</T>
            <Btn
              tone="danger"
              label={bad && alsoReport ? t('Mời rời bàn và báo cáo', 'Remove and report') : t('Mời rời bàn', 'Remove')}
              disabled={busy || !removeWhy || (removeWhy === 'other' && why.trim().length < 3)}
              onPress={async () => { if (await go(() => call('remove', { id, person: person.id, reason: removeWhy!, note: why.trim(), report: bad && alsoReport }))) closePerson() }}
            />
            <Btn tone="white" label={t('Giữ lại', 'Keep them')} onPress={() => (setRemoving(false), setRemoveWhy(null), setWhy(''))} />
          </>
        )}
        {person && full && <PersonCard person={person} />}
        {person && full && person.id !== me?.id && !reporting && (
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

const PersonMini = ({ person: p }: { person: Person }) => (
  <View style={s.line}>
    <Face person={p} size={42} />
    <T kind="bold" numberOfLines={1} style={{ flexShrink: 1 }}>{p.name}</T>
  </View>
)

const Fact = ({ icon, head, text }: { icon: ReactNode; head: string; text: string }) => (
  <View style={s.line}>
    {icon}
    <View style={{ flex: 1 }}>
      <T kind="bold" color={INK}>{head}</T>
      <T color="#5A6284">{text}</T>
    </View>
  </View>
)

/** The bulb over the table, in its vibe's colour. */
const Bulb = ({ color }: { color: string }) => <Svg width={24} height={28} viewBox="-12 -8 24 28"><Path d={box(-4.5, -6, 9, 8, 2)} fill={INK} /><Circle cy={9} r={9} fill={color} stroke={INK} strokeWidth={2.4} /><Circle cx={-3} cy={6} r={2.2} fill="#FFFFFF" opacity={0.9} /></Svg>

const s = sheet(() => ({
  page: { paddingHorizontal: 16, paddingTop: 20, gap: 18 },
  board: { paddingVertical: 14, gap: 14 },
  gone: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18, padding: 28 },
  warn: { backgroundColor: '#FDECEA', borderRadius: 16, padding: 12, gap: 2 },
  box: { backgroundColor: c.white, borderRadius: 16, borderWidth: 2.4, borderColor: INK, padding: 16, gap: 14 },
  outline: { borderRadius: 16, borderWidth: 2.4, borderColor: INK },
  line: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  half: { flex: 1, paddingHorizontal: 8, minHeight: 50 },
  edge: { borderWidth: 2, borderColor: c.ink },
  here: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingRight: 12, padding: 3, borderRadius: 14, backgroundColor: c.paper },
  guest: { width: 84, alignItems: 'center', gap: 2, backgroundColor: c.white, borderRadius: 14, borderWidth: 2.4, borderColor: INK, paddingVertical: 10, paddingHorizontal: 6 },
  badge: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: c.goodFill, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: { flexGrow: 1, flexBasis: 76, alignItems: 'center', gap: 6, backgroundColor: c.white, borderRadius: 14, borderWidth: 2.4, borderColor: INK, paddingVertical: 12, paddingHorizontal: 4 },
  tileIcon: { width: 44, height: 44, borderRadius: 22, borderWidth: 2.2, borderColor: INK, backgroundColor: '#FFC21A', alignItems: 'center', justifyContent: 'center' },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12 },
}))
