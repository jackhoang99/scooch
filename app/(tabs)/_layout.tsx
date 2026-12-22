import * as Haptics from 'expo-haptics'
import { Tabs, router, usePathname } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import type { ComponentProps } from 'react'
import { Animated, AppState, Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ForkKnifeIcon, ImagesIcon, PlusIcon, TicketIcon, UserIcon } from '../../src/icons'
import { Appear, Pop, Press, Pulse } from '../../src/motion'
import { backToLive, useLive } from '../../src/liveMode'
import { useData, useStore } from '../../src/store'
import { c, sheet } from '../../src/theme'
import { Glass, T } from '../../src/ui'
import { useSharing } from '../../src/here'
import { Awake } from '../../src/awake'
import { Stage } from '../../src/stage'
import { useReadMarks } from '../../src/unread'
import { toTop } from '../../src/top'
import { Wrap } from '../../src/Wrap'

export default function TabsLayout() {
  // Keeps sending where you are to tables you share it with, whichever screen is open.
  useSharing()
  return (
    // The bar and location sharing keep up even while another page covers the tabs.
    <Awake.Provider value>
      <Tabs screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.paper } }} screenLayout={({ children, route }) => <Stage name={route.name}>{children}</Stage>} tabBar={(p) => <Bar {...p} />}>
        <Tabs.Screen name="index" />
        <Tabs.Screen name="explore" />
        <Tabs.Screen name="plans" />
        <Tabs.Screen name="you" />
      </Tabs>
      <Wrap />
    </Awake.Provider>
  )
}

const order = ['index', 'explore', 'plans', 'you'] as const
const items = { index: [ForkKnifeIcon, 'Bàn', 'Tables'], explore: [ImagesIcon, 'Khám phá', 'Explore'], plans: [TicketIcon, 'Kèo', 'Plans'], you: [UserIcon, 'Tôi', 'You'] } as const

function Bar({ state }: Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0]) {
  const { t, me, lang } = useStore()
  const { bottom } = useSafeAreaInsets()
  const { data } = useData('tables', { city: me?.city ?? 'Sài Gòn' })
  const { unread, unreadFriend } = useReadMarks()
  const { data: chats } = useData('friendChats', undefined)
  const fromFriends = (chats?.filter(unreadFriend).length ?? 0) + (me?.friendAsks?.length ?? 0)
  // People asking for your stools, stickers to hand out, and chats with something new.
  const todo = data?.mine.reduce((n, x) => n + x.asks.length + (x.toThank.length ? 1 : 0) + (!x.over && unread(x, me?.id) ? 1 : 0), 0) ?? 0
  // At a meal, the app is about the meal: just the table and Explore.
  const { table: live, focused } = useLive()
  const shown: readonly (typeof order)[number][] = focused ? ['index', 'explore'] : order
  const current = shown.indexOf(state.routes[state.index].name as (typeof order)[number])
  // Opening the app during a meal, or a meal starting, brings you to the table.
  // Not when you're already somewhere in that meal, like its chat, or coming back from the map.
  const liveId = live?.id
  const path = usePathname()
  const where = useRef(path)
  where.current = path
  useEffect(() => {
    if (!liveId) return
    const home = () => {
      backToLive()
      if (!where.current.includes(liveId)) router.navigate('/')
    }
    home()
    const sub = AppState.addEventListener('change', (a) => a === 'active' && home())
    return () => sub.remove()
  }, [liveId])
  // A soft pill slides under whichever tab is open.
  const [tabW, setTabW] = useState(0)
  const slide = useRef(new Animated.Value(current)).current
  useEffect(() => {
    Animated.spring(slide, { toValue: current, friction: 8, tension: 90, useNativeDriver: true }).start()
  }, [current, slide])
  const tab = (name: keyof typeof items) => {
    const [Icon, vi0, en0] = items[name]
    const now = focused && name === 'index'
    const [vi, en] = now ? ['Bàn của bạn', 'Your table'] : [vi0, en0]
    const on = state.routes[state.index].name === name
    const go = () => {
      // Tapping the open tab again goes back to the top of it.
      if (on) return toTop(name)
      void Haptics.selectionAsync().catch(() => {})
      router.navigate(name === 'index' ? '/' : `/${name}`)
    }
    return (
      <Pressable key={name} onPress={go} onLayout={name === 'index' ? (e) => e.nativeEvent.layout.width > 0 && setTabW(e.nativeEvent.layout.width) : undefined} accessibilityRole="tab" accessibilityState={{ selected: on }} style={s.tab}>
        <Pop when={on} big={1.2}><Icon size={25} color={on ? c.ink : c.soft} weight={on ? 'fill' : 'bold'} /></Pop>
        {now && <View style={s.liveDot}><Pulse color="#E8412F" size={8} /></View>}
        <T kind="bold" color={on ? c.ink : c.soft} maxFontSizeMultiplier={1.05} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ fontSize: lang === 'vi' ? 11 : 12, lineHeight: 16, letterSpacing: lang === 'vi' ? -0.2 : 0 }}>{t(vi, en)}</T>
        {name === 'you' && fromFriends > 0 && <Pop when={fromFriends} big={1.5} style={s.badge}><T kind="bold" color="#FFFFFF" style={{ fontSize: 11, lineHeight: 18 }}>{fromFriends}</T></Pop>}
        {name === 'plans' && todo > 0 && <Pop when={todo} big={1.5} style={s.badge}><T kind="bold" color="#FFFFFF" style={{ fontSize: 11, lineHeight: 18 }}>{todo}</T></Pop>}
      </Pressable>
    )
  }
  return (
    <View style={[s.dock, { paddingBottom: Math.max(bottom - 6, 10) }]}>
      {/* Looking around while a meal is on: one tap back to it, like the bar during a phone call. */}
      {live && !focused && (
        <Appear rise={20}>
          <Press onPress={() => (void Haptics.selectionAsync().catch(() => {}), backToLive(), router.navigate('/'))} accessibilityRole="button" accessibilityLabel={t(`${live.title}. Đang diễn ra. Quay lại bàn`, `${live.title}. Happening now. Back to your table`)} depth={0.97} style={s.back}>
            <Pulse color="#FFFFFF" size={7} />
            <T kind="bold" color={c.white} numberOfLines={1} style={{ flex: 1, fontSize: 14 }}>{live.title}</T>
            <T kind="bold" color={c.white} style={{ fontSize: 14 }}>{Date.now() >= live.at ? t('Đang diễn ra · Quay lại', 'Live · Back to table') : t('Sắp bắt đầu · Quay lại', 'Soon · Back to table')}</T>
          </Press>
        </Appear>
      )}
      <Glass style={s.bar}>
        <View style={s.tabs}>
          {tabW > 0 && current >= 0 && (
            <Animated.View pointerEvents="none" style={[s.pill, { width: tabW, transform: [{ translateX: Animated.multiply(slide, tabW) }] }]} />
          )}
          {shown.map(tab)}
        </View>
        {!focused && (
          <Press onPress={() => (void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}), router.push('/new'))} accessibilityRole="button" depth={0.9} style={s.host}>
            <PlusIcon size={19} color={c.white} weight="bold" />
            <T kind="bold" color={c.white} maxFontSizeMultiplier={1.05} style={{ fontSize: 15 }}>{t('Mở bàn', 'Host')}</T>
          </Press>
        )}
      </Glass>
    </View>
  )
}

const s = sheet(() => ({
  dock: { backgroundColor: c.paper, paddingHorizontal: 12, paddingTop: 4 },
  bar: { flexDirection: 'row', alignItems: 'center', padding: 6, borderRadius: 30 },
  tabs: { flex: 1, flexDirection: 'row' },
  tab: { flex: 1, alignItems: 'center', minHeight: 54, justifyContent: 'center', gap: 2 },
  pill: { position: 'absolute', top: 0, bottom: 0, left: 0, borderRadius: 24, backgroundColor: `${c.ink}14` },
  host: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: c.ink, height: 54, paddingHorizontal: 18, borderRadius: 24, marginLeft: 4 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#E8412F', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10, marginBottom: 8 },
  liveDot: { position: 'absolute', top: 6, left: '60%' },
  badge: { position: 'absolute', top: 0, left: '56%', minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 5, backgroundColor: '#D42A1A', alignItems: 'center' },
}))
