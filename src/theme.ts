import type { Color, Dish } from '../shared/core'

export const ink = '#101A3A'
export const paper = '#EEF3FF'
export const white = '#FFFFFF'
export const soft = '#51597A'
export const line = '#CBD5F2'

/** Plastic stools, the kind outside every phở shop. */
export const stool: Record<Color, string> = { red: '#F2402F', blue: '#2F6BFF', green: '#17A86B', yellow: '#FFC21A', pink: '#FF7DB8' }

/** Each dish paints its table's whole card. Ink text passes contrast on all of them. */
export const ground: Record<Dish, string> = {
  pho: '#FF8067', comtam: '#FFC928', bundau: '#B9A5FF', lau: '#FF9A3D', nuong: '#FF9BC8', oc: '#5FD9B0', haisan: '#7FB2FF',
  banhxeo: '#FFD84D', banhmi: '#8FD4FF', xien: '#FFA58F', chay: '#8EDB6B', caphe: '#E3B58F', trasua: '#F5B3E6', che: '#9BE5E8',
}

export const display = 'DelaGothicOne_400Regular'
export const body = 'Lexend_400Regular'
export const bold = 'Lexend_600SemiBold'
