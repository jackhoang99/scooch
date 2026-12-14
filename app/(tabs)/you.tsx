import { router } from 'expo-router'
import { useState } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { PersonCard } from '../../src/PersonCard'
import { isDemo, useDo, useStore } from '../../src/store'
import { line, soft } from '../../src/theme'
import { Btn, Chip, Chips, Sheet, T } from '../../src/ui'

export default function You() {
  const { me, call, t, lang, setLang } = useStore()
  const { go, busy } = useDo()
  const { top } = useSafeAreaInsets()
  const [sure, setSure] = useState(false)
  if (!me) return null
  return (
    <ScrollView contentContainerStyle={{ padding: 18, paddingTop: top + 20, gap: 22 }}>
      <PersonCard person={me} />
      <Btn tone="white" label={t('Sửa hồ sơ', 'Edit profile')} onPress={() => router.push('/edit')} />
      <View style={s.part}>
        <T kind="bold">{t('Ngôn ngữ', 'Language')}</T>
        <Chips>
          <Chip label="Tiếng Việt" on={lang === 'vi'} onPress={() => setLang('vi')} />
          <Chip label="English" on={lang === 'en'} onPress={() => setLang('en')} />
        </Chips>
      </View>
      {me.blockedPeople.length > 0 && (
        <View style={s.part}>
          <T kind="bold">{t('Đã chặn', 'Blocked')}</T>
          {me.blockedPeople.map((b) => (
            <View key={b.id} style={s.blocked}>
              <T style={{ flex: 1 }}>{b.name}</T>
              <Btn tone="white" label={t('Bỏ chặn', 'Unblock')} disabled={busy} onPress={() => go(() => call('unblock', { person: b.id }))} style={{ minHeight: 44 }} />
            </View>
          ))}
        </View>
      )}
      <View style={s.part}>
        {isDemo && <T kind="small" color={soft}>{t('Đây là bản dùng thử. Người, quán và câu trả lời đều là ví dụ, mọi thứ chỉ lưu trên máy này.', 'This is the demo. The people, places and replies are made up, and everything stays on this device.')}</T>}
        <Btn tone="danger" label={t('Xoá tài khoản', 'Delete account')} onPress={() => setSure(true)} />
      </View>
      <Sheet open={sure} onClose={() => setSure(false)}>
        <T kind="title">{t('Xoá hết thật không?', 'Really delete everything?')}</T>
        <T>{t('Hồ sơ, tin nhắn và các bàn bạn mở sẽ biến mất. Không lấy lại được.', 'Your profile, messages and any tables you host will be gone. This can’t be undone.')}</T>
        <Btn tone="danger" label={t('Xoá tài khoản', 'Delete account')} disabled={busy} onPress={() => go(() => call('forget'))} />
        <Btn tone="white" label={t('Giữ lại', 'Keep it')} onPress={() => setSure(false)} />
      </Sheet>
    </ScrollView>
  )
}

const s = StyleSheet.create({
  part: { gap: 10, borderTopWidth: 2, borderColor: line, paddingTop: 18 },
  blocked: { flexDirection: 'row', alignItems: 'center', gap: 12 },
})
