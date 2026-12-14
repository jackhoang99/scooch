import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Linking, Pressable, ScrollView, Share, StyleSheet, View, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { Person } from '../../shared/core'
import { AskSheet, buzz } from '../../src/AskSheet'
import { extra, mascotArt } from '../../src/art'
import { ArrowLeftIcon, ChatCircleDotsIcon, ClockIcon, CoinsIcon, FlagIcon, MapPinIcon, ShareNetworkIcon } from '../../src/icons'
import { PersonCard } from '../../src/PersonCard'
import { troubleWords, useData, useDo, useStore } from '../../src/store'
import { TableArt } from '../../src/TableArt'
import { ground, ink, soft, white } from '../../src/theme'
import { Btn, Chip, Chips, Field, Pic, Round, Sheet, T } from '../../src/ui'
import { clockTime, gen, money, when } from '../../src/when'
import { dietName, dishName, payName } from '../../src/words'

export default function TableScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { t, lang, me, call } = useStore()
  const { go, busy } = useDo()
  const { top, bottom } = useSafeAreaInsets()
  const { width, height } = useWindowDimensions()
  const { data: x, problem } = useData('table', { id })
  const [asking, setAsking] = useState(false)
  const [person, setPerson] = useState<Person | null>(null)
  const [reporting, setReporting] = useState(false)
  const [why, setWhy] = useState('')
  const [leaving, setLeaving] = useState(false)
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'))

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
  const closePerson = () => (setPerson(null), setReporting(false), setWhy(''))

  return (
    <View style={{ flex: 1, backgroundColor: ground[x.dish] }}>
      <ScrollView contentContainerStyle={{ paddingTop: top + 10, paddingHorizontal: 20, paddingBottom: bottom + 110, gap: 18 }}>
        <Round label={t('Quay lại', 'Back')} onPress={back}><ArrowLeftIcon size={22} color={ink} weight="bold" /></Round>
        <T kind="big" style={{ fontSize: 30, lineHeight: 43 }} accessibilityRole="header">{x.title}</T>
        <View style={{ alignItems: 'center' }}>
          <TableArt size={Math.min(width - 40, height * 0.42)} dish={x.dish} people={x.people} seats={x.seats} asking={x.mine === 'waiting' ? me : null} onEmpty={x.mine === 'none' && !started ? () => setAsking(true) : undefined} onPerson={(p) => setPerson(x.people.find((y) => y.id === p)!)} />
        </View>

        {x.asks.map((a) => (
          <View key={a.person.id} style={s.box}>
            <Pressable style={s.line} onPress={() => setPerson(a.person)} accessibilityRole="button" accessibilityLabel={t(`Xem hồ sơ ${a.person.name}`, `See ${a.person.name}’s profile`)}>
              <Pic art={mascotArt[a.person.mascot]} size={50} />
              <View style={{ flex: 1 }}>
                <T kind="bold">{`${a.person.name}, ${gen(a.person.birthYear, lang)}`}</T>
                <T>{a.answer}</T>
              </View>
            </Pressable>
            <View style={s.line}>
              <Btn tone="plain" label={t('Hẹn bàn sau', 'Next time')} disabled={busy} style={s.half} onPress={() => go(() => call('decide', { id, person: a.person.id, yes: false }))} />
              <Btn label={t('Xích vô đi', 'Scooch over')} disabled={busy || x.people.length >= x.seats} style={s.half} onPress={() => go(async () => (await call('decide', { id, person: a.person.id, yes: true }), buzz()))} />
            </View>
          </View>
        ))}

        <View style={s.box}>
          <Fact icon={<ClockIcon size={24} color={ink} weight="fill" />} head={when(x.at, lang)} text={t(...dishName[x.dish])} />
          <Fact icon={<CoinsIcon size={24} color={ink} weight="fill" />} head={x.amount ? `${x.pay === 'price' ? '' : t('Khoảng ', 'About ')}${money(x.amount)}${t('/người', ' each')}` : t('Miễn phí cho bạn', 'Free for you')} text={`${t(...payName[x.pay])}${x.pay === 'treat' ? '' : t(', trả tại quán', ', paid at the table')}`} />
          <Fact
            icon={<MapPinIcon size={24} color={ink} weight="fill" />}
            head={x.where?.place ?? x.area}
            text={x.where ? x.where.address || x.area : t('Địa chỉ hiện ra khi bạn có ghế', 'You’ll see the address once you have a seat')}
          />
          {x.where?.address && !x.over ? (
            <View style={s.line}>
              <Btn tone="white" style={[s.half, s.edge]} icon={<MapPinIcon size={19} color={ink} weight="bold" />} label={t('Chỉ đường', 'Directions')} onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place!)}`)} />
              <Btn tone="white" style={[s.half, s.edge]} icon={<ShareNetworkIcon size={19} color={ink} weight="bold" />} label={t('Báo bạn', 'Tell a friend')} onPress={tell} />
            </View>
          ) : null}
        </View>

        {(shared.length > 0 || avoid.length > 0) && (
          <View style={{ gap: 4 }}>
            {shared.length > 0 && <T kind="bold">{t(`Bạn và ${x.host.name} cùng mê ${shared.map((f) => dishName[f][0].toLowerCase()).join(', ')}`, `You and ${x.host.name} both love ${shared.map((f) => dishName[f][1].toLowerCase()).join(', ')}`)}</T>}
            {avoid.length > 0 && <T>{t('Trong bàn có người: ', 'At this table: ') + avoid.map((d) => t(...dietName[d]).toLowerCase()).join(', ')}</T>}
          </View>
        )}
        {inside && !started && <Btn tone="plain" label={x.mine === 'host' ? t('Huỷ bàn này', 'Call it off') : t('Nhường ghế lại', 'Give up my seat')} onPress={() => setLeaving(true)} />}
      </ScrollView>

      <View style={[s.bottom, { paddingBottom: bottom + 14, backgroundColor: ground[x.dish] }]}>
        {x.toThank.length > 0 ? (
          <Btn label={t('Dán sticker cho cả bàn', 'Hand out stickers')} onPress={() => router.push(`/thanks/${id}`)} />
        ) : inside ? (
          <Btn icon={<ChatCircleDotsIcon size={22} color={white} weight="fill" />} label={t('Vào nhóm chat', 'Open the chat')} onPress={() => router.push(`/chat/${id}`)} />
        ) : x.mine === 'waiting' ? (
          <Btn tone="white" label={t('Đang chờ. Rút lại?', 'Waiting. Take it back?')} disabled={busy} onPress={() => go(() => call('leave', { id }))} />
        ) : x.mine === 'declined' ? (
          <T kind="bold" style={{ textAlign: 'center' }}>{t('Bàn này chưa hợp. Còn nhiều bàn khác lắm!', 'Not this one. There are plenty of other tables!')}</T>
        ) : (
          <Btn label={x.people.length >= x.seats ? t('Kín chỗ rồi', 'No stools left') : t('Xin ngồi ké', 'Scooch in')} disabled={started || x.people.length >= x.seats} onPress={() => setAsking(true)} />
        )}
      </View>

      <AskSheet table={asking ? x : null} onClose={() => setAsking(false)} />
      <Sheet open={leaving} onClose={() => setLeaving(false)}>
        <T kind="title">{x.mine === 'host' ? t('Huỷ bàn này?', 'Call this table off?') : t('Nhường ghế cho người khác?', 'Give your seat to someone else?')}</T>
        <T>{x.mine === 'host' ? t('Bàn sẽ biến mất với tất cả mọi người.', 'The table disappears for everyone.') : t('Muốn quay lại, bạn phải xin chủ bàn lần nữa.', 'To come back, you’d have to ask the host again.')}</T>
        <Btn tone="danger" label={x.mine === 'host' ? t('Huỷ bàn', 'Call it off') : t('Nhường ghế', 'Give up my seat')} disabled={busy} onPress={async () => (await go(() => call('leave', { id }))) && (setLeaving(false), x.mine === 'host' && back())} />
        <Btn tone="white" label={t('Vẫn đi', 'Still going')} onPress={() => setLeaving(false)} />
      </Sheet>
      <Sheet open={!!person} onClose={closePerson}>
        {person && <PersonCard person={person} />}
        {person && person.id !== me?.id && !reporting && (
          <Btn tone="plain" icon={<FlagIcon size={19} color={ink} weight="bold" />} label={t('Báo cáo và chặn', 'Report and block')} onPress={() => setReporting(true)} />
        )}
        {person && reporting && (
          <>
            <T color={soft}>{t('Hai người sẽ không còn thấy nhau, và không ngồi chung bàn nào nữa.', 'You two won’t see each other again, or share any table.')}</T>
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

const Fact = ({ icon, head, text }: { icon: ReactNode; head: string; text: string }) => (
  <View style={s.line}>
    {icon}
    <View style={{ flex: 1 }}>
      <T kind="bold">{head}</T>
      <T color={soft}>{text}</T>
    </View>
  </View>
)

const s = StyleSheet.create({
  gone: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18, padding: 28 },
  box: { backgroundColor: white, borderRadius: 26, padding: 18, gap: 14 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  half: { flex: 1, paddingHorizontal: 8, minHeight: 50 },
  edge: { borderWidth: 2, borderColor: ink },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12 },
})
