import { useRef, useState } from 'react'
import type { ComponentRef, ReactNode } from 'react'
import { Platform, Share, View } from 'react-native'
import { INK } from './badgeArt'
import { useStore } from './store'
import { sheet } from './theme'
import { Btn, T } from './ui'

type Drawn = ComponentRef<typeof View>

/** Turn what's drawn into a picture and hand it to the phone's share menu. Says whether it worked. */
async function sharePicture(view: Drawn, title: string) {
  // Loaded only now, so nothing else waits for them.
  const { captureRef } = await import('react-native-view-shot')
  if (Platform.OS === 'web') {
    const link = document.createElement('a')
    link.href = await captureRef(view, { format: 'png', result: 'data-uri' })
    link.download = 'scooch.png'
    link.click()
    return true
  }
  const Sharing = await import('expo-sharing')
  if (!(await Sharing.isAvailableAsync())) return false
  const file = await captureRef(view, { format: 'png', quality: 1, width: 1080, result: 'tmpfile' })
  await Sharing.shareAsync(file, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: title })
  return true
}

/**
 * What's in a sheet that shares a picture: the picture itself, so you see it before it goes anywhere, and the button.
 * Draw it in the daytime colours whatever the theme, since it's going somewhere else.
 */
export function SharePicture({ title, words, link, ready = true, plain, children }: { title: string; /** Sent instead if the picture can't be made. */ words: string; /** A second button that sends the words, for when there's a link in them. */ link?: string; /** Not while a photo in it is still loading. */ ready?: boolean; /** The photo wouldn't load, so only the words can go. */ plain?: boolean; children: ReactNode }) {
  const { t } = useStore()
  const card = useRef<Drawn>(null)
  const [busy, setBusy] = useState(false)
  const say = () => void Share.share({ message: words }).catch(() => {})
  const send = async () => {
    if (!card.current || busy) return
    if (plain) return say()
    setBusy(true)
    const sent = await sharePicture(card.current, title).catch(() => false)
    setBusy(false)
    if (!sent) say()
  }
  return (
    <>
      <T kind="title" style={{ paddingRight: 52 }}>{title}</T>
      {/* Only the preview has round corners, or some apps would fill them in black. */}
      <View style={s.card}>
        <View ref={card} collapsable={false} style={{ backgroundColor: '#FFFFFF' }}>
          {children}
          <View style={s.foot}>
            <T kind="big" color={INK} maxFontSizeMultiplier={1} style={{ fontSize: 19, lineHeight: 27 }}>Scooch</T>
            <T kind="bold" color={INK} maxFontSizeMultiplier={1} style={{ fontSize: 14, lineHeight: 20 }}>{t('Ngồi ké một bàn đi!', 'Come scooch in!')}</T>
          </View>
        </View>
      </View>
      <Btn disabled={busy || !ready} label={plain ? t('Chia sẻ', 'Share') : Platform.OS === 'web' ? t('Tải ảnh về', 'Save the picture') : t('Chia sẻ ảnh', 'Share the picture')} onPress={send} />
      {link && <Btn tone="white" label={link} onPress={say} />}
    </>
  )
}

const s = sheet(() => ({
  card: { width: '100%', maxWidth: 360, alignSelf: 'center', borderRadius: 26, overflow: 'hidden' },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#FFD65C', paddingHorizontal: 18, paddingVertical: 11 },
}))
