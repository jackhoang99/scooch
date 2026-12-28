import { StyleSheet } from 'react-native'
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native'
import type { Color, Dish } from '../shared/core'

export type Scheme = 'light' | 'dark'

/**
 * What signs, tags and buttons are painted with. The same day and night, like the real things:
 * `go` is the one main button on a screen, `paper` everything else you can press, `picked` whatever you've chosen,
 * and `ink` outlines them all.
 */
export const paint = { ink: '#1B2142', soft: '#5A6284', paper: '#FFFFFF', picked: '#FFD65C', go: '#0E8A57', stop: '#C42A1C', rim: '#F2402F' } as const

/** Plastic stools, the kind outside every phở shop. Bright in both modes: they're the mascots' seats. */
const stools: Record<Color, string> = { red: '#F2402F', blue: '#2F6BFF', green: '#17A86B', yellow: '#FFC21A', pink: '#FF7DB8' }

const light = {
  /** Text, and the solid fill of the main buttons. */
  ink: '#101A3A',
  /** The page behind everything. */
  paper: '#EEF3FF',
  /** Cards and sheets that sit on the page. Also text on an ink fill. */
  white: '#FFFFFF',
  /** Quieter text. */
  soft: '#51597A',
  /** Borders and empty tracks. */
  line: '#CBD5F2',
  /** A soft fill for icon wells, segmented controls and quiet chips. */
  well: '#EEF3FF',
  /** Frosted chips that sit on a coloured card. */
  frost: '#FFFFFFB3',
  /** A red that reads as "careful", and the pale fill behind it. */
  danger: '#C01F12',
  dangerFill: '#FFE1DD',
  /** A green that reads as "good", and the pale fill behind it. */
  /** @mentions and links in text. */
  link: '#2459E0',
  good: '#0E8A57',
  goodFill: '#E3F7EE',
  /** The dim layer behind a sheet. */
  scrim: '#101A3A99',
  /** Placeholder blocks while something loads. */
  bone: '#DCE4F7',
  /** The backdrop either side of the app in a wide browser. */
  backdrop: '#DDE5F8',
  /** Frosted panels (the tab bar, the buttons under the cards) and their bright edge. */
  glass: '#FFFFFFF0',
  glassWeb: '#FFFFFFB8',
  glassEdge: '#FFFFFFE6',
  /** What shadows are made of. Add an alpha: `${c.shade}24`. */
  shade: '#101A3A',
  stool: stools,
  /** Each dish paints its table's whole card. Ink text passes contrast on all of them. */
  ground: {
    pho: '#FF8067', comtam: '#FFC928', bundau: '#B9A5FF', lau: '#FF9A3D', nuong: '#FF9BC8', oc: '#5FD9B0', haisan: '#7FB2FF',
    banhxeo: '#FFD84D', banhmi: '#8FD4FF', xien: '#FFA58F', chay: '#8EDB6B', caphe: '#E3B58F', trasua: '#F5B3E6', matcha: '#BFE3A1', che: '#9BE5E8',
  } as Record<Dish, string>,
}

/**
 * Night: a deep navy page, raised navy cards, and each dish's colour turned
 * into a deep tint of itself, so light text reads on every card.
 */
const dark: typeof light = {
  ink: '#EEF2FF',
  paper: '#0B1020',
  white: '#182039',
  soft: '#A3ACCB',
  line: '#2E3859',
  well: '#232C4A',
  frost: '#FFFFFF1F',
  danger: '#FF8A7E',
  dangerFill: '#3A1E24',
  link: '#8FB0FF',
  good: '#5FD9A0',
  goodFill: '#16332A',
  scrim: '#000000AA',
  bone: '#1E2643',
  backdrop: '#05070F',
  glass: '#182039F2',
  glassWeb: '#182039E0',
  glassEdge: '#FFFFFF14',
  shade: '#000000',
  stool: stools,
  ground: {
    pho: '#5A2A24', comtam: '#4E4119', bundau: '#3A3166', lau: '#55331A', nuong: '#552C40', oc: '#1C4A3E', haisan: '#22385E',
    banhxeo: '#4D441A', banhmi: '#1D4357', xien: '#55302A', chay: '#2C4A22', caphe: '#4A3828', trasua: '#4D2C47', matcha: '#33472A', che: '#1D4A4C',
  },
}

/**
 * The colours in use right now. Read them while rendering (`c.ink`), never copy
 * them into a constant, so a switch between light and dark reaches every screen.
 */
export const c = { ...light }
/** The dishes' daytime colours, for pictures that stay bright in dark mode. */
export const dayGround = light.ground
export let scheme: Scheme = 'light'

export function applyScheme(next: Scheme) {
  scheme = next
  Object.assign(c, next === 'dark' ? dark : light)
}

/**
 * StyleSheet.create, but built for the colours in use: each mode's styles are
 * made the first time they're needed and kept.
 */
type Named<T> = { [P in keyof T]: ViewStyle | TextStyle | ImageStyle }
export function sheet<T extends Named<T> | Named<any>>(make: () => T & Named<any>): T {
  const made: Partial<Record<Scheme, T>> = {}
  return new Proxy({} as T, {
    get: (_, key) => ((made[scheme] ??= StyleSheet.create(make())) as Record<string | symbol, unknown>)[key],
    has: (_, key) => key in (made[scheme] ??= StyleSheet.create(make())),
    ownKeys: () => Reflect.ownKeys((made[scheme] ??= StyleSheet.create(make()))),
    getOwnPropertyDescriptor: (_, key) => ({ ...Reflect.getOwnPropertyDescriptor((made[scheme] ??= StyleSheet.create(make())), key), configurable: true }),
  })
}

export const display = 'DelaGothicOne_400Regular'
export const body = 'Lexend_400Regular'
export const bold = 'Lexend_600SemiBold'
