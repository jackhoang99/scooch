import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import type { ComponentProps } from 'react'
import { View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { STORY_MAX, endOf } from '../shared/core'
import type { Person, StoryView, TableView } from '../shared/core'
import { Album } from './Album'
import { EndMeal } from './EndMeal'
import { PersonSheet } from './PersonSheet'
import { mascotArt } from './art'
import { INK } from './badgeArt'
import { Head, useScrolled } from './Head'
import { LiveIcon } from './liveArt'
import { SignButton } from './SignButton'
import { StreetHero } from './StreetTable'
import { pavement } from './wardScene'
import { buzz } from './AskSheet'
import { LockSimpleIcon, MapPinIcon } from './icons'
import { leaveLive } from './liveMode'
import { Confetti, Float, Press, Pulse, Rise } from './motion'
import { openLink } from './open'
import { usePhotoUrls } from './photos'
import { StoryRow, StoryViewer, groupStories, onlyPosts, onlyStories, useSeen } from './Stories'
import { useData, useDo, useStore } from './store'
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
  const { width, height } = useFrame()
  const { y, onScroll } = useScrolled()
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
  const groups = groupStories(onlyStories(stories), seen)
  const [watching, setWatching] = useState<number | null>(null)
  const [who, setWho] = useState<Person | null>(null)
  const [frozen, setFrozen] = useState(groups)
  const mine = (y: StoryView) => y.author.id === me?.id && y.table.id === x.id
  const eating = started && now < endOf(x)
  const posted = onlyPosts(stories).some(mine)
  const canPost = eating && !posted
  const canTell = eating && onlyStories(stories).filter(mine).length < STORY_MAX
  const [locked, setLocked] = useState(false)
  const addPhoto = () => (canPost ? router.push(`/post/${x.id}`) : started ? router.navigate('/explore') : setLocked(true))
  const addStory = () => (canTell ? router.push(`/post/${x.id}?as=story`) : setLocked(true))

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
    <View style={{ flex: 1, backgroundColor: pavement(x.area) }}>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={{ paddingBottom: bottom + 110 }} showsVerticalScrollIndicator={false}>
        {/* The table itself, on its street: who's here has a tick, who's on the way has a clock. */}
        <StreetHero
          table={x}
          width={width}
          room={Math.min(270, height * 0.29)}
          top={top}
          head={34}
          over={status}
          status={
            <View style={s.now}>
              <View style={s.live} accessibilityLabel={t('Đang diễn ra', 'Happening now')}>
                <Pulse color="#FFFFFF" size={7} />
                <T kind="bold" color="#FFFFFF" style={{ fontSize: 12, lineHeight: 17, letterSpacing: 1 }}>{started ? t('ĐANG ĂN', 'LIVE') : t('SẮP ĂN', 'SOON')}</T>
              </View>
              <View style={[s.live, { backgroundColor: '#17A86B' }]}><T kind="bold" color="#FFFFFF" style={{ fontSize: 12.5, lineHeight: 17 }}>{t(`${arrived.length}/${x.people.length} đã tới`, `${arrived.length} of ${x.people.length} here`)}</T></View>
            </View>
          }
          place={x.where?.place || x.area}
          onPlace={x.where ? directions : undefined}
          end={<Press onPress={() => router.push(`/table/${x.id}`)} hitSlop={10} accessibilityRole="button"><T kind="bold" style={{ fontSize: 15, lineHeight: 21 }}>{t('Xem bàn →', 'See table →')}</T></Press>}
          here={arrived}
          onPerson={(id) => setWho(x.people.find((p) => p.id === id) ?? null)}
        />
        <View style={s.page}>

        {/* Checking in: the one thing to do when you sit down. Once you have, the ticks above say it all. */}
        {!iArrived && (
          <Rise i={3} style={s.card}>
            <View style={s.headRow}>
              <Float seed={2} size={52}><Pic art={mascotArt[me!.mascot]} size={52} /></Float>
              <View style={{ flex: 1 }}>
                <T kind="title" style={{ fontSize: 20, lineHeight: 28 }}>{t('Tới quán rồi?', 'Made it?')}</T>
                <T color={c.soft}>{t('Điểm danh để cả bàn biết.', 'Check in so the table knows.')}</T>
              </View>
            </View>
            <SignButton label={t('Tôi tới rồi', 'I’m here')} size={54} wide="100%" paint="#17A86B" rim="#FFFFFF" disabled={busy} onPress={() => void checkIn()}>
              <MapPinIcon size={19} color="#FFFFFF" weight="fill" /><T kind="bold" color="#FFFFFF">{t('Tôi tới rồi', 'I’m here')}</T>
            </SignButton>
          </Rise>
        )}

        {/* The things people do at the table, each one tap. */}
        <View style={s.grid}>
          <Tile i={4} paint="#FFD65C" icon="chat" label={t('Trò chuyện', 'Chat')} badge={newChat} onPress={() => router.push(`/chat/${x.id}`)} />
          <Tile i={5} paint="#A9DEFF" icon="play" label={t('Phá băng', 'Icebreakers')} onPress={() => router.push(`/play/${x.id}`)} />
          <Tile i={6} paint="#FFBFD8" icon="post" label={posted ? t('Đã đăng', 'Posted') : t('Đăng bài', 'Post')} locked={started ? undefined : t(`Từ ${clockTime(x.at)}`, `From ${clockTime(x.at)}`)} onPress={addPhoto} />
          <Tile i={7} paint="#BDEFCB" icon="safe" label={t('An toàn', 'Safety')} onPress={() => setSafe(true)} />
        </View>

        {started && x.album && <Rise i={8}><Album table={x} album={x.album} style={s.card} /></Rise>}

        {/* The rest of the city, still one tap away. */}
        <Rise i={9}>
          <View style={[s.card, { gap: 10 }]}>
            <View style={s.headRow}>
              <T kind="title" style={{ flex: 1, fontSize: 20, lineHeight: 28 }}>{t('Mọi người đang ăn gì', 'What others are eating')}</T>
              <Press onPress={() => router.navigate('/explore')} accessibilityRole="link"><T kind="bold" color={c.soft}>{t('Khám phá', 'Explore')}</T></Press>
            </View>
            {(groups.length > 0 || canTell || !started) && (
              <StoryRow groups={groups} seen={seen} canAdd={canTell} opens={started ? undefined : t(`Từ ${clockTime(x.at)}`, `From ${clockTime(x.at)}`)} onAdd={canTell || !started ? addStory : undefined} onOpen={(i) => (setFrozen(groups), setWatching(i))} />
            )}
            {!groups.length && <T color={c.soft}>{t('Hôm nay chưa ai đăng tin. Bạn đăng đầu tiên nhé!', 'No stories today yet. Be the first!')}</T>}
          </View>
        </Rise>

        <PostLocked open={locked} table={x} onClose={() => setLocked(false)} />
        <EndMeal x={x} />
        <Btn tone="plain" label={t('Xem cả Scooch', 'See all of Scooch')} onPress={() => leaveLive(x.id)} />
        </View>
      </Animated.ScrollView>

      {/* Keeps the sign from sliding under the clock and the notch. */}
      <Head y={y} title={x.title} color={c.ground[x.dish]} from={70} />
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

function Tile({ i, paint, icon, label, badge, locked, onPress }: { i: number; paint: string; icon: ComponentProps<typeof LiveIcon>['of']; label: string; badge?: boolean; /** Not open yet, and from when. */ locked?: string; onPress: () => void }) {
  return (
    <Rise i={i} style={s.tileWrap}>
      <SignButton label={locked ? `${label}. ${locked}` : label} size={74} wide="100%" paint={paint} rim="#FFFFFF" onPress={onPress}>
        <View style={locked ? { opacity: 0.45 } : undefined}><LiveIcon of={icon} /></View>
        <View style={{ flexShrink: 1 }}>
          <T kind="bold" color={INK} numberOfLines={1} style={{ fontSize: 15, lineHeight: 21 }}>{label}</T>
          {locked && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}><LockSimpleIcon size={12} color={INK} weight="fill" /><T kind="small" color={INK} style={{ fontSize: 12.5, lineHeight: 17 }}>{locked}</T></View>}
        </View>
      </SignButton>
      {badge && <View pointerEvents="none" style={s.dot} />}
    </Rise>
  )
}

const s = sheet(() => ({
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  now: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  live: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: RED, borderWidth: 1.8, borderColor: INK, borderRadius: 8, paddingHorizontal: 9, paddingVertical: 2 },
  page: { paddingHorizontal: 16, paddingTop: 20, gap: 18 },
  card: { backgroundColor: c.white, borderRadius: 16, borderWidth: 2.4, borderColor: INK, padding: 16, gap: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tileWrap: { width: '47%', flexGrow: 1 },
  dot: { position: 'absolute', top: -6, right: -5, width: 20, height: 20, borderRadius: 10, backgroundColor: RED, borderWidth: 2.4, borderColor: INK },
  edge: { borderWidth: 2, borderColor: c.ink },
}))

