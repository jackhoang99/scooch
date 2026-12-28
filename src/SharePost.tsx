import { Image } from 'expo-image'
import { useState } from 'react'
import { View } from 'react-native'
import type { Dish, StoryView } from '../shared/core'
import { dishArt } from './art'
import { INK } from './badgeArt'
import { Face } from './Face'
import { usePhotoUrls } from './photos'
import { SharePicture } from './SharePicture'
import { useStore } from './store'
import { DishSign } from './StreetTable'
import { dayGround } from './theme'
import { Pic, T } from './ui'

/** Your own post as a picture: the photo with the dish's sign on it, who took it and what you wrote. Goes inside a sheet. */
export function SharePost({ story: x, words }: { story: StoryView; words: string }) {
  const { t } = useStore()
  const dish = x.photo.startsWith('dish:') ? (x.photo.slice(5) as Dish) : null
  const url = usePhotoUrls([x.photo])[x.photo]
  const [state, setState] = useState<'loading' | 'loaded' | 'broken'>(dish ? 'loaded' : 'loading')
  return (
    <SharePicture title={x.kind === 'story' ? t('Chia sẻ tin của bạn', 'Share your story') : t('Chia sẻ bài của bạn', 'Share your post')} words={words} ready={state !== 'loading'} plain={state === 'broken'}>
      <View style={{ aspectRatio: 1, backgroundColor: dayGround[x.table.dish], alignItems: 'center', justifyContent: 'center' }}>
        {dish ? <Pic still art={dishArt[dish]} size={210} /> : <Image source={url ? { uri: url, cacheKey: x.photo } : undefined} style={{ width: '100%', height: '100%' }} contentFit="cover" onLoad={() => setState('loaded')} onError={() => setState('broken')} />}
        <View style={{ position: 'absolute', left: 14, right: 14, bottom: 14, alignItems: 'flex-start' }}><DishSign dish={x.table.dish} size={18} /></View>
      </View>
      <View style={{ flexDirection: 'row', gap: 14, padding: 16 }}>
        <Face person={x.author} size={52} still />
        <View style={{ flex: 1, justifyContent: 'center', gap: 2 }}>
          <T kind="bold" color={INK} numberOfLines={1} maxFontSizeMultiplier={1}>{x.author.username ? `@${x.author.username}` : x.author.name}</T>
          <T color={INK} numberOfLines={5} maxFontSizeMultiplier={1}>{x.caption || x.table.title}</T>
        </View>
      </View>
    </SharePicture>
  )
}
