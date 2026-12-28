/**
 * What every chat shares, the way Messenger and Instagram do it: swipe a
 * message right to answer it, double-tap for a heart, hold it for reactions
 * and the rest; quotes above replies, reactions under bubbles, pinned
 * messages along the top and "Seen" under your last message.
 */
import type { ReactNode } from 'react'
import { Modal, Pressable, ScrollView, View } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, { FadeIn, FadeInDown, ZoomIn, interpolate, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { reactions } from '../shared/core'
import type { Person, Quote, Reaction } from '../shared/core'
import { mascotArt } from './art'
import { Face } from './Face'
import { buzz } from './AskSheet'
import { ArrowBendUpLeftIcon, PushPinIcon, XIcon } from './icons'
import { StickerPic, isSticker } from './Stickers'
import { useStore } from './store'
import { c, sheet } from './theme'
import { Pic, T } from './ui'
import { reactionEmoji, reactionName } from './words'

/** How far a message slides before letting go answers it. */
const PULL = 56

/**
 * One message's gestures: slide it right to reply, double-tap for a heart,
 * hold it for the menu. Buttons inside it keep working as before.
 */
export function Gestures({ onReply, onHold, onLove, children }: { onReply?: () => void; onHold: () => void; onLove?: () => void; children: ReactNode }) {
  const x = useSharedValue(0)
  const past = useSharedValue(false)
  const replied = () => {
    buzz()
    onReply?.()
  }
  const held = () => {
    buzz()
    onHold()
  }
  const tick = () => buzz()
  const pan = Gesture.Pan()
    .enabled(!!onReply)
    .activeOffsetX(14)
    .failOffsetX(-10)
    .failOffsetY([-12, 12])
    .onUpdate((g) => {
      // Harder to pull the further it goes, like a rubber band.
      x.value = Math.max(0, Math.min(90, g.translationX * 0.55))
      const over = x.value >= PULL
      if (over !== past.value) {
        past.value = over
        if (over) scheduleOnRN(tick)
      }
    })
    .onEnd(() => {
      if (x.value >= PULL) scheduleOnRN(replied)
      x.value = withSpring(0, { damping: 18, stiffness: 220 })
      past.value = false
    })
  const hold = Gesture.LongPress()
    .minDuration(320)
    .onStart(() => scheduleOnRN(held))
  const love = Gesture.Tap()
    .enabled(!!onLove)
    .numberOfTaps(2)
    .maxDelay(260)
    .onEnd((_e, ok) => {
      if (ok && onLove) scheduleOnRN(onLove)
    })
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }))
  const arrow = useAnimatedStyle(() => ({
    opacity: interpolate(x.value, [10, PULL], [0, 1], 'clamp'),
    transform: [{ scale: interpolate(x.value, [10, PULL, 90], [0.5, 1, 1.1], 'clamp') }],
  }))
  return (
    <GestureDetector gesture={Gesture.Race(pan, Gesture.Exclusive(hold, love))}>
      <View>
        <Animated.View pointerEvents="none" style={[s.arrow, arrow]}>
          <ArrowBendUpLeftIcon size={18} color={c.ink} weight="bold" />
        </Animated.View>
        <Animated.View style={slide}>{children}</Animated.View>
      </View>
    </GestureDetector>
  )
}

/** What a quoted message says, in a line: words, or what kind of thing it was. */
export function quoteWords(q: Quote, t: (vi: string, en: string) => string) {
  if (q.kind === 'sticker') return 'Sticker'
  if (q.kind === 'spot') return t('Vị trí', 'Location')
  return q.text
}

/** The message a reply answers, above it. Tap it to go there. */
export function QuoteBox({ quote, name, mine, onPress }: { quote: Quote | null; name: string; mine: boolean; onPress?: () => void }) {
  const { t } = useStore()
  return (
    <Pressable onPress={quote ? onPress : undefined} accessibilityRole={quote && onPress ? 'button' : undefined} accessibilityLabel={quote ? t(`Trả lời ${name}: ${quoteWords(quote, t)}`, `Replying to ${name}: ${quoteWords(quote, t)}`) : undefined} style={[s.quote, mine ? s.quoteMine : s.quoteTheirs]}>
      {/* Not flex: 1, which counts as no width at all on a phone: a short reply would squeeze the quote into a thin column. */}
      <View style={{ flexGrow: 1, flexShrink: 1, minWidth: 0 }}>
        <T kind="bold" color={mine ? c.white : c.ink} style={{ fontSize: 12.5, lineHeight: 17 }} numberOfLines={1}>{name}</T>
        <T color={mine ? `${c.white}CC` : c.soft} style={{ fontSize: 13.5, lineHeight: 19 }} numberOfLines={2}>{quote ? quoteWords(quote, t) : t('Tin nhắn không còn nữa', 'Message no longer available')}</T>
      </View>
      {quote?.kind === 'sticker' && isSticker(quote.text) && <StickerPic k={quote.text} size={34} still />}
    </Pressable>
  )
}

/** Who reacted how, as a small pill on the bubble's edge. */
export function ReactionPill({ reactions: all, mine, onPress }: { reactions: Record<string, Reaction>; mine: boolean; onPress: () => void }) {
  const { t } = useStore()
  const list = Object.values(all)
  if (!list.length) return null
  const kinds = reactions.filter((r) => list.includes(r)).sort((a, b) => list.filter((x) => x === b).length - list.filter((x) => x === a).length)
  return (
    <Animated.View entering={ZoomIn.springify().damping(14)} style={[s.pillRow, { alignSelf: mine ? 'flex-end' : 'flex-start' }]}>
      <Pressable onPress={onPress} hitSlop={6} accessibilityRole="button" accessibilityLabel={t(`${list.length} cảm xúc. Xem ai đã bày tỏ`, `${list.length} ${list.length === 1 ? 'reaction' : 'reactions'}. See who reacted`)} style={s.pill}>
        <T style={{ fontSize: 13, lineHeight: 18 }}>{kinds.slice(0, 3).map((r) => reactionEmoji[r]).join('')}</T>
        {list.length > 1 && <T kind="bold" style={{ fontSize: 12, lineHeight: 17 }}>{list.length}</T>}
      </Pressable>
    </Animated.View>
  )
}

export type MenuItem = { label: string; icon: ReactNode; onPress: () => void; danger?: boolean }

/**
 * Holding a message: it lifts out of the chat with the reactions above it and
 * what you can do with it below, the way Instagram and Messenger do it.
 */
export function MessageMenu({ open, mine, reacted, onReact, items, preview, onClose }: { open: boolean; mine: boolean; reacted: Reaction | null; onReact: (r: Reaction | null) => void; items: MenuItem[]; preview: ReactNode; onClose: () => void }) {
  const { t } = useStore()
  const side = { alignSelf: mine ? ('flex-end' as const) : ('flex-start' as const) }
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable accessible={false} onPress={onClose} style={s.dim}>
        {open && (
          <View style={s.menuCol} onAccessibilityEscape={onClose}>
            <Animated.View entering={ZoomIn.duration(180)} style={[s.bar, side]}>
              {reactions.map((r, i) => (
                <Animated.View key={r} entering={FadeInDown.delay(30 + i * 25).springify().damping(13)}>
                  <Pressable onPress={() => (buzz(), onReact(reacted === r ? null : r))} accessibilityRole="button" accessibilityState={{ selected: reacted === r }} accessibilityLabel={t(...reactionName[r])} style={({ pressed }) => [s.react, reacted === r && s.reactOn, pressed && { transform: [{ scale: 1.3 }] }]}>
                    <T style={{ fontSize: 27, lineHeight: 34 }}>{reactionEmoji[r]}</T>
                  </Pressable>
                </Animated.View>
              ))}
            </Animated.View>
            <Animated.View entering={FadeIn.duration(140)} style={[side, { maxWidth: '86%' }]} pointerEvents="none">
              {preview}
            </Animated.View>
            <Animated.View entering={FadeInDown.duration(200)} style={[s.items, side]}>
              {items.map((it, i) => (
                <Pressable key={it.label} onPress={() => (onClose(), it.onPress())} accessibilityRole="button" style={({ pressed }) => [s.item, i > 0 && s.itemLine, pressed && { backgroundColor: c.paper }]}>
                  <T kind="bold" color={it.danger ? c.danger : c.ink} style={{ flex: 1 }}>{it.label}</T>
                  {it.icon}
                </Pressable>
              ))}
            </Animated.View>
          </View>
        )}
      </Pressable>
    </Modal>
  )
}

/** Above the box you type in: what you're answering, with a way out. */
export function ReplyBar({ name, quote, onCancel }: { name: string; quote: Quote; onCancel: () => void }) {
  const { t } = useStore()
  return (
    <Animated.View entering={FadeInDown.duration(160)} style={s.replyBar}>
      <ArrowBendUpLeftIcon size={18} color={c.soft} weight="bold" />
      <View style={{ flex: 1, minWidth: 0 }}>
        <T kind="bold" style={{ fontSize: 13, lineHeight: 18 }} numberOfLines={1}>{t(`Đang trả lời ${name}`, `Replying to ${name}`)}</T>
        <T color={c.soft} style={{ fontSize: 13.5, lineHeight: 19 }} numberOfLines={1}>{quoteWords(quote, t)}</T>
      </View>
      <Pressable onPress={onCancel} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('Huỷ trả lời', 'Cancel reply')} style={s.replyX}>
        <XIcon size={16} color={c.ink} weight="bold" />
      </Pressable>
    </Animated.View>
  )
}

/** Pinned messages along the top. Each tap goes to one and moves on to the next. */
export function PinnedBar({ pins, at, onPress }: { pins: { id: string; text: string; name: string }[]; at: number; onPress: () => void }) {
  const { t } = useStore()
  if (!pins.length) return null
  const p = pins[at % pins.length]
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={t(`Tin đã ghim: ${p.text}`, `Pinned message: ${p.text}`)} style={({ pressed }) => [s.pinned, pressed && { opacity: 0.85 }]}>
      <PushPinIcon size={18} color={c.ink} weight="fill" />
      <View style={{ flex: 1, minWidth: 0 }}>
        <T kind="bold" style={{ fontSize: 12.5, lineHeight: 17 }}>{pins.length > 1 ? t(`Tin đã ghim ${(at % pins.length) + 1}/${pins.length}`, `Pinned ${(at % pins.length) + 1} of ${pins.length}`) : t('Tin đã ghim', 'Pinned message')}</T>
        <T numberOfLines={1} style={{ fontSize: 14, lineHeight: 20 }}>{p.name ? `${p.name}: ` : ''}{p.text}</T>
      </View>
    </Pressable>
  )
}

/** Under your newest message: who has read it. */
export function SeenBy({ people, at, one }: { people: Person[]; at?: number; one?: boolean }) {
  const { t } = useStore()
  if (!people.length) return null
  const names = people.map((p) => p.name)
  const label = one ? t('Đã xem', 'Seen') : people.length > 3 ? t(`${names.slice(0, 2).join(', ')} và ${people.length - 2} người đã xem`, `Seen by ${names.slice(0, 2).join(', ')} and ${people.length - 2} more`) : t(`${names.join(', ')} đã xem`, `Seen by ${names.join(', ')}`)
  return (
    <Animated.View entering={FadeIn.duration(220)} style={s.seen} accessibilityLabel={label}>
      {!one && (
        <View style={{ flexDirection: 'row' }}>
          {people.slice(0, 5).map((p, i) => (
            <View key={p.id} style={[s.seenFace, { backgroundColor: c.stool[p.color], marginLeft: i ? -5 : 0, zIndex: 9 - i }]}><Pic art={mascotArt[p.mascot]} size={13} still /></View>
          ))}
        </View>
      )}
      <T kind="small" color={c.soft} style={{ fontSize: 11.5, lineHeight: 15 }}>{label}{one && at ? ` · ${new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}</T>
    </Animated.View>
  )
}

/** Who reacted how: a list in a sheet, with your own one tap from gone. */
export function ReactionList({ reactions: all, people, me, onRemove }: { reactions: Record<string, Reaction>; people: (id: string) => Person | undefined; me?: string; onRemove: () => void }) {
  const { t } = useStore()
  const rows = Object.entries(all).sort(([a], [b]) => (a === me ? -1 : b === me ? 1 : 0))
  return (
    <ScrollView style={{ maxHeight: 360 }} contentContainerStyle={{ gap: 4 }}>
      {rows.map(([id, r]) => {
        const p = people(id)
        const mine = id === me
        return (
          <Pressable key={id} disabled={!mine} onPress={onRemove} accessibilityRole={mine ? 'button' : undefined} style={({ pressed }) => [s.who, pressed && { opacity: 0.7 }]}>
            {p ? <Face person={p} size={40} still /> : <View style={[s.whoFace, { backgroundColor: c.line }]} />}
            <View style={{ flex: 1 }}>
              <T kind="bold">{mine ? t('Bạn', 'You') : (p?.name ?? '…')}</T>
              {mine && <T kind="small" color={c.soft}>{t('Chạm để gỡ', 'Tap to remove')}</T>}
            </View>
            <T style={{ fontSize: 24, lineHeight: 30 }}>{reactionEmoji[r]}</T>
          </Pressable>
        )
      })}
    </ScrollView>
  )
}

const s = sheet(() => ({
  arrow: { position: 'absolute', left: 4, top: 0, bottom: 0, justifyContent: 'center' },
  quote: { flexDirection: 'row', alignItems: 'center', gap: 8, borderLeftWidth: 3, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 5, marginBottom: 6 },
  quoteMine: { backgroundColor: '#FFFFFF1F', borderLeftColor: '#FFFFFF99' },
  quoteTheirs: { backgroundColor: c.paper, borderLeftColor: c.line },
  pillRow: { marginTop: -8, marginHorizontal: 12, zIndex: 2 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: c.white, borderRadius: 14, paddingHorizontal: 7, paddingVertical: 2, borderWidth: 2, borderColor: c.paper },
  dim: { flex: 1, backgroundColor: '#0B1022B3', justifyContent: 'center', paddingHorizontal: 16 },
  menuCol: { gap: 10, width: '100%', maxWidth: 460, alignSelf: 'center' },
  bar: { flexDirection: 'row', gap: 2, backgroundColor: c.white, borderRadius: 30, paddingHorizontal: 8, paddingVertical: 6, boxShadow: '0 8px 24px #0004' },
  react: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  reactOn: { backgroundColor: c.well },
  items: { width: 230, backgroundColor: c.white, borderRadius: 18, overflow: 'hidden', boxShadow: '0 8px 24px #0004' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, minHeight: 48 },
  itemLine: { borderTopWidth: 1, borderColor: c.line },
  replyBar: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.white, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 2, borderTopWidth: 2, borderColor: c.line },
  replyX: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: c.paper },
  pinned: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.white, paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: 2, borderColor: c.line },
  seen: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 6, marginTop: 4 },
  seenFace: { width: 18, height: 18, borderRadius: 6, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: c.paper },
  who: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  whoFace: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
}))
