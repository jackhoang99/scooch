import type { Mascot, Sticker } from '../shared/core'

// 3D icons from Microsoft's Fluent Emoji (MIT).
export const mascotArt: Record<Mascot, number> = {
  cat: require('../assets/3d/m-cat.webp'), frog: require('../assets/3d/m-frog.webp'), fox: require('../assets/3d/m-fox.webp'),
  panda: require('../assets/3d/m-panda.webp'), bear: require('../assets/3d/m-bear.webp'), tiger: require('../assets/3d/m-tiger.webp'),
  rabbit: require('../assets/3d/m-rabbit.webp'), koala: require('../assets/3d/m-koala.webp'), chick: require('../assets/3d/m-chick.webp'),
  pig: require('../assets/3d/m-pig.webp'), monkey: require('../assets/3d/m-monkey.webp'), dog: require('../assets/3d/m-dog.webp'),
}
export const stickerArt: Record<Sticker, number> = {
  joy: require('../assets/3d/s-joy.webp'), clock: require('../assets/3d/s-clock.webp'), yum: require('../assets/3d/s-yum.webp'),
  ear: require('../assets/3d/s-ear.webp'), fire: require('../assets/3d/s-fire.webp'), heart: require('../assets/3d/s-heart.webp'),
}
export const extra = {
  dice: require('../assets/3d/dice.webp'), shield: require('../assets/3d/shield.webp'), sleep: require('../assets/3d/sleep.webp'),
  lock: require('../assets/3d/lock.webp'), bell: require('../assets/3d/bell.webp'), party: require('../assets/3d/party.webp'),
  eyes: require('../assets/3d/eyes.webp'), money: require('../assets/3d/money.webp'),
}
