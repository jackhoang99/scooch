import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { endOf } from '../shared/core'
import type { Person, StoryView, TableView } from '../shared/core'
import { Album } from './Album'
import { EndMeal } from './EndMeal'
import { PersonSheet } from './PersonSheet'
import { mascotArt } from './art'
import { buzz } from './AskSheet'
import { CameraIcon, LockSimpleIcon, ChatCircleDotsIcon, DiceFiveIcon, MapPinIcon, NavigationArrowIcon, ShieldCheckIcon } from './icons'
import { leaveLive } from './liveMode'
import { Appear, Confetti, Float, Pop, Press, Pulse, Rise } from './motion'
import { openLink } from './open'
import { usePhotoUrls } from './photos'
import { StoryRow, StoryViewer, groupStories, useSeen } from './Stories'
import { useData, useDo, useStore } from './store'
import { TableArt } from './TableArt'
import { c, sheet } from './theme'
import { unread } from './unread'
import { Btn, Pic, Sheet, T } from './ui'
import { clockTime, timeLeft } from './when'
import { PostLocked } from './PostLocked'
import { useFrame } from './frame'

const RED = '#E8412F'

/**
 * While you're at a meal, the home screen is the meal: who's here, the chat,
 * the album, a photo for Explore, and a way out to everything else. Like a ride
 * in progress in a ride-hailing app.
 */
export function LiveTable({ table: x, onMenu }: { table: TableView; onMenu: (s: StoryView) => void }) {
  const { t, lang, me, call } = useStore()
  const { top, bottom } = useSafeAreaInsets()
  const { width } = useFrame()
  const { go, busy } = useDo()
  const [now, setNow] = useState(Date.now)
  // Every second in the last minute before the start, so "Starts in 59 secs" counts down and the table goes live on time.
  // Otherwise every 15 seconds, on the next 15 or at the start, whichever comes first.
  useEffect(() => {
    const left = x.at - now
    // Wakes just after each second turns over: a timer that fires a hair early would show the same second twice and then skip one.
    const wait = left > 0 && left <= 61_000 ? (left % 1000 || 1000) + 30 : left > 0 ? Math.min(15_000, left - 60_000) : 15_000
    const id = setTimeout(() => setNow(Date.now()), Math.max(50, wait))
    return () => clearTimeout(id)
  }, [now, x.at])
  const [cheered, setCheered] = useState(0)
  const [safe, setSafe] = useState(false)

  const started = now >= x.at
  const arrived = x.arrived ?? []
  const iArrived = !!me && arrived.includes(me.id)
  const newChat = unread(x, me?.id)

  // This week's stories, so the rest of the city is one tap away.
  const { data: stories } = useData('stories', { city: me!.city })
  const urls = usePhotoUrls(stories?.map((y) => y.photo) ?? [])
  const { seen, mark } = useSeen()
  const groups = groupStories(stories ?? [], seen)
  const [watching, setWatching] = useState<number | null>(null)
  const [who, setWho] = useState<Person | null>(null)
  const [frozen, setFrozen] = useState(groups)
  const posted = !!stories?.some((y) => y.author.id === me?.id && y.table.id === x.id)
  const canPost = started && now < endOf(x) && !posted
  const [locked, setLocked] = useState(false)
  const addPhoto = () => (canPost ? router.push(`/post/${x.id}`) : started ? router.navigate('/explore') : setLocked(true))

  const checkIn = () =>
    go(async () => {
      await call('here', { id: x.id })
      buzz('success')
      setCheered(Date.now())
    })
  const directions = () =>
    openLink(
      x.where?.lat != null
        ? `https://www.google.com/maps/search/?api=1&query=${x.where.lat},${x.where.lng}${x.where.placeId ? `&query_place_id=${x.where.placeId}` : ''}`
        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${x.where?.place ?? ''}, ${x.where?.address ?? ''}`)}`,
    )

  const status = started
    ? t(`Đã bắt đầu ${timeLeft(now - x.at, 'vi')} trước · còn ${timeLeft(endOf(x) - now, 'vi')}`, `Started ${timeLeft(now - x.at, 'en')} ago · ${timeLeft(endOf(x) - now, 'en')} left`)
    : t(`Bắt đầu sau ${timeLeft(x.at - now, lang)}`, `Starts in ${timeLeft(x.at - now, lang)}`)

  return (
    <View style={{ flex: 1, backgroundColor: c.paper }}>
      <ScrollView contentContainerStyle={{ paddingTop: top + 10, paddingHorizontal: 20, paddingBottom: bottom + 110, gap: 18 }} showsVerticalScrollIndicator={false}>
        <Appear>
          <View style={s.headRow}>
            <View style={s.live} accessibilityLabel={t('Đang diễn ra', 'Happening now')}>
              <Pulse color="#FFFFFF" size={7} />
              <T kind="bold" color="#FFFFFF" style={{ fontSize: 12, letterSpacing: 1 }}>{started ? t('ĐANG ĂN', 'LIVE') : t('SẮP ĂN', 'SOON')}</T>
            </View>
            <T kind="small" color={c.soft} style={{ flex: 1 }} numberOfLines={1}>{status}</T>
          </View>
        </Appear>
        <Appear delay={60}>
          <T kind="big">{x.title}</T>
          {x.where && (
            <Press onPress={directions} accessibilityRole="link" style={s.place}>
              <MapPinIcon size={18} color={c.ink} weight="fill" />
              <T kind="bold" numberOfLines={1} style={{ flex: 1 }}>{x.where.place}</T>
              <NavigationArrowIcon size={18} color={c.soft} weight="bold" />
            </Press>
          )}
        </Appear>

        {/* The table itself, everyone on their stool, gently bouncing. */}
        <Appear delay={120}>
          <Press onPress={() => router.push(`/table/${x.id}`)} accessibilityRole="button" accessibilityLabel={t('Xem bàn', 'See the table')} depth={0.98} style={[s.hero, { backgroundColor: c.ground[x.dish] }]}>
            <TableArt size={Math.min(width - 80, 300)} dish={x.dish} people={x.people} seats={x.seats} here={arrived} />
          </Press>
        </Appear>

        {/* Checking in: the one thing to do when you sit down. */}
        <Rise i={3}>
          {!iArrived ? (
            <View style={[s.card, { backgroundColor: c.ink }]}>
              <View style={s.headRow}>
                <Float seed={2} size={52}><Pic art={mascotArt[me!.mascot]} size={52} /></Float>
                <View style={{ flex: 1 }}>
                  <T kind="title" color={c.white} style={{ fontSize: 20, lineHeight: 28 }}>{t('Tới quán rồi?', 'Made it?')}</T>
                  <T color="#ffffffcc">{t('Điểm danh để cả bàn biết.', 'Check in so the table knows.')}</T>
                </View>
              </View>
              <Btn tone="white" icon={<MapPinIcon size={19} color={c.ink} weight="fill" />} label={t('Tôi tới rồi', 'I’m here')} disabled={busy} onPress={() => void checkIn()} />
            </View>
          ) : (
            <View style={s.card}>
              <T kind="bold">{t(`${arrived.length}/${x.people.length} người đã tới`, `${arrived.length} of ${x.people.length} here`)}</T>
              <View style={s.faces}>
                {x.people.map((p) => {
                  const here = arrived.includes(p.id)
                  return (
                    <Pop key={p.id} when={here} big={1.2}>
                      <View style={[s.face, { backgroundColor: c.stool[p.color], opacity: here ? 1 : 0.35 }]} accessibilityLabel={`${p.name}${here ? '' : t(' chưa tới', ' not here yet')}`}>
                        <Pic art={mascotArt[p.mascot]} size={30} still={!here} />
                      </View>
                    </Pop>
                  )
                })}
              </View>
            </View>
          )}
        </Rise>

        {/* The things people do at the table, each one tap. */}
        <View style={s.grid}>
          <Tile i={4} color="#FFC928" icon={<ChatCircleDotsIcon size={26} color={c.ink} weight="fill" />} label={t('Trò chuyện', 'Chat')} badge={newChat} onPress={() => router.push(`/chat/${x.id}`)} />
          <Tile i={5} color="#9DDCFF" icon={<DiceFiveIcon size={26} color={c.ink} weight="fill" />} label={t('Phá băng', 'Icebreakers')} onPress={() => router.push(`/play/${x.id}`)} />
          <Tile i={6} color="#FFB3D1" icon={<CameraIcon size={26} color={c.ink} weight="fill" />} label={posted ? t('Đã đăng', 'Posted') : t('Đăng ảnh', 'Post photo')} locked={started ? undefined : t(`Từ ${clockTime(x.at)}`, `From ${clockTime(x.at)}`)} onPress={addPhoto} />
          <Tile i={7} color="#B8F0C9" icon={<ShieldCheckIcon size={26} color={c.ink} weight="fill" />} label={t('An toàn', 'Safety')} onPress={() => setSafe(true)} />
        </View>

        {started && x.album && <Rise i={8}><Album table={x} album={x.album} /></Rise>}

        {/* The rest of the city, still one tap away. */}
        <Rise i={9}>
          <View style={[s.card, { gap: 10 }]}>
            <View style={s.headRow}>
              <T kind="title" style={{ flex: 1, fontSize: 20, lineHeight: 28 }}>{t('Mọi người đang ăn gì', 'What others are eating')}</T>
              <Press onPress={() => router.navigate('/explore')} accessibilityRole="link"><T kind="bold" color={c.soft}>{t('Khám phá', 'Explore')}</T></Press>
            </View>
            {groups.length ? (
              <StoryRow groups={groups} seen={seen} canAdd={canPost} opens={started ? undefined : t(`Từ ${clockTime(x.at)}`, `From ${clockTime(x.at)}`)} onAdd={posted ? undefined : addPhoto} onOpen={(i) => (setFrozen(groups), setWatching(i))} />
            ) : (
              <T color={c.soft}>{t('Chưa có ảnh nào tuần này. Bạn đăng đầu tiên nhé!', 'No photos this week yet. Be the first!')}</T>
            )}
          </View>
        </Rise>

        <PostLocked open={locked} table={x} onClose={() => setLocked(false)} />
        <EndMeal x={x} />
        <Btn tone="plain" label={t('Xem cả Scooch', 'See all of Scooch')} onPress={() => leaveLive(x.id)} />
      </ScrollView>

      {/* Keeps the title from sliding under the clock and the notch. */}
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: top, backgroundColor: c.paper }} />
      <StoryViewer key={watching ?? 'shut'} groups={watching === null ? groups : frozen} start={watching} urls={urls} seen={seen} onSeen={mark} onClose={() => setWatching(null)} onMenu={onMenu} onPerson={(p) => setTimeout(() => setWho(p), 400)} />
      <PersonSheet person={who} onClose={() => setWho(null)} />
      <Sheet open={safe} onClose={() => setSafe(false)}>
        <T kind="title">{t('An toàn là trên hết', 'Safety first')}</T>
        <T color={c.soft}>{t('Thấy không ổn thì cứ về. Gặp chuyện khẩn cấp:', 'If something feels off, just leave. In an emergency:')}</T>
        <Btn tone="white" style={s.edge} label={t('113 Công an', '113 Police')} onPress={() => openLink('tel:113')} />
        <Btn tone="white" style={s.edge} label={t('115 Cấp cứu', '115 Ambulance')} onPress={() => openLink('tel:115')} />
        <Btn label={t('Xem bàn và gửi cho người thân', 'See the table and send it to someone')} onPress={() => (setSafe(false), setTimeout(() => router.push(`/table/${x.id}`), 400))} />
      </Sheet>
      <Confetti play={cheered || null} />
    </View>
  )
}

function Tile({ i, color, icon, label, badge, locked, onPress }: { i: number; color: string; icon: ReactNode; label: string; badge?: boolean; /** Not open yet, and from when. */ locked?: string; onPress: () => void }) {
  return (
    <Rise i={i} style={s.tileWrap}>
      <Press onPress={onPress} accessibilityRole="button" accessibilityLabel={locked ? `${label}. ${locked}` : label} depth={0.93} style={[s.tile, { backgroundColor: color }]}>
        <View style={{ alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={locked ? { opacity: 0.45 } : undefined}>{icon}</View>
          {locked && <View style={s.lock}><LockSimpleIcon size={12} color="#101A3A" weight="fill" /><T kind="bold" color="#101A3A" style={{ fontSize: 12.5, lineHeight: 17 }}>{locked}</T></View>}
        </View>
        <T kind="bold" style={[{ fontSize: 15 }, locked ? { opacity: 0.6 } : undefined]}>{label}</T>
        {badge && <View style={s.dot} />}
      </Press>
    </Rise>
  )
}

const s = sheet(() => ({
  lock: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#FFFFFFB3', borderRadius: 9, paddingHorizontal: 8, paddingVertical: 3 },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  live: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: RED, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  place: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6, alignSelf: 'flex-start', maxWidth: '100%', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 16, backgroundColor: c.white },
  hero: { borderRadius: 30, alignItems: 'center', justifyContent: 'center', paddingVertical: 22 },
  card: { backgroundColor: c.white, borderRadius: 26, padding: 18, gap: 14 },
  faces: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  face: { width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tileWrap: { width: '47%', flexGrow: 1 },
  tile: { height: 96, borderRadius: 24, padding: 16, justifyContent: 'space-between' },
  dot: { position: 'absolute', top: 14, right: 14, width: 12, height: 12, borderRadius: 6, backgroundColor: RED, borderWidth: 2, borderColor: '#FFFFFF' },
  edge: { borderWidth: 2, borderColor: c.ink },
}))

