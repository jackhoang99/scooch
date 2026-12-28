import { router } from 'expo-router'
import { ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { SUPPORT_EMAIL } from '../src/contact'
import { XIcon } from '../src/icons'
import { openLink } from '../src/open'
import { useStore } from '../src/store'
import { c } from '../src/theme'
import { Btn, Round, T } from '../src/ui'
import type { Two } from '../src/words'

/** The short version of the rules, in both languages. The full text lives in web/. */
const rules: [Two, Two][] = [
  [['Đủ 18 tuổi', '18 and over'], ['Scooch chỉ dành cho người lớn. Tài khoản của người dưới 18 tuổi sẽ bị xoá.', 'Scooch is for adults only. Accounts of anyone under 18 are removed.']],
  [['Gặp ở nơi công cộng', 'Meet in public'], ['Bàn phải ở quán ăn, quán cà phê hoặc nơi công cộng. Không mở bàn ở nhà riêng.', 'Tables must be at a restaurant, café or other public place, never a private home.']],
  [['Không hẹn hò, không bán hàng', 'No dating, no selling'], ['Scooch để ăn chung và làm quen bạn mới. Không chào hàng, đa cấp, xin tiền hay gạ gẫm.', 'Scooch is for sharing a meal and making friends. No sales pitches, pyramid schemes, asking for money or come-ons.']],
  [['Đã hẹn thì đến', 'Show up'], ['Không đi được thì nhường ghế sớm. Đã có khách thì chủ bàn không huỷ bàn được trong 1 tiếng cuối, nhưng nhờ người khác làm chủ bàn thì được. Cả bàn báo bạn không tới thì sẽ bị nhắc, rồi tạm nghỉ 2 tuần, rồi khoá tài khoản.', 'Can’t make it? Give up your stool early. Once guests have joined, a host can’t cancel in the last hour, but can ask someone else to host. If your table says you didn’t come, you get a warning, then two weeks off, then the account closes.']],
  [['Tôn trọng nhau', 'Be kind'], ['Quấy rối, xúc phạm, phân biệt đối xử hay chia sẻ ảnh người khác khi chưa hỏi đều bị khoá tài khoản.', 'Harassment, insults, discrimination or sharing photos of people without asking gets your account closed.']],
  [['Chủ bàn mời khách rời bàn', 'When a host removes a guest'], ['Chủ bàn có thể mời khách rời bàn trước giờ ăn và phải cho đội Scooch biết lý do. Làm vậy thường xuyên, hoặc bị nhiều chủ bàn mời rời vì cư xử không tốt, thì đội Scooch sẽ xem lại tài khoản.', 'A host can remove a guest before the meal, and has to tell the Scooch team why. We review accounts that do it often, and guests several hosts removed for how they behaved.']],
  [['Không có nội dung xâm hại trẻ em', 'Zero tolerance for child abuse'], ['Mọi nội dung xâm hại hoặc bóc lột trẻ em bị xoá ngay, khoá vĩnh viễn và báo cho cơ quan chức năng.', 'Any content that sexualises or exploits children is removed at once, the account is closed for good, and it is reported to the authorities.']],
]
const privacy: [Two, Two][] = [
  [['Bọn mình lưu gì', 'What we keep'], ['Số điện thoại để đăng nhập, hồ sơ bạn tự điền, các bàn, tin nhắn, sticker, ảnh bữa ăn và báo cáo.', 'Your phone number to sign in, the profile you fill in, your tables, messages, stickers, meal photos and reports.']],
  [['Thông tin nhạy cảm', 'Sensitive details'], ['Giới tính chỉ dùng cho bàn dành cho nữ và không ai thấy. Chế độ ăn chỉ hiện cho người cùng bàn để chọn món.', 'Gender is only used for women-only tables and nobody sees it. Diets only show to your table so they can order.']],
  [['Ai thấy gì', 'Who sees what'], ['Địa chỉ quán và nhóm chat chỉ dành cho người có ghế. Vị trí trực tiếp chỉ người trong bàn thấy, và chỉ khi bạn bật chia sẻ. Vị trí gửi cho bạn ăn chỉ người đó thấy. Số điện thoại không ai thấy.', 'The address and chat are only for people with a stool. Only your table sees your live location, and only while you share it. A location you send a food friend is only seen by them. Nobody sees your phone number.']],
  [['Xoá khi nào', 'When it goes'], ['Tin nhắn, địa chỉ và yêu cầu xin ghế bị xoá một tuần sau bữa ăn. Tin nhắn riêng giữa bạn ăn bị xoá sau 30 ngày. Lý do chủ bàn mời khách rời bàn được giữ 90 ngày, trong báo cáo thì lâu hơn. Bài đăng ở lại tới khi bạn xoá, tin thì 24 giờ. Xoá tài khoản là xoá hồ sơ, tin nhắn và ảnh của bạn ngay.', 'Messages, addresses and seat requests are deleted a week after the meal. Private messages between food friends are deleted after 30 days. Why a host removed a guest is kept for 90 days, or longer in a report. Posts stay until you delete them, and stories last 24 hours. Deleting your account removes your profile, messages and photos at once.']],
  [['Lưu ở đâu', 'Where it’s stored'], ['Dữ liệu lưu trên máy chủ Supabase tại Singapore.', 'Data is stored on Supabase servers in Singapore.']],
]

export default function Terms() {
  const { t } = useStore()
  const { top, bottom } = useSafeAreaInsets()
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'))
  const block = (head: string, list: [Two, Two][]) => (
    <View style={{ gap: 14 }}>
      <T kind="title">{head}</T>
      {list.map(([h, b]) => (
        <View key={h[1]} style={{ gap: 2 }}>
          <T kind="bold">{t(...h)}</T>
          <T color={c.soft}>{t(...b)}</T>
        </View>
      ))}
    </View>
  )
  return (
    <ScrollView contentContainerStyle={{ padding: 22, paddingTop: top + 12, paddingBottom: bottom + 24, gap: 26 }}>
      <Round label={t('Đóng', 'Close')} onPress={close}><XIcon size={21} color={c.ink} weight="bold" /></Round>
      {block(t('Quy tắc của Scooch', 'Scooch’s rules'), rules)}
      {block(t('Chính sách riêng tư', 'Privacy'), privacy)}
      <View style={{ gap: 10 }}>
        <T kind="title">{t('Cần giúp?', 'Need help?')}</T>
        <T color={c.soft}>{t('Báo cáo trong app được xem trong vòng 24 giờ. Việc khác, hoặc muốn xoá tài khoản mà không vào được app, cứ email:', 'Reports in the app are reviewed within 24 hours. For anything else, or to delete an account you can’t open, email:')}</T>
        <Btn tone="white" label={SUPPORT_EMAIL} onPress={() => openLink(`mailto:${SUPPORT_EMAIL}`)} />
      </View>
    </ScrollView>
  )
}
