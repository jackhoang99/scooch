import { router } from 'expo-router'
import { ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ArrowLeftIcon } from '../src/icons'
import { troubleWords, useData, useDo, useStore } from '../src/store'
import { c, sheet } from '../src/theme'
import { Brow, Btn, Round, T } from '../src/ui'
import { when } from '../src/when'

/** For moderators: every report nobody has dealt with, oldest first. */
export default function Reports() {
  const { t, call, lang } = useStore()
  const { go, busy } = useDo()
  const { top, bottom } = useSafeAreaInsets()
  const { data, problem } = useData('reports', undefined)
  const back = () => (router.canGoBack() ? router.back() : router.replace('/you'))
  return (
    <View style={{ flex: 1 }}>
    <ScrollView contentContainerStyle={{ padding: 18, paddingTop: top + 10, paddingBottom: bottom + 24, gap: 16 }}>
      <Round label={t('Quay lại', 'Back')} onPress={back}><ArrowLeftIcon size={22} color={c.ink} weight="bold" /></Round>
      <T kind="big">{t('Báo cáo', 'Reports')}</T>
      {problem && <T color={c.soft}>{t(...troubleWords[problem])}</T>}
      {data?.length === 0 && <T color={c.soft}>{t('Không còn báo cáo nào cần xem.', 'Nothing left to review.')}</T>}
      {data?.map((r) => (
        <View key={r.id} style={s.card}>
          <T kind="bold">
            {r.about.name}
            {r.about.reports > 1 ? t(` · ${r.about.reports} báo cáo`, ` · ${r.about.reports} reports`) : ''}
            {r.about.banned ? t(' · đã khoá', ' · closed') : r.about.gone ? t(' · đã xoá tài khoản', ' · deleted their account') : ''}
          </T>
          <T>{r.why}</T>
          <T kind="small" color={c.soft}>
            {r.auto ? t('Scooch tự phát hiện', 'Flagged automatically') : `${t('Từ', 'From')} ${r.by ?? '…'}`}{r.table ? ` · ${r.table}` : ''} · {when(r.at, lang)}
          </T>
          <View style={s.row}>
            <Btn tone="white" label={t('Bỏ qua', 'Dismiss')} disabled={busy} onPress={() => go(() => call('resolve', { id: r.id, ban: false }))} style={s.btn} />
            {!r.about.banned && !r.about.gone && (
              <Btn tone="danger" label={t('Khoá tài khoản', 'Close account')} disabled={busy} onPress={() => go(() => call('resolve', { id: r.id, ban: true }))} style={s.btn} />
            )}
          </View>
        </View>
      ))}
    </ScrollView>
    <Brow />
    </View>
  )
}

const s = sheet(() => ({
  card: { backgroundColor: c.white, borderRadius: 20, borderWidth: 2, borderColor: c.line, padding: 16, gap: 8 },
  row: { flexDirection: 'row', gap: 10, marginTop: 4 },
  btn: { flex: 1, minHeight: 48, borderWidth: 2, borderColor: c.line },
}))
