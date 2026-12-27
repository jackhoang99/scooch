import { Circle, Ellipse, G, Path } from 'react-native-svg'
import { BLUE, CREAM, GREEN, HEART, INK, Lines, PINK, RED, WHITE, YELLOW, at, box, oval, sticks } from './badgeArt'
import type { Sticker } from './badgeArt'

const glass = 'M-15 -20H15L11.5 21Q11 24 8 24H-8Q-11 24 -11.5 21Z'
const bowl = 'M-24 0H24C24 15 14 22 8 23V28H-8V23C-14 22 -24 15 -24 0Z'
const tea = 'M-13 -8H13L10.5 19Q10 21.5 8 21.5H-8Q-10 21.5 -10.5 19Z'

/** One for each level of a friendship: what's on the table between you. */
export const bondStickers: Sticker[] = [
  // Two iced teas, the first thing on any table.
  {
    cut: [[box(-2, -46, 5, 36, 2), RED, at(-14, 4, -8)], [box(-2, -46, 5, 36, 2), GREEN, at(24, 8, 12)], [glass, '#EAF6FF', at(-20, 4, -7)], [glass, '#EAF6FF', at(20, 10, 7)]],
    on: <G>{([[-20, 4, -7], [20, 10, 7]] as const).map(([x, y, r]) => <G key={x} transform={at(x, y, r)}><Path d={tea} fill="#F0A63C" /><Path d={box(-8, -4, 8, 8, 2)} fill="#FFE2AE" /><Path d={box(1, 2, 8, 8, 2)} fill="#FFE2AE" /><Lines d="M-10 -14V-10" color={WHITE} w={3} /></G>)}</G>,
  },
  // A bowl each.
  {
    cut: [...sticks(-20, -4, -14, '#C98A4E'), ...sticks(24, 10, 16, '#C98A4E'), [oval(-19, -4, 24, 8), '#FFE2AE'], [bowl, RED, at(-19, -4)], [oval(20, 14, 24, 8), '#FFE2AE'], [bowl, BLUE, at(20, 14)]],
    on: <G><Lines d="M-34 -5Q-28 -9 -22 -5T-10 -5M5 13Q11 9 17 13T29 13" color="#E89A2C" w={3} /><Path d={HEART} fill={WHITE} transform={at(-19, 7, 0, 0.62)} /><Path d={HEART} fill={WHITE} transform={at(20, 25, 0, 0.62)} /></G>,
  },
  // One pot between you.
  {
    cut: [...sticks(-16, -6, -20, '#C98A4E'), ...sticks(18, -6, 20, '#C98A4E'), [oval(-41, 8, 9, 7), '#AEBBD6'], [oval(41, 8, 9, 7), '#AEBBD6'], ['M-38 -8H38V14Q38 34 18 34H-18Q-38 34 -38 14Z', RED], [oval(0, -8, 38, 13), '#FFB04A'], [box(-22, 34, 44, 8, 3), '#39415C']],
    on: <G><Circle cx={-16} cy={-9} r={5} fill={GREEN} stroke={INK} strokeWidth={2} /><Circle cx={2} cy={-12} r={5} fill={CREAM} stroke={INK} strokeWidth={2} /><Ellipse cx={18} cy={-7} rx={7} ry={4} fill={PINK} stroke={INK} strokeWidth={2} /><Path d={HEART} fill={YELLOW} stroke={INK} strokeWidth={1.8} transform={at(0, 19, 0, 1.05)} /><Lines d="M-30 6V16Q-29 23 -24 26" color="#FF9A8C" w={3.4} /></G>,
  },
  // The tray a family eats from, rice in the middle.
  {
    cut: [[oval(0, 6, 48, 38), YELLOW], [oval(-22, -8, 15, 12), WHITE], [oval(22, -8, 15, 12), WHITE], [oval(-20, 21, 15, 12), WHITE], [oval(21, 21, 15, 12), WHITE], [oval(0, 5, 15, 13), BLUE]],
    on: <G><Ellipse cx={-22} cy={-9} rx={9} ry={6.5} fill={GREEN} /><Ellipse cx={22} cy={-9} rx={9} ry={6.5} fill={RED} /><Ellipse cx={-20} cy={20} rx={9} ry={6.5} fill="#F0A63C" /><Ellipse cx={21} cy={20} rx={9} ry={6.5} fill={PINK} /><Ellipse cx={0} cy={3} rx={11} ry={8.5} fill={WHITE} /><Path d={HEART} fill={RED} transform={at(0, 4, 0, 0.62)} /><Lines d="M-39 -8Q-34 -20 -20 -26" color="#FFE59A" w={3.4} /><Lines d="M-25 -11L-19 -7M19 -11L25 -8M-24 21L-16 18M17 20H25" color={WHITE} w={2.2} /></G>,
  },
]
