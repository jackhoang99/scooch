import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import type { ScrollView } from 'react-native'
import type { ComponentRef } from 'react'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { banks } from '../../shared/core'
import { mascotArt } from '../../src/art'
import { CircleHalfIcon, SpeakerHighIcon, EyeIcon, FlagIcon, GlobeIcon, HeartIcon, ProhibitIcon, QrCodeIcon, ShieldCheckIcon, SignOutIcon, TrashIcon, TrophyIcon, BellRingingIcon, EnvelopeSimpleIcon } from '../../src/icons'
import { Passport } from '../../src/Passport'
import { PersonCard, showUp } from '../../src/PersonCard'
import { usePushSetting } from '../../src/push'
import { useSounds } from '../../src/sound'
import { useScheme } from '../../src/scheme'
import type { Look } from '../../src/scheme'
import { Strength } from '../../src/Strength'
import { isDemo, useDo, useStore } from '../../src/store'
import { Head, useScrolled } from '../../src/Head'
import { useTop } from '../../src/top'
import { useCount } from '../../src/motion'
import { c, sheet } from '../../src/theme'
import { Btn, Group, Label, Pic, Row, Sheet, T } from '../../src/ui'
import { day, gen } from '../../src/when'
import { milestone, noteName, plural, softNotes } from '../../src/words'

export default function You() {
  const { me, call, t, lang, setLang, signOut } = useStore()
  const { go, busy } = useDo()
  const { top } = useSafeAreaInsets()
  const { y, onScroll } = useScrolled()
  const list = useTop<ComponentRef<typeof ScrollView>>('you')
  const [sure, setSure] = useState(false)
  const [preview, setPreview] = useState(false)
  const { look, setLook } = useScheme()
  const sounds = useSounds()
  const push = usePushSetting()
  if (!me) return null
  const rate = showUp(me)
  const title = milestone(me.meals)
  const small = (label: string, onPress: () => void) => (
    <Pressable onPress={onPress} disabled={busy} accessibilityRole="button" style={({ pressed }) => [s.small, pressed && { opacity: 0.7 }]}>
      <T kind="bold" style={{ fontSize: 14 }}>{label}</T>
    </Pressable>
  )
  const face = (p: { mascot: keyof typeof mascotArt; color: keyof typeof c.stool }) => (
    <View style={[s.mini, { backgroundColor: c.stool[p.color] }]}><Pic art={mascotArt[p.mascot]} size={30} /></View>
  )
  return (
    <View style={{ flex: 1 }}>
    <Animated.ScrollView ref={list} onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={{ padding: 16, paddingTop: top + 16, paddingBottom: 32, gap: 22 }}>
      {me.standing !== 'ok' && (
        <View style={s.warn}>
          <T kind="bold">{me.standing === 'paused' ? t(`Tạm nghỉ tới ${day(me.pausedUntil!, lang)}`, `On a break until ${day(me.pausedUntil!, lang)}`) : t('Đã có bàn báo bạn không tới', 'A table said you didn’t show up')}</T>
          {me.pauseWhy === 'late' ? (
            <T>{t('Bạn vừa huỷ sát giờ (dưới 4 tiếng trước bữa ăn), nên tạm chưa xin ghế hay mở bàn được. Huỷ sát giờ lần thứ 3 trong tháng sẽ tạm nghỉ 7 ngày.', 'You quit a table less than 4 hours before it started, so joining and hosting are paused for now. A third late cancel in a month means a week off.')}</T>
          ) : (
            <T>{t('Không đi được thì bấm "Không đi được" trước giờ ăn. Bùng kèo nhiều lần sẽ bị tạm nghỉ, rồi khoá tài khoản.', 'If you can’t go, tap “Can’t make it” before the meal. Missing meals again leads to a break, then a closed account.')}</T>
          )}
        </View>
      )}

      {/* Who you are at a glance, the numbers hosts check, and the two things you'd do with it. */}
      <View style={[s.head, { backgroundColor: `${c.stool[me.color]}33` }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={[s.face, { backgroundColor: c.stool[me.color] }]}><Pic art={mascotArt[me.mascot]} size={64} /></View>
          <View style={{ flex: 1 }}>
            <T kind="big" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 30, lineHeight: 42 }} accessibilityRole="header">{me.name}</T>
            {me.username ? <T kind="bold" numberOfLines={1}>@{me.username}</T> : null}
            <T kind="bold" color={c.soft} numberOfLines={1}>{[title ? t(...title) : t('Mới tới', 'New here'), lang === 'vi' ? gen(me.birthYear, lang) : `’${String(me.birthYear).slice(2)}`, me.work].filter(Boolean).join(' · ')}</T>
          </View>
        </View>
        <View style={s.stats}>
          <Stat n={me.meals} small={t('bữa đã ăn', me.meals === 1 ? 'meal' : 'meals')} />
          <Stat n={rate} unit="%" small={t('có mặt', 'showed up')} />
          <Stat n={me.friends.length} small={t('bạn ăn', me.friends.length === 1 ? 'food friend' : 'food friends')} />
          <Stat n={me.followers} small={t('theo dõi', me.followers === 1 ? 'follower' : 'followers')} />
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Btn label={t('Sửa hồ sơ', 'Edit profile')} onPress={() => router.push('/edit')} style={{ flex: 1, minHeight: 50 }} />
          <Btn tone="white" icon={<EyeIcon size={19} color={c.ink} weight="bold" />} label={t('Xem thử', 'Preview')} onPress={() => setPreview(true)} style={{ flex: 1, minHeight: 50 }} />
        </View>
      </View>

      <View style={s.card}><Strength person={me} /></View>

      {me.feedback && (Object.keys(me.feedback.notes).length > 0 || me.feedback.lines.length > 0) && (
        <View style={{ gap: 8 }}>
          <Label>{t('Mọi người nói gì về bạn', 'What people said')}</Label>
          <View style={[s.card, { gap: 10 }]}>
            <T kind="small" color={c.soft}>{t('Chỉ bạn thấy, không ai biết ai viết.', 'Only you see this, and never who said it.')}</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {Object.entries(me.feedback.notes).sort((a, b) => Number(softNotes.has(a[0])) - Number(softNotes.has(b[0])) || b[1] - a[1]).map(([n, k]) => (
                <View key={n} style={[s.note, softNotes.has(n) && s.noteSoft]}>
                  <T kind="bold" style={{ fontSize: 13.5, lineHeight: 18 }}>{t(...noteName[n as keyof typeof noteName])} · {k}</T>
                </View>
              ))}
            </View>
            {me.feedback.lines.map((l, i) => <T key={i} style={{ fontStyle: 'italic' }}>“{l}”</T>)}
          </View>
        </View>
      )}

      {!me.email && (
        <Pressable onPress={() => router.push('/email')} accessibilityRole="button" style={({ pressed }) => [s.card, { flexDirection: 'row', alignItems: 'center', gap: 12 }, pressed && { opacity: 0.85 }]}>
          <EnvelopeSimpleIcon size={28} color={c.ink} weight="fill" />
          <View style={{ flex: 1 }}>
            <T kind="bold">{t('Xác nhận email của bạn', 'Confirm your email')}</T>
            <T kind="small" color={c.soft}>{t('Để lấy lại tài khoản nếu đổi số điện thoại. Mất 30 giây.', 'So you can get your account back if your number changes. Takes 30 seconds.')}</T>
          </View>
          <T kind="bold">→</T>
        </Pressable>
      )}
      <Pressable onPress={() => router.push('/journey')} accessibilityRole="button" style={({ pressed }) => [s.journey, pressed && { opacity: 0.85 }]}>
        {/* Bright yellow in both modes, so its words stay dark. */}
        <TrophyIcon size={30} color={ON_YELLOW} weight="fill" />
        <View style={{ flex: 1 }}>
          <T kind="bold" color={ON_YELLOW}>{t('Hành trình và huy hiệu', 'Your journey and badges')}</T>
          <T kind="small" color="#3D4466">{t(`${me.passport.history.length} bữa · ${me.passport.areas.length} khu · chuỗi tuần, bản đồ và huy hiệu`, `${plural(me.passport.history.length, 'meal')} · ${plural(me.passport.areas.length, 'district')} · streak, map and badges`)}</T>
        </View>
        <T kind="bold" color={ON_YELLOW}>→</T>
      </Pressable>
      <Passport passport={me.passport} />

      <View style={{ gap: 8 }}>
        <Group title={t('Bạn ăn', 'Food friends')}>
          {me.friends.map((f) => <Row key={f.id} icon={face(f)} tint={c.stool[f.color]} label={f.name} value={plural(f.meals, t('bữa', 'meal'), t('bữa', 'meals'))} />)}
        </Group>
        {!me.friends.length && (
          <Hint title={t('Bạn ăn', 'Food friends')} icon={<HeartIcon size={20} color={c.ink} weight="bold" />}>
            {t('Sau mỗi bữa, chọn "Muốn ăn cùng lần nữa". Hai người cùng chọn nhau sẽ thành bạn ăn và rủ nhau đi chung được.', 'After a meal, pick “I’d eat with them again”. When two people pick each other they become food friends and can bring each other along.')}
          </Hint>
        )}
      </View>
      <View style={{ gap: 8 }}>
        <Group title={t('Đang theo dõi', 'Following')}>
          {me.following.map((f) => (
            <Row key={f.id} icon={face(f)} tint={c.stool[f.color]} label={f.name} right={small(t('Bỏ theo dõi', 'Unfollow'), () => void go(() => call('follow', { person: f.id, yes: false })))} />
          ))}
        </Group>
        {!me.following.length && (
          <Hint title={t('Đang theo dõi', 'Following')} icon={<BellRingingIcon size={20} color={c.ink} weight="bold" />}>
            {t('Bấm "Theo dõi" ở chủ bàn bạn thích để được báo khi họ mở bàn mới.', 'Tap “Follow” on a host you like to hear when they open a new table.')}
          </Hint>
        )}
      </View>

      <Group title={t('Cài đặt', 'Settings')}>
        <Row icon={<EnvelopeSimpleIcon size={20} color={c.ink} weight="bold" />} label="Email" value={me.email ?? t('Chưa xác nhận', 'Not confirmed')} onPress={() => router.push('/email')} />
        <Row icon={<QrCodeIcon size={20} color={c.ink} weight="bold" />} label={t('Nhận tiền qua VietQR', 'Get paid back by VietQR')} value={me.bank ? banks[me.bank.bank][0] : t('Chưa thêm', 'Not set')} onPress={() => router.push('/bank')} />
        <Row
          icon={<GlobeIcon size={20} color={c.ink} weight="bold" />}
          label={t('Ngôn ngữ', 'Language')}
          right={
            <View style={s.langs} accessibilityRole="radiogroup">
              {(['vi', 'en'] as const).map((l) => (
                <Pressable key={l} onPress={() => setLang(l)} accessibilityRole="radio" accessibilityState={{ checked: lang === l }} accessibilityLabel={l === 'vi' ? 'Tiếng Việt' : 'English'} style={[s.lang, lang === l && { backgroundColor: c.ink }]}>
                  <T kind="bold" color={lang === l ? c.white : c.ink} style={{ fontSize: 14 }}>{l === 'vi' ? 'VI' : 'EN'}</T>
                </Pressable>
              ))}
            </View>
          }
        />
        <Row
          icon={<CircleHalfIcon size={20} color={c.ink} weight="bold" />}
          label={t('Giao diện', 'Appearance')}
          right={
            <View style={s.langs} accessibilityRole="radiogroup">
              {([['system', 'Tự động', 'Auto'], ['light', 'Sáng', 'Light'], ['dark', 'Tối', 'Dark']] as [Look, string, string][]).map(([l, vi, en]) => (
                <Pressable key={l} onPress={() => setLook(l)} accessibilityRole="radio" accessibilityState={{ checked: look === l }} accessibilityLabel={l === 'system' ? t('Tự động, theo điện thoại', 'Auto, same as your phone') : t(vi, en)} style={[s.lang, look === l && { backgroundColor: c.ink }]}>
                  <T kind="bold" color={look === l ? c.white : c.ink} style={{ fontSize: 13 }}>{t(vi, en)}</T>
                </Pressable>
              ))}
            </View>
          }
        />
        <Row
          icon={<SpeakerHighIcon size={20} color={c.ink} weight="bold" />}
          label={t('Âm thanh', 'Sounds')}
          right={
            <View style={s.langs} accessibilityRole="radiogroup">
              {([[true, 'Bật', 'On'], [false, 'Tắt', 'Off']] as [boolean, string, string][]).map(([v, vi, en]) => (
                <Pressable key={en} onPress={() => sounds.setSounds(v)} accessibilityRole="radio" accessibilityState={{ checked: sounds.on === v }} accessibilityLabel={t(`Âm thanh ${vi.toLowerCase()}`, `Sounds ${en.toLowerCase()}`)} style={[s.lang, sounds.on === v && { backgroundColor: c.ink }]}>
                  <T kind="bold" color={sounds.on === v ? c.white : c.ink} style={{ fontSize: 13 }}>{t(vi, en)}</T>
                </Pressable>
              ))}
            </View>
          }
        />
        {push.on !== null && <Row icon={<BellRingingIcon size={20} color={c.ink} weight="bold" />} label={t('Thông báo', 'Notifications')} value={push.on ? t('Bật', 'On') : t('Tắt', 'Off')} onPress={push.change} />}
        <Row icon={<ShieldCheckIcon size={20} color={c.ink} weight="bold" />} label={t('Quy tắc, riêng tư và trợ giúp', 'Rules, privacy and help')} onPress={() => router.push('/terms')} />
        {me.admin && <Row icon={<FlagIcon size={20} color={c.ink} weight="bold" />} label={t('Báo cáo cần xem', 'Reports to review')} onPress={() => router.push('/reports')} />}
      </Group>

      <Group title={t('Đã chặn', 'Blocked')}>
        {me.blockedPeople.map((b) => (
          <Row key={b.id} icon={<ProhibitIcon size={20} color={c.ink} weight="bold" />} label={b.name} right={small(t('Bỏ chặn', 'Unblock'), () => void go(() => call('unblock', { person: b.id })))} />
        ))}
      </Group>

      <Group title={t('Tài khoản', 'Account')}>
        {!isDemo && <Row icon={<SignOutIcon size={20} color={c.ink} weight="bold" />} label={t('Đăng xuất', 'Sign out')} onPress={() => void go(signOut)} />}
        <Row danger icon={<TrashIcon size={20} color={c.danger} weight="bold" />} label={t('Xoá tài khoản', 'Delete account')} onPress={() => setSure(true)} />
      </Group>
      {isDemo && <T kind="small" color={c.soft} style={{ textAlign: 'center', paddingHorizontal: 12 }}>{t('Đây là bản dùng thử. Người, quán và câu trả lời đều là ví dụ, mọi thứ chỉ lưu trên máy này.', 'This is the demo. The people, places and replies are made up, and everything stays on this device.')}</T>}

      <Sheet open={preview} onClose={() => setPreview(false)}>
        <T kind="small" color={c.soft} style={{ textAlign: 'center' }}>{t('Chủ bàn thấy hồ sơ của bạn như thế này', 'This is how hosts see you')}</T>
        <PersonCard person={me} />
      </Sheet>
      <Sheet open={sure} onClose={() => setSure(false)}>
        <T kind="title">{t('Xoá hết thật không?', 'Really delete everything?')}</T>
        <T>{t('Hồ sơ, tin nhắn và các bàn bạn mở sẽ biến mất. Không lấy lại được.', 'Your profile, messages and any tables you host will be gone. This can’t be undone.')}</T>
        <Btn tone="danger" label={t('Xoá tài khoản', 'Delete account')} disabled={busy} onPress={() => go(async () => (await call('forget'), await signOut()))} />
        <Btn tone="white" label={t('Giữ lại', 'Keep it')} onPress={() => setSure(false)} />
      </Sheet>
    </Animated.ScrollView>
    <Head y={y} title={me.name} from={110} />
    </View>
  )
}

const ON_YELLOW = '#101A3A'

function Stat({ n, unit = '', small }: { n: number | null; unit?: string; small: string }) {
  const shown = useCount(n ?? 0)
  return (
    <View style={s.stat} accessible accessibilityLabel={`${n === null ? '–' : `${n}${unit}`} ${small}`}>
      <T kind="title" style={{ fontSize: 21, lineHeight: 29, fontVariant: ['tabular-nums'] }}>{n === null ? '–' : `${shown}${unit}`}</T>
      <T kind="small" color={c.soft} numberOfLines={1} style={{ fontSize: 12.5, lineHeight: 16 }}>{small}</T>
    </View>
  )
}

/** What a group would hold, and how to fill it, while it's still empty. */
const Hint = ({ title, icon, children }: { title: string; icon: React.ReactNode; children: string }) => (
  <View style={{ gap: 8 }}>
    <Label>{title}</Label>
    <View style={[s.card, { flexDirection: 'row', gap: 12, alignItems: 'center' }]}>
      <View style={s.hintIcon}>{icon}</View>
      <T kind="small" color={c.soft} style={{ flex: 1 }}>{children}</T>
    </View>
  </View>
)

const s = sheet(() => ({
  head: { borderRadius: 30, padding: 18, gap: 16 },
  face: { width: 84, height: 84, borderRadius: 28, alignItems: 'center', justifyContent: 'center', boxShadow: `0 6px 0 ${c.shade}26` },
  stats: { flexDirection: 'row', backgroundColor: c.white, borderRadius: 20, paddingVertical: 10 },
  stat: { flex: 1, alignItems: 'center', paddingHorizontal: 2 },
  card: { backgroundColor: c.white, borderRadius: 24, padding: 16 },
  journey: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: c.stool.yellow, borderRadius: 24, padding: 18 },
  warn: { backgroundColor: c.dangerFill, borderRadius: 20, padding: 16, gap: 6 },
  note: { backgroundColor: '#E3F4EA', borderRadius: 11, paddingHorizontal: 10, paddingVertical: 4 },
  noteSoft: { backgroundColor: c.well },
  mini: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  small: { borderRadius: 12, borderWidth: 2, borderColor: c.ink, paddingHorizontal: 12, minHeight: 38, justifyContent: 'center' },
  langs: { flexDirection: 'row', backgroundColor: c.well, borderRadius: 12, padding: 3, gap: 2 },
  lang: { borderRadius: 10, paddingHorizontal: 10, minHeight: 34, justifyContent: 'center' },
  hintIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: c.well, alignItems: 'center', justifyContent: 'center' },
}))
