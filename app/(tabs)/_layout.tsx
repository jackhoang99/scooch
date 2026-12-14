import { Tabs, router } from 'expo-router'
import type { ComponentProps } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ForkKnifeIcon, PlusIcon, TicketIcon, UserIcon } from '../../src/icons'
import { useData, useStore } from '../../src/store'
import { ink, paper, soft, white } from '../../src/theme'
import { T } from '../../src/ui'
import { YoureIn } from '../../src/YoureIn'

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: paper } }} tabBar={(p) => <Bar {...p} />}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="plans" />
      <Tabs.Screen name="you" />
    </Tabs>
  )
}

const items = { index: [ForkKnifeIcon, 'Bàn', 'Tables'], plans: [TicketIcon, 'Kèo', 'Plans'], you: [UserIcon, 'Tôi', 'You'] } as const

function Bar({ state }: Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0]) {
  const { t, me } = useStore()
  const { bottom } = useSafeAreaInsets()
  const { data } = useData('tables', { city: me?.city ?? 'Sài Gòn' })
  const todo = data?.mine.reduce((n, x) => n + x.asks.length + x.toThank.length, 0) ?? 0
  const tab = (name: keyof typeof items) => {
    const [Icon, vi, en] = items[name]
    const on = state.routes[state.index].name === name
    return (
      <Pressable key={name} onPress={() => router.navigate(name === 'index' ? '/' : `/${name}`)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={s.tab}>
        <Icon size={25} color={on ? ink : soft} weight={on ? 'fill' : 'bold'} />
        <T kind="bold" color={on ? ink : soft} style={{ fontSize: 12, lineHeight: 16 }}>{t(vi, en)}</T>
        {name === 'plans' && todo > 0 && <View style={s.badge}><T kind="bold" color={white} style={{ fontSize: 11, lineHeight: 18 }}>{todo}</T></View>}
      </Pressable>
    )
  }
  return (
    <>
    <YoureIn mine={data?.mine} />
    <View style={[s.bar, { paddingBottom: Math.max(bottom, 10) }]}>
      {tab('index')}
      {tab('plans')}
      {tab('you')}
      <Pressable onPress={() => router.push('/new')} accessibilityRole="button" style={({ pressed }) => [s.host, pressed && { opacity: 0.8 }]}>
        <PlusIcon size={19} color={white} weight="bold" />
        <T kind="bold" color={white} style={{ fontSize: 15 }}>{t('Mở bàn', 'Host')}</T>
      </Pressable>
    </View>
    </>
  )
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', backgroundColor: white, paddingTop: 8, paddingHorizontal: 12, gap: 4 },
  tab: { flex: 1, alignItems: 'center', minHeight: 50, justifyContent: 'center', gap: 2 },
  host: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: ink, height: 50, paddingHorizontal: 18, borderRadius: 17, marginLeft: 6 },
  badge: { position: 'absolute', top: 0, left: '56%', minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 5, backgroundColor: '#D42A1A', alignItems: 'center' },
})
