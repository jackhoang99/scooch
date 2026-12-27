import { Circle, Ellipse, G, Path, Rect } from 'react-native-svg'
import { BLUE, CREAM, Eyes, GREEN, HEART, INK, LEAF, Lines, PINK, RED, WHITE, WOOD, YELLOW, at, box, oval } from './badgeArt'
import type { Sticker } from './badgeArt'

const LIGHT_RED = '#FF9A8C', WATER = '#4DB8F0', FOAM = '#C4ECFF', STEEL = '#39415C', PANE = '#BFE4FF'
const LEAVES = '#3FA65A'
/** A stretch of water with a wavy top, for things that float or stand by it. */
const water = (y: number, h = 18): [string, string] => [`M-46 ${y}Q-38 ${y - 7} -30 ${y}T-14 ${y}T2 ${y}T18 ${y}T34 ${y}T46 ${y - 2}V${y + h - 6}Q46 ${y + h} 40 ${y + h}H-40Q-46 ${y + h} -46 ${y + h - 6}Z`, WATER]
const Ripples = ({ y }: { y: number }) => <Lines d={`M-34 ${y}H-20M-8 ${y + 3}H6M20 ${y}H32`} color={FOAM} w={2.8} />
/** Rows of lit windows. */
const Panes = ({ x, y, cols, rows, gap = 9, w = 5, h = 5, fill = '#FFF1B8' }: { x: number; y: number; cols: number; rows: number; gap?: number; w?: number; h?: number; fill?: string }) => <G>{Array.from({ length: cols * rows }, (_, i) => <Rect key={i} x={x + (i % cols) * gap} y={y + Math.floor(i / cols) * gap} width={w} height={h} rx={1} fill={fill} />)}</G>

const palm: Sticker = {
  cut: [['M2 28C8 10 6 -2 -1 -12L6 -15C15 -2 16 12 12 28Z', '#C98A4E'], ...[-170, -130, -80, -35, 5, 45].map((a): [string, string, string] => [LEAF, LEAVES, at(1, -15, a, 1.3)]), [oval(4, 28, 28, 9), '#FFDF9C'], water(30, 14)],
  on: <G><Circle cx={-3} cy={-10} r={4.6} fill="#8A5A2B" stroke={INK} strokeWidth={2} /><Circle cx={6} cy={-9} r={4.6} fill="#8A5A2B" stroke={INK} strokeWidth={2} /><Lines d="M7 3L13 1M8 10L14 6M7 17L13 17" color="#8A5A2B" /><Ripples y={36} /></G>,
}
const helmet: Sticker = {
  cut: [['M-42 16C-46 -18 -22 -38 4 -38C28 -38 42 -18 42 6V16Z', RED], ['M4 4H42Q48 4 47 11L45 18H4Z', STEEL], [box(-42, 12, 48, 11, 5), CREAM], ['M-20 22H-12L2 38H-4Z', STEEL]],
  on: <G><Lines d="M-32 -2C-30 -18 -18 -28 -4 -30" color={LIGHT_RED} w={4} /><Path d="M6 -37C12 -24 13 -6 12 4H22C23 -8 21 -24 15 -35Z" fill={YELLOW} /><Path d={HEART} fill={WHITE} transform={at(-13, -6, 0, 0.8)} /><Lines d="M16 11H36" color="#8E9DC8" w={3} /></G>,
}
const newTown: Sticker = {
  cut: [[box(-34, -26, 24, 56, 3), '#7CC4F2'], [box(8, -14, 26, 44, 3), '#FFB08A'], [box(-14, -42, 26, 72, 3), WHITE], [oval(-32, 22, 11), LEAVES], [oval(32, 23, 10), LEAVES], water(29, 14)],
  on: <G><Panes x={-8} y={-35} cols={2} rows={6} w={6} fill={BLUE} /><Panes x={-29} y={-18} cols={1} rows={3} w={10} /><Panes x={17} y={-7} cols={2} rows={2} w={5} /><Ripples y={36} /></G>,
}
const tower81: Sticker = {
  cut: [[box(-28, 0, 56, 42, 2), '#5E8FE8'], [box(-21, -14, 42, 56, 2), '#7FAAF5'], [box(-13, -28, 26, 70, 2), '#A9C9FF'], ['M-6 -26V-36L-2 -40V-48H2V-40L6 -36V-26Z', '#D8E7FF'], [oval(-34, 37, 9, 7), LEAVES], [oval(34, 37, 9, 7), LEAVES]],
  on: <G><Lines d="M-6 -22V36M0 -22V36M6 -22V36" color="#4B77D1" w={2.4} /><Lines d="M-15 -8V36M15 -8V36M-23 6V36M23 6V36" color={WHITE} w={2.4} /><Circle cy={-46} r={2.4} fill={RED} /></G>,
}

/** A sticker for every ward: the one thing you'd put on a postcard. */
export const wardStickers: Record<string, Sticker> = {
  // The Opera House.
  'Sài Gòn': {
    cut: [[box(-46, 32, 92, 9, 2), '#E3C48A'], [box(-41, -6, 82, 39, 2), '#FFE9C0'], ['M-27 -6V-14A27 26 0 0 1 27 -14V-6Z', '#FFD98A'], [box(-45, -10, 90, 8, 2), WHITE]],
    on: <G><Path d="M-16 32V8A16 15 0 0 1 16 8V32Z" fill="#8A4A2B" stroke={INK} strokeWidth={2.4} /><Path d="M0 -6V33M-16 15H16" stroke="#FFE9C0" strokeWidth={2.4} />{[-35, -25, 21, 31].map((x) => <Rect key={x} x={x} y={2} width={5} height={30} fill={WHITE} stroke={INK} strokeWidth={1.8} />)}<Path d="M-15 -14A15 14 0 0 1 15 -14Z" fill={PANE} stroke={INK} strokeWidth={2.2} /><Lines d="M0 -14V-27M-9 -14L-7 -23M9 -14L7 -23" w={1.8} /><Circle cy={-40} r={3.6} fill={RED} stroke={INK} strokeWidth={2} /></G>,
  },
  // The clock tower over the market.
  'Bến Thành': {
    cut: [[box(-30, 10, 60, 32, 2), '#F7CF85'], ['M-37 14L-29 3H29L37 14Z', RED], [box(-18, -22, 36, 64, 1), '#FFE3A8'], ['M-25 -20L-14 -33H14L25 -20Z', RED], [box(-2, -45, 4, 14, 1), YELLOW]],
    on: <G><Circle cy={-4} r={12.5} fill={WHITE} stroke={INK} strokeWidth={2.6} /><Lines d="M0 -12V-4L6 -1" />{[0, 90, 180, 270].map((a) => <Path key={a} d="M0 -10V-9" stroke={INK} strokeWidth={2} transform={`translate(0 -4) rotate(${a})`} />)}<Path d="M-9 42V28A9 9 0 0 1 9 28V42Z" fill="#7A3E22" stroke={INK} strokeWidth={2.2} /><Lines d="M-11 -28H2" color={LIGHT_RED} w={2.8} /><Rect x={-27} y={21} width={6} height={12} rx={3} fill="#7A3E22" /><Rect x={21} y={21} width={6} height={12} rx={3} fill="#7A3E22" /></G>,
  },
  // The concrete flower standing in Turtle Lake.
  'Xuân Hòa': {
    cut: [['M-5 26L-7 -10H7L5 26Z', '#C9D3EA'], ['M-4 -6C-26 -8 -36 -22 -32 -38C-16 -36 -4 -24 0 -8Z', '#E3E9F6'], ['M4 -6C26 -8 36 -22 32 -38C16 -36 4 -24 0 -8Z', '#E3E9F6'], ['M0 -4C-12 -18 -10 -34 0 -45C10 -34 12 -18 0 -4Z', WHITE], [oval(0, 29, 46, 13), WATER], [oval(0, 25, 20, 6), '#E3C48A']],
    on: <G><Lines d="M-24 -30Q-14 -24 -8 -14M24 -30Q14 -24 8 -14M0 -34V-16" color="#9FB0D4" /><Lines d="M-36 31H-26M26 32H36M-8 37H8" color={FOAM} w={2.8} /><Ellipse cx={-27} cy={25} rx={6} ry={3} fill={LEAVES} /><Circle cx={-28} cy={22} r={2.6} fill={PINK} /></G>,
  },
  // A shirt fresh from the clothes market.
  'An Đông': {
    cut: [['M-3 -30V-34A6 6 0 1 1 5 -30L30 -14H-30Z', '#AEBBD6'], ['M-13 -26C-8 -18 8 -18 13 -26L30 -20L46 2L32 12L26 4V40H-26V4L-32 12L-46 2L-30 -20Z', '#FF8A5B']],
    on: <G><Lines d="M-15 -24C-9 -14 9 -14 15 -24" color={WHITE} w={3.4} /><Path d="M-26 16H26V25H-26Z" fill={YELLOW} /><Lines d="M-38 0L-30 6M38 0L30 6" color="#FFD0BA" w={3} />{[-15, 0, 15].map((x) => <Path key={x} d={HEART} fill={RED} transform={at(x, 5, 0, 0.5)} />)}<Path d={box(16, 28, 13, 15, 2)} fill={WHITE} stroke={INK} strokeWidth={2} /><Lines d="M20 34H25M20 38H25" w={1.8} /></G>,
  },
  // Palms on the river at Thảo Điền.
  'An Khánh': palm,
  // A Chợ Lớn lantern.
  'Chợ Lớn': {
    cut: [[box(-2, -48, 4, 12, 1), STEEL], [box(-3, 26, 6, 21, 2), YELLOW], [oval(0, -4, 41, 29), RED], [box(-17, -39, 34, 10, 3), YELLOW], [box(-17, 21, 34, 10, 3), YELLOW]],
    on: <G><Path d="M0 -29C-16 -18 -16 12 0 21M0 -29C16 -18 16 12 0 21M-14 -29C-34 -18 -34 12 -14 21M14 -29C34 -18 34 12 14 21" fill="none" stroke="#B5261A" strokeWidth={2.6} /><Lines d="M-32 -10Q-31 -17 -26 -21" color="#FFC0B8" w={3.6} /><Circle cy={-4} r={11} fill={YELLOW} stroke={INK} strokeWidth={2.4} /><Path d={HEART} fill={RED} transform={at(0, -3.5, 0, 0.72)} /><Lines d="M-8 32V42M8 32V42" color={YELLOW} w={3.4} /></G>,
  },
  // A fruit boat on the Bến Nghé canal.
  'Cầu Ông Lãnh': {
    cut: [[box(-2, -44, 5, 52, 2), WOOD], [oval(9, -36, 9), YELLOW], [oval(-18, 0, 10), '#FF8A2B'], [oval(-2, -3, 12), GREEN], [oval(15, 0, 10), RED], ['M-47 -8C-40 4 -34 6 -24 6H24C34 6 40 4 47 -8C46 18 34 28 20 28H-20C-34 28 -46 18 -47 -8Z', '#A8643A'], water(26, 16)],
    on: <G><Lines d="M-39 7Q-32 13 -22 13H20" color="#E3A573" w={3} /><G transform={at(33, 11)}><Circle r={5.4} fill={WHITE} stroke={INK} strokeWidth={2.2} /><Circle cx={1} r={2.4} fill={INK} /></G><Lines d="M-6 -11Q-2 -14 2 -11" color="#7BE0B0" /><Ripples y={33} /></G>,
  },
  // A helmet for the long street through it.
  'Hòa Hưng': helmet,
  // The pink church.
  'Tân Định': {
    cut: [[box(-33, 6, 66, 36, 2), '#FF9CC6'], [box(-14, -18, 28, 60, 1), PINK], ['M-17 -16L0 -42L17 -16Z', '#E8588F'], ['M-34 8L-28 -8L-19 8Z', '#E8588F'], ['M34 8L28 -8L19 8Z', '#E8588F'], ['M-2 -50H2V-47H6V-43H2V-36H-2V-43H-6V-47H-2Z', WHITE]],
    on: <G><Path d="M-8 42V27A8 8 0 0 1 8 27V42Z" fill="#7A2B4C" stroke={INK} strokeWidth={2.2} /><Circle cy={4} r={7} fill={WHITE} stroke={INK} strokeWidth={2.2} /><Path d={HEART} fill={PINK} transform={at(0, 4.3, 0, 0.42)} /><Path d="M-4 -6V-11A4 4 0 0 1 4 -11V-6ZM-27 26V18A3.6 3.6 0 0 1 -19.8 18V26ZM19.8 26V18A3.6 3.6 0 0 1 27 18V26Z" fill={WHITE} stroke={INK} strokeWidth={1.8} /><Lines d="M-28 34H-18M18 34H28" color="#FFD2E6" w={3} /></G>,
  },
  // Phú Mỹ Hưng, across the lake.
  'Tân Hưng': newTown,
  // The bell of Chợ Quán church.
  'Chợ Quán': {
    cut: [[box(-34, -42, 68, 10, 4), WOOD], [oval(0, 30, 9), '#D18A12'], ['M-9 -32H9C24 -26 22 0 28 14Q30 20 36 23V30H-36V23Q-30 20 -28 14C-22 0 -24 -26 -9 -32Z', YELLOW]],
    on: <G><Lines d="M-30 22H30" color="#D18A12" w={3.4} /><Lines d="M-13 -18C-16 -6 -16 4 -19 12" color="#FFF0AE" w={4} /><Path d="M-2 -13H2V-7H8V-3H2V9H-2V-3H-8V-7H-2Z" fill="#D18A12" /><Lines d="M-28 -37H-6" color="#E3A573" w={2.8} /></G>,
  },
  // Landmark 81.
  'Thạnh Mỹ Tây': tower81,
  // Low over the roofs, on the way into Tân Sơn Nhất.
  'Tân Sơn Hòa': {
    cut: [['M-46 -34H-32L-14 -8H-38Z', RED], ['M-43 -10C-28 -14 8 -18 24 -14C38 -10 48 -2 47 5C45 14 32 17 16 17H-12C-30 15 -41 4 -43 -10Z', WHITE], [oval(18, 35, 12, 9), '#C4ECFF'], [oval(32, 32, 14, 11), '#C4ECFF'], ['M-6 3H16L-8 38H-22Z', BLUE]],
    on: <G><Path d="M27 -10C35 -7 40 -3 42 1H27Z" fill={PANE} stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />{[-20, -9, 2, 13].map((x) => <Circle key={x} cx={x} cy={-5} r={3.2} fill="#7CC4F2" stroke={INK} strokeWidth={1.8} />)}<Lines d="M-28 6H-10M20 9H38" color={RED} w={3.4} /><Lines d="M4 9L-10 30" color="#8DB0FF" w={3.2} /><Lines d="M-38 -28L-30 -16" color={LIGHT_RED} w={3.2} /><Lines d="M22 33Q28 27 35 29" color={WHITE} w={3} /></G>,
  },
  // A carp jumping in the canal.
  'Nhiêu Lộc': {
    cut: [['M-20 -3L-45 -25C-38 -10 -38 4 -45 18Z', RED, at(-2, -8, -24)], ['M-4 -18C2 -34 16 -34 24 -26L18 -14Z', RED, at(-2, -8, -24)], ['M-26 -3C-14 -27 22 -29 43 -4C24 18 -12 19 -26 -3Z', '#FF9A2E', at(-2, -8, -24)], water(26, 20)],
    on: <G><G transform={at(-2, -8, -24)}><Path d="M20 -19C13 -9 13 3 20 11C30 8 37 2 43 -4C37 -11 29 -17 20 -19Z" fill="#FFC27A" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" /><Circle cx={29} cy={-6} r={3} fill={INK} /><Lines d="M-12 -10Q-7 -4 -12 2M-2 -13Q4 -4 -2 6M8 -14Q13 -4 8 7" color="#D9650F" w={2.6} /><Lines d="M-36 -10L-29 -5M-36 4L-29 0" color={LIGHT_RED} /></G><Lines d="M-30 34H-16M-4 37H10M22 34H34" color={FOAM} w={3} /><Lines d="M-22 21L-27 14M-8 20L-7 12" color={WATER} w={3.6} /></G>,
  },
  // The streets named after flowers, by Phan Xích Long.
  'Cầu Kiệu': {
    cut: [[box(-3, 6, 6, 36, 2), LEAVES], [LEAF, LEAVES, at(0, 34, -20, 1.3)], ...[0, 72, 144, 216, 288].map((a): [string, string, string] => ['M0 0C-16 -8 -15 -31 0 -33C15 -31 16 -8 0 0Z', PINK, at(0, -12, a)]), [oval(0, -12, 10), YELLOW]],
    on: <G><Eyes x={0} y={-13} gap={3.6} r={1.7} /><Lines d="M-2.5 -8.5Q0 -6.5 2.5 -8.5" w={1.8} />{[0, 72, 144, 216, 288].map((a) => <Path key={a} d="M0 -26V-18" stroke="#FFD2E6" strokeWidth={3} strokeLinecap="round" transform={at(0, -12, a)} />)}</G>,
  },
  // The train that squeezes between the houses.
  'Phú Nhuận': {
    cut: [['M-20 26H20L36 45H-36Z', '#C9A27A'], [box(-12, -46, 24, 12, 4), STEEL], ['M-30 -22Q-30 -38 -14 -38H14Q30 -38 30 -22V24Q30 30 24 30H-24Q-30 30 -30 24Z', BLUE], [box(-34, 21, 68, 11, 4), RED]],
    on: <G><Path d="M-22 -20Q-22 -29 -13 -29H-2.5V-9H-22ZM22 -20Q22 -29 13 -29H2.5V-9H22Z" fill={PANE} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" /><Lines d="M-17 -14L-9 -24M8 -14L16 -24" color={WHITE} w={3} /><Path d="M-30 -2H30V7H-30Z" fill={WHITE} /><Path d={HEART} fill={RED} transform={at(0, 2.6, 0, 0.55)} /><Circle cx={-19} cy={13.5} r={4.8} fill={YELLOW} stroke={INK} strokeWidth={2.2} /><Circle cx={19} cy={13.5} r={4.8} fill={YELLOW} stroke={INK} strokeWidth={2.2} /><Lines d="M-28 26H-14" color={LIGHT_RED} w={3} /><Lines d="M-14 34L-21 44M14 34L21 44" color={STEEL} w={3.4} /><Lines d="M-10 38H10" color="#8A5A2B" w={3} /></G>,
  },

  // Hà Nội. The turtle of Sword Lake, and the sword.
  'Hoàn Kiếm': {
    cut: [[box(-4, -34, 8, 24, 1), '#D5DEEE', at(-4, 0, -14)], [box(-3, -48, 6, 12, 2), RED, at(-4, 0, -14)], [box(-11, -37, 22, 6, 2), YELLOW, at(-4, 0, -14)], [oval(-24, 28, 10, 8), '#7CCB52'], [oval(18, 28, 10, 8), '#7CCB52'], ['M26 14C28 -4 48 -6 47 10C46 22 34 26 24 24Z', '#7CCB52'], ['M-38 22C-40 -8 -24 -20 -4 -20C18 -20 32 -6 31 22Z', '#2E9B57'], [box(-42, 17, 77, 9, 4), YELLOW]],
    on: <G><Path d="M-4 -13L8 -5L5 9H-13L-16 -5Z" fill="#7BE0A0" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" /><Lines d="M-16 -5L-28 0M8 -5L20 0M-13 9L-17 16M5 9L9 16" /><Circle cx={39} cy={5} r={2.8} fill={INK} /><Lines d="M36 14Q40 17 44 13" w={2.2} /></G>,
  },
  // A lotus from the ponds.
  'Ba Đình': {
    cut: [[oval(0, 30, 44, 11), LEAVES], ['M0 26C-26 28 -44 12 -45 -6C-26 -8 -8 4 0 26Z', '#FF9CC6'], ['M0 26C26 28 44 12 45 -6C26 -8 8 4 0 26Z', '#FF9CC6'], ['M0 26C-24 16 -30 -10 -22 -28C-6 -20 4 0 0 26Z', PINK], ['M0 26C24 16 30 -10 22 -28C6 -20 -4 0 0 26Z', PINK], ['M0 27C-18 10 -16 -20 0 -40C16 -20 18 10 0 27Z', '#FFC2DD']],
    on: <G><Lines d="M0 -24V8M-7 -8L-5 6M7 -8L5 6" color="#F0609C" /><Lines d="M-34 2Q-24 6 -16 14M34 2Q24 6 16 14" color="#FFD9EA" w={3} /><Lines d="M-30 32H-14M14 33H28" color="#8FD99C" w={3} /></G>,
  },
  // The sun going into West Lake.
  'Tây Hồ': {
    cut: [[oval(0, 0, 38), '#FF9A2E'], [oval(-26, -20, 13, 8), WHITE], [oval(-14, -24, 13, 10), WHITE], water(8, 32)],
    on: <G><Lines d="M6 -28Q22 -24 28 -10" color="#FFD08A" w={4} /><Lines d="M-16 14H16M-10 21H10M-5 28H5" color="#FFC66B" w={4} /><Lines d="M-38 18H-28M28 18H38M-34 29H-22M20 30H34" color={FOAM} w={3} /></G>,
  },
  // The pavilion at the Temple of Literature.
  'Đống Đa': {
    cut: [[box(-29, 8, 58, 33, 2), '#D9C7A0'], [box(-21, -14, 42, 24, 1), '#D5442F'], ['M-46 -9C-34 -12 -28 -22 -24 -29H24C28 -22 34 -12 46 -9V-4H-46Z', '#8A3B28'], [box(-19, -39, 38, 11, 3), '#D5442F']],
    on: <G><Circle cy={3} r={9.5} fill={YELLOW} stroke={INK} strokeWidth={2.4} />{[0, 45, 90, 135].map((a) => <Path key={a} d="M0 -9V9" stroke={INK} strokeWidth={1.8} transform={`translate(0 3) rotate(${a})`} />)}<Path d="M-10 41V27A10 9 0 0 1 10 27V41Z" fill="#5B4A3A" stroke={INK} strokeWidth={2.2} /><Lines d="M-22 -22L-28 -13M-8 -22L-10 -13M8 -22L10 -13M22 -22L28 -13" color="#D98A6E" /></G>,
  },
  // A tree and a bench in Cầu Giấy park.
  'Cầu Giấy': {
    cut: [['M-13 40L-7 2H5L11 40Z', '#A8703F'], [oval(-20, -8, 20), LEAVES], [oval(20, -6, 20), LEAVES], [oval(0, -23, 23), '#5BC257'], [box(8, 18, 36, 7, 3), YELLOW], [box(12, 24, 5, 16, 1), STEEL], [box(35, 24, 5, 16, 1), STEEL], [box(-42, 36, 88, 7, 3), '#8ED468']],
    on: <G><Lines d="M-14 -28Q-10 -37 0 -39" color="#BDEB9A" w={3.6} /><Lines d="M-32 -10Q-31 -18 -25 -21" color="#8FD99C" w={3.2} /><Circle cx={12} cy={-14} r={3.4} fill={RED} /><Circle cx={-14} cy={-4} r={3.4} fill={RED} /><Circle cx={24} cy={0} r={3.4} fill={RED} /></G>,
  },
  // An old yellow house with green shutters.
  'Hai Bà Trưng': {
    cut: [[box(-28, -22, 56, 64, 2), '#FFC94D'], ['M-35 -20L-22 -39H22L35 -20Z', '#C8553D'], [box(-33, 6, 66, 7, 2), WHITE], [oval(-31, 35, 9), LEAVES], [oval(32, 36, 8), LEAVES]],
    on: <G>{[-20, 6].map((x) => <G key={x}><Rect x={x} y={-14} width={14} height={18} fill="#2E8B6B" stroke={INK} strokeWidth={2.2} /><Lines d={`M${x + 7} -14V4M${x + 3} -8H${x + 4}M${x + 3} -2H${x + 4}M${x + 10} -8H${x + 11}M${x + 10} -2H${x + 11}`} w={1.8} /></G>)}<Path d="M-8 42V21H8V42Z" fill="#7A3E22" stroke={INK} strokeWidth={2.2} /><Circle cx={4} cy={32} r={1.6} fill={YELLOW} /><Lines d="M-20 -31L-25 -25M-6 -31L-8 -25M8 -31L10 -25M22 -31L26 -25" color="#F0A08A" /></G>,
  },
  // The skytrain, head on.
  'Thanh Xuân': {
    cut: [[box(-7, 30, 14, 14, 1), '#AEBBD6'], [box(-42, 24, 84, 9, 3), '#C9D3EA'], ['M-29 25V-20C-29 -36 -16 -42 0 -42C16 -42 29 -36 29 -20V25Z', '#3FBF7A']],
    on: <G><Path d={box(-21, -26, 42, 25, 6)} fill={PANE} stroke={INK} strokeWidth={2.4} /><Lines d="M-13 -8L-2 -20M-5 -6L3 -14" color={WHITE} w={3.2} /><Path d="M-29 6H29V11H-29Z" fill={WHITE} /><Circle cx={-18} cy={18} r={4} fill={YELLOW} stroke={INK} strokeWidth={2} /><Circle cx={18} cy={18} r={4} fill={YELLOW} stroke={INK} strokeWidth={2} /><Lines d="M-8 -34H8" color={WHITE} w={3.6} /></G>,
  },
  // Mỹ Đình stadium on match day.
  'Mỹ Đình': {
    cut: [[box(-34, -36, 4, 30, 1), STEEL], [box(30, -36, 4, 30, 1), STEEL], [box(-42, -43, 20, 10, 2), YELLOW], [box(22, -43, 20, 10, 2), YELLOW], ['M-46 -2V20C-40 42 40 42 46 20V-2Z', '#E3E9F6'], [oval(0, -2, 46, 18), RED], [oval(0, 0, 33, 11), '#5BC257']],
    on: <G><Lines d="M0 -10V10M-26 0H-20M20 0H26" color={WHITE} w={2.2} /><Ellipse rx={8} ry={4} fill="none" stroke={WHITE} strokeWidth={2.2} /><Lines d="M-34 18V28M-20 23V34M-6 25V36M8 25V36M22 23V33M35 17V27" color="#9FB0D4" w={3.4} /></G>,
  },

  // Đà Nẵng. The Dragon Bridge's head, breathing fire.
  'Hải Châu': {
    cut: [
      ['M20 6C30 0 34 6 40 0C40 8 48 8 46 16C42 28 28 26 20 18Z', '#FF7A2B'], ['M-22 -12L-40 -36L-12 -26ZM-6 -20L-14 -46L8 -26Z', '#FFE58A'],
      ['M-42 40C-44 6 -36 -24 -8 -24C6 -24 10 -14 22 -12C32 -10 32 2 24 4L4 8L22 14C20 22 8 24 -4 22C-10 26 -10 34 -10 40Z', YELLOW],
    ],
    on: <G><Circle cx={-3} cy={-9} r={6} fill={WHITE} stroke={INK} strokeWidth={2.4} /><Circle cx={-1.5} cy={-9} r={2.8} fill={INK} /><Circle cx={22} cy={-4} r={2} fill={INK} /><Path d="M28 10C34 8 36 12 41 10C40 18 32 20 27 15Z" fill={YELLOW} /><Path d="M8 7L11 12L14 6ZM16 5L18 9L21 4.5Z" fill={WHITE} stroke={INK} strokeWidth={1.6} strokeLinejoin="round" /><Lines d="M-34 2Q-28 6 -22 2M-36 13Q-29 18 -22 13M-37 25Q-29 30 -20 25" color="#D18A12" w={3} /></G>,
  },
  // A board stuck in the surf.
  'An Thượng': {
    cut: [['M0 -47C16 -30 18 4 10 32H-10C-18 4 -16 -30 0 -47Z', '#FF8A5B', at(2, 0, 12)], ['M-46 38V20C-40 2 -18 0 -10 14C-18 12 -22 18 -18 24C-6 30 6 18 18 20C30 22 36 14 46 18V32Q46 38 40 38Z', WATER]],
    on: <G><G transform={at(2, 0, 12)}><Lines d="M0 -38V12" color={WHITE} w={3} /><Path d="M-12.5 -14H12.5L13 -6H-13Z" fill={YELLOW} /></G><Lines d="M-39 20Q-34 9 -24 8M2 29Q14 25 24 28" color={FOAM} w={3.4} /></G>,
  },
  // A parasol on Mỹ Khê beach.
  'Mỹ An': {
    cut: [[oval(26, -28, 13), YELLOW], [box(-2, -28, 5, 62, 2), WOOD, at(-4, 0, -10)], ['M-44 -4C-42 -28 -24 -40 -6 -38C14 -36 26 -22 28 0Z', WHITE, at(-2, -2, -10)], [oval(0, 32, 45, 11), '#FFDF9C'], [oval(27, 26, 9), RED]],
    on: <G><G transform={at(-2, -2, -10)}><Path d="M-44 -4C-42 -28 -24 -40 -7 -38C-22 -30 -28 -18 -27 -3ZM-10 -2C-12 -16 -10 -30 -7 -38C2 -30 8 -16 9 -1Z" fill={RED} stroke={INK} strokeWidth={2} strokeLinejoin="round" /></G><Lines d="M20 21Q27 26 26 34M34 21Q29 26 30 33" color={WHITE} w={2.6} /><Lines d="M-32 33H-24M-12 37H-2" color="#D9A850" w={3} /></G>,
  },
  // A red-shanked douc from Sơn Trà.
  'Sơn Trà': {
    cut: [[oval(-33, 0, 9), '#E8925A'], [oval(33, 0, 9), '#E8925A'], ['M-32 14C-46 30 -26 42 0 42C26 42 46 30 32 14Z', WHITE], [oval(0, -4, 34, 36), '#6B7596'], ['M0 -18C12 -30 30 -16 24 6C20 24 8 32 0 32C-8 32 -20 24 -24 6C-30 -16 -12 -30 0 -18Z', '#F5B47C']],
    on: <G><Lines d="M-22 -30Q-10 -38 4 -37" color="#A3AECB" w={3.4} /><Eyes x={0} y={-3} gap={11} r={4.6} /><Path d="M-10 18C-10 8 10 8 10 18C10 27 -10 27 -10 18Z" fill={WHITE} /><Circle cx={-3} cy={13} r={1.6} fill={INK} /><Circle cx={3} cy={13} r={1.6} fill={INK} /><Lines d="M-5 20Q0 24 5 20" w={2.4} /></G>,
  },
  // A round basket boat with the morning's catch.
  'Thanh Khê': {
    cut: [[box(-3, -46, 5, 66, 2), WOOD, at(16, 0, 24)], ['M-20 4C-24 -12 -8 -26 6 -18L16 -28L18 -10C12 4 -4 10 -20 4Z', '#6FC3F2'], ['M-43 0H43C42 20 30 32 0 32C-30 32 -42 20 -43 0Z', '#D9A050'], [box(-46, -5, 92, 9, 4), '#B8703A'], water(28, 14)],
    on: <G><Circle cx={-9} cy={-9} r={2.6} fill={INK} /><Lines d="M2 -14Q-1 -10 2 -6" color={WHITE} /><Lines d="M-30 8L-18 26M-14 8L-2 28M2 8L14 27M18 8L28 21M-18 8L-28 20M-2 8L-14 27M14 8L2 28M30 8L18 26" color="#A8702B" w={2.2} /><Ripples y={35} /></G>,
  },

  // Areas from before the wards. No new tables there, but older meals are.
  'Thảo Điền': palm, 'Gò Vấp': helmet, 'Phú Mỹ Hưng': newTown, 'Bình Thạnh': tower81,
  'Thủ Đức': {
    cut: [['M-25 -2V22C-14 34 14 34 25 22V-2Z', '#3F5BD0'], ['M0 -32L47 -10L0 12L-47 -10Z', BLUE], [box(34, -8, 4, 32, 1), YELLOW], [oval(36, 27, 6, 9), YELLOW]],
    on: <G><Lines d="M0 -10L36 -9" color={YELLOW} w={3} /><Circle cy={-10} r={3.4} fill={YELLOW} stroke={INK} strokeWidth={1.8} /><Lines d="M-32 -11L-4 -24" color="#8DB0FF" w={3.2} /></G>,
  },
}
/** Somewhere without a drawing of its own: a pin on the map. */
export const anywhere: Sticker = {
  cut: [['M0 44C-12 22 -32 12 -32 -12A32 32 0 0 1 32 -12C32 12 12 22 0 44Z', RED]],
  on: <G><Circle cy={-12} r={13} fill={WHITE} stroke={INK} strokeWidth={2.4} /><Path d={HEART} fill={RED} transform={at(0, -11.5, 0, 0.8)} /><Lines d="M-22 -16Q-20 -28 -10 -34" color={LIGHT_RED} w={3.6} /></G>,
}
