import { Image } from 'expo-image'
import { useState } from 'react'
import { FlatList, Modal, Pressable, StyleSheet, View } from 'react-native'
import type { StyleProp, ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ALBUM_ADD, ALBUM_MAX, endOf } from '../shared/core'
import type { Photo, TableView } from '../shared/core'
import { mascotArt } from './art'
import { buzz } from './AskSheet'
import { ImagesIcon, TrashIcon, XIcon } from './icons'
import { Bone, Rise } from './motion'
import { pickPhotos, uploadPhoto, usePhotoUrls } from './photos'
import { useFrame } from './frame'
import { play } from './sound'
import { useDo, useStore } from './store'
import { c, sheet } from './theme'
import { Btn, Pic, Round, T } from './ui'
import { when } from './when'

/**
 * The table's own album: everyone at the table adds what they took, and it stays
 * with the table for them. Nobody else sees it, unlike a story on Explore.
 */
export function Album({ table: x, album, style }: { table: TableView; album: Photo[]; style?: StyleProp<ViewStyle> }) {
  const { t, me, call, lang, say } = useStore()
  const { go, busy } = useDo()
  const { width } = useFrame()
  const [open, setOpen] = useState<number | null>(null)
  const [adding, setAdding] = useState(0)
  const urls = usePhotoUrls(album.map((p) => p.photo))
  const mine = album.filter((p) => p.by === me?.id).length
  const left = ALBUM_MAX - mine
  const canAdd = Date.now() <= endOf(x) + ALBUM_ADD
  const gap = 6
  // The screen keeps 20 each side and the card 18 more.
  const side = Math.floor((width - 40 - 36 - gap * 2) / 3)

  const add = () =>
    go(async () => {
      const picked = await pickPhotos(left)
      if (!picked.length) return
      setAdding(picked.length)
      try {
        const paths: string[] = []
        for (const uri of picked) paths.push(await uploadPhoto(uri, me!.id))
        await call('addPhotos', { id: x.id, photos: paths })
        play('success')
        buzz('success')
      } finally {
        setAdding(0)
      }
    })

  const who = (id: string) => x.people.find((p) => p.id === id)
  const remove = (photo: string) =>
    go(async () => {
      await call('unphoto', { id: x.id, photo })
      setOpen(null)
    })

  return (
    <View style={[s.box, style]}>
      <View style={{ gap: 2 }}>
        <T kind="title" style={{ fontSize: 20, lineHeight: 30 }}>{t('Album của bàn', 'The table’s album')}</T>
        <T color={c.soft}>{t('Chỉ người trong bàn thấy. Ảnh ở lại với bàn này.', 'Only people at this table see these. They stay with the table.')}</T>
      </View>
      {(album.length > 0 || adding > 0) && (
        <View style={[s.grid, { gap }]}>
          {album.map((p, i) => (
            // Photos rise in one after another; a new one pops when it lands.
            <Rise key={p.id} i={Math.min(i, 8)}>
            <Pressable onPress={() => setOpen(i)} accessibilityRole="imagebutton" accessibilityLabel={t(`Ảnh của ${who(p.by)?.name ?? '…'}`, `Photo by ${who(p.by)?.name ?? '…'}`)} style={({ pressed }) => [{ width: side, height: side, borderRadius: 14, overflow: 'hidden', backgroundColor: c.line }, pressed && { opacity: 0.85 }]}>
              <Image source={urls[p.photo] ? { uri: urls[p.photo], cacheKey: p.photo } : undefined} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
            </Pressable>
            </Rise>
          ))}
          {Array.from({ length: adding }, (_, i) => <Bone key={`up${i}`} style={{ width: side, height: side, borderRadius: 14 }} />)}
        </View>
      )}
      {canAdd && left > 0 && (
        <Btn tone={album.length ? 'white' : 'ink'} style={album.length ? s.edge : undefined} icon={<ImagesIcon size={20} color={album.length ? c.ink : c.white} weight="fill" />} label={adding ? t(`Đang tải ${adding} ảnh…`, `Adding ${adding} photo${adding === 1 ? '' : 's'}…`) : album.length ? t('Thêm ảnh', 'Add photos') : t('Thêm ảnh đầu tiên', 'Add the first photos')} disabled={busy} onPress={() => void add().catch(() => say('offline'))} />
      )}
      {canAdd && left === 0 && <T kind="small" color={c.soft}>{t(`Bạn đã thêm đủ ${ALBUM_MAX} ảnh.`, `You’ve added all ${ALBUM_MAX} of your photos.`)}</T>}

      <Modal visible={open !== null} transparent animationType="fade" onRequestClose={() => setOpen(null)} statusBarTranslucent>
        {open !== null && <Viewer table={x} album={album} start={open} urls={urls} onClose={() => setOpen(null)} onRemove={remove} busy={busy} lang={lang} />}
      </Modal>
    </View>
  )
}

function Viewer({ table: x, album, start, urls, onClose, onRemove, busy, lang }: { table: TableView; album: Photo[]; start: number; urls: Record<string, string>; onClose: () => void; onRemove: (id: string) => void; busy: boolean; lang: 'vi' | 'en' }) {
  const { t, me } = useStore()
  const { width, height } = useFrame()
  const { top, bottom } = useSafeAreaInsets()
  const [at, setAt] = useState(start)
  const p = album[at]
  const by = p && x.people.find((y) => y.id === p.by)
  const mayRemove = !!p && (p.by === me?.id || x.mine === 'host')
  return (
    <View style={s.dark}>
      <FlatList
        data={album}
        keyExtractor={(y) => y.id}
        horizontal
        pagingEnabled
        initialScrollIndex={start}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setAt(Math.round(e.nativeEvent.contentOffset.x / width))}
        renderItem={({ item }) => (
          <View style={{ width, height, justifyContent: 'center' }}>
            <Image source={urls[item.photo] ? { uri: urls[item.photo], cacheKey: item.photo } : undefined} style={{ width, height: height * 0.72 }} contentFit="contain" transition={120} />
          </View>
        )}
      />
      <View style={[s.bar, { top: top + 8 }]}>
        {by && <View style={[s.face, { backgroundColor: c.stool[by.color] }]}><Pic art={mascotArt[by.mascot]} size={24} still /></View>}
        <View style={{ flex: 1 }}>
          <T kind="bold" color="#fff">{by?.name ?? '…'}</T>
          <T kind="small" color="#ffffffb0">{p ? `${when(p.at, lang)} · ${at + 1}/${album.length}` : ''}</T>
        </View>
        {mayRemove && <Round label={t('Xoá ảnh này', 'Remove this photo')} onPress={() => !busy && onRemove(p.id)} style={s.glass}><TrashIcon size={20} color="#fff" weight="bold" /></Round>}
        <Round label={t('Đóng', 'Close')} onPress={onClose} style={s.glass}><XIcon size={20} color="#fff" weight="bold" /></Round>
      </View>
      <View style={{ height: bottom }} />
    </View>
  )
}

const s = sheet(() => ({
  box: { backgroundColor: c.white, borderRadius: 26, padding: 18, gap: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  edge: { borderWidth: 2, borderColor: c.ink },
  dark: { flex: 1, backgroundColor: '#05070d' },
  bar: { position: 'absolute', left: 14, right: 14, flexDirection: 'row', alignItems: 'center', gap: 10 },
  face: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  glass: { backgroundColor: '#ffffff26' },
}))
