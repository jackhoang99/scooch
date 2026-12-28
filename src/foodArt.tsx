import { Circle, Ellipse, G, Path, Rect } from 'react-native-svg'
import type { Dish } from '../shared/core'
import { BLUE, CREAM, Eyes, GREEN, HEART, INK, LEAF, Lines, PINK, RED, WHITE, WOOD, YELLOW, at, box, oval } from './badgeArt'
import type { Sticker } from './badgeArt'

const LIGHT_RED = '#FF9A8C'
const Lime = ({ x, y, size = 1 }: { x: number; y: number; size?: number }) => (
  <G transform={at(x, y, 0, size)}><Circle r={9} fill="#5BAA35" stroke={INK} strokeWidth={2.4} /><Circle r={6.4} fill="#E8F7B8" />{[0, 60, 120, 180, 240, 300].map((a) => <Path key={a} d="M0 -1L2 -5Q0 -6 -2 -5Z" fill="#9CCB4E" transform={`rotate(${a})`} />)}</G>
)

/** How each drawing sits in its sticker: its middle, its lowest point, how wide and how tall. For standing it on a plate; measure again after redrawing one. */
export const foodSize: Record<Dish, [middle: number, bottom: number, wide: number, tall: number]> = {
  pho: [0, 43, 94, 87], comtam: [0, 39, 94, 58], bundau: [0, 45, 90, 90], lau: [0, 42, 96, 83], nuong: [0, 41, 88, 85],
  oc: [3, 41, 78, 82], haisan: [0, 39, 92, 75], banhxeo: [0, 39, 92, 73], banhmi: [0, 42, 104, 85], xien: [4, 47, 68, 94],
  chay: [0, 40, 85, 86], caphe: [0, 42, 64, 91], trasua: [0, 42, 62, 88], matcha: [5, 41, 94, 78], che: [0, 40, 90, 83],
}

/** A sticker for every dish, drawn the way it turns up at the table. */
export const foodStickers: Record<Dish, Sticker> = {
  // Noodles lifted out of a red bowl.
  pho: {
    cut: [
      ['M-24 -26C-24 -38 0 -38 0 -26V10H-24Z', '#FBE7B4'], [box(-34, -2, 78, 5, 2), WOOD, at(0, -20, -13)], [box(-34, -2, 78, 5, 2), WOOD, at(0, -27, -20)], ['M-44 4H44C42 28 26 38 12 38H-12C-26 38 -42 28 -44 4Z', RED], [box(-15, 34, 30, 9, 3), '#C42A1C'], [box(-47, 0, 94, 9, 4.5), WHITE],
    ],
    on: <G><Lines d="M-18 -10V-3M-12 -11V-3M-6 -12V-3" color="#DDB868" w={2.4} /><Path d={LEAF} fill="#4FB04A" stroke={INK} strokeWidth={2} transform={at(12, 0, -24, 0.95)} /><Lines d="M-34 15Q-30 28 -18 32" color={LIGHT_RED} w={3.4} />{[-8, 8, 24].map((x) => <Circle key={x} cx={x} cy={20} r={3.4} fill={YELLOW} />)}</G>,
  },
  // Broken rice, a grilled chop and a fried egg.
  comtam: {
    cut: [[oval(0, 14, 47, 25), WHITE], [oval(0, 11, 38, 17), '#D9E3F6'], ['M-36 10C-34 -20 0 -24 6 8C2 18 -30 20 -36 10Z', '#FFFBF0'], ['M-4 14C-10 -4 8 -22 24 -18C38 -15 42 -2 34 8C26 18 4 24 -4 14Z', '#B5562B']],
    on: <G><Lines d="M4 6L18 -10M12 12L29 -8M22 13L34 0" color="#7A3216" w={3} /><Path d="M-30 -6C-34 -16 -22 -24 -15 -17C-5 -20 0 -8 -8 -4C-12 4 -26 4 -30 -6Z" fill={WHITE} stroke={INK} strokeWidth={2.2} /><Circle cx={-17} cy={-9} r={5.6} fill={YELLOW} /><Lines d="M-26 8H-20M-16 12H-10M-28 1H-26" color="#D8CDB0" /><Circle cx={-12} cy={24} r={5} fill="#6CBF4B" stroke={INK} strokeWidth={2} /><Circle cx={-1} cy={26} r={4.6} fill={RED} stroke={INK} strokeWidth={2} /></G>,
  },
  // A round bamboo tray of tofu, noodles and shrimp paste.
  bundau: {
    cut: [[oval(0, 0, 45), '#D9A050'], [oval(0, 0, 36), '#5BB04A'], [box(-29, -21, 26, 20, 5), '#F2B441'], [box(-20, -28, 24, 18, 5), '#FFCB5E'], [oval(-10, 17, 17, 12), '#FFF8E6'], [oval(18, 10, 13), WHITE]],
    on: <G><Circle cx={18} cy={10} r={8.6} fill="#9B6B9E" /><Circle cx={15.5} cy={8} r={1.8} fill="#E3C2E6" /><Path d="M20 13L23 9" stroke={RED} strokeWidth={3} strokeLinecap="round" /><Lines d="M-19 17Q-10 8 -2 16M-17 21Q-9 14 -2 20" color="#D8C48E" /><Lines d="M-14 -23H-3" color="#FFE9B0" w={3} /><Path d={LEAF} fill="#8ED468" stroke={INK} strokeWidth={2} transform={at(9, -9, -30, 0.95)} />{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <Path key={a} d="M-3 -40.5H3" stroke="#A8702B" strokeWidth={2.6} strokeLinecap="round" transform={`rotate(${a + 22})`} />)}</G>,
  },
  // An enamel pot bubbling on a camping stove.
  lau: {
    cut: [[box(-33, 22, 66, 20, 5), '#5C6787'], ['M-22 22C-26 14 -16 12 -16 6C-8 10 -6 6 0 4C6 6 8 10 16 6C16 12 26 14 22 22Z', '#FF9A2E'], [box(-48, -13, 14, 9, 4), INK], [box(34, -13, 14, 9, 4), INK], ['M-38 -20H38V-2C38 10 28 14 18 14H-18C-28 14 -38 10 -38 -2Z', RED], ['M-36 -20C-30 -36 30 -36 36 -20Z', '#FFD98A'], [oval(0, -35, 6), INK]],
    on: <G><Circle cx={-18} cy={32} r={5} fill={YELLOW} stroke={INK} strokeWidth={2.2} /><Lines d="M2 32H22" color="#A9B5D3" w={3.4} /><Lines d="M-30 -12V-4Q-30 4 -22 6" color={LIGHT_RED} w={3.4} /><Lines d="M-22 -25Q-12 -29 0 -29" color="#FFF3CF" w={3} /><G transform={at(6, -4)}>{[0, 72, 144, 216, 288].map((a) => <Ellipse key={a} cy={-5} rx={3} ry={4} fill={WHITE} transform={`rotate(${a})`} />)}<Circle r={2.4} fill={YELLOW} /></G></G>,
  },
  // Meat over charcoal in a clay stove.
  nuong: {
    cut: [['M-34 6H34L26 36Q25 41 20 41H-20Q-25 41 -26 36Z', '#D26A3C'], ['M-26 0C-32 -14 -20 -18 -20 -30C-10 -26 -10 -18 -8 -14C-6 -28 2 -34 4 -44C14 -34 12 -24 14 -16C18 -20 18 -24 22 -28C28 -18 32 -10 26 0Z', '#FF8A2B'], [box(-44, -3, 88, 9, 4), '#5C6787'], [oval(-18, -7, 14, 8), '#A9472A'], [oval(14, -8, 17, 9), '#C25A35']],
    on: <G><Path d="M-8 -16C-4 -24 4 -26 4 -34C10 -28 8 -20 8 -17Z" fill={YELLOW} /><Lines d="M-23 -9L-15 -4M5 -11L14 -4M14 -13L23 -6" color="#6E2A17" w={3} /><Path d="M-14 41V30A14 12 0 0 1 14 30V41Z" fill="#3A2230" stroke={INK} strokeWidth={2.4} /><Circle cx={-5} cy={34} r={3.6} fill="#FF6A2B" /><Circle cx={5} cy={35} r={4} fill={YELLOW} /><Lines d="M-27 14L-23 30" color="#F2A27C" w={3.4} /></G>,
  },
  // A big spiral shell with lemongrass and lime.
  oc: {
    cut: [[box(-3, -34, 7, 60, 3), '#B9D66B', at(-24, -4, -16)], [oval(27, -35, 7, 6), '#A9602F'], [oval(20, -24, 13, 10), '#C98148'], [oval(10, -8, 21, 16), '#A9602F'], [oval(-3, 15, 32, 25), '#C98148'], [oval(-13, 21, 18, 14), '#FFE1BC'], [oval(32, 31, 10), '#5BAA35']],
    on: <G><Lines d="M-25 24Q-18 12 -8 17Q-2 23 -9 27" color="#B0703A" w={3} /><Lines d="M-22 0Q-12 -6 0 -5M0 -18Q6 -21 14 -20M14 -30Q17 -32 22 -31" color="#F0B98A" w={3} /><Lines d="M12 2Q24 8 25 20" color="#8A4A1E" w={3} /><Lime x={32} y={31} size={1.1} /></G>,
  },
  // A steamed crab, claws up.
  haisan: {
    cut: [
      ['M-28 8L-46 2L-44 12L-30 16ZM-28 16L-46 20L-40 28L-28 24ZM-24 24L-38 36L-28 39L-18 30Z', '#C42A1C'], ['M28 8L46 2L44 12L30 16ZM28 16L46 20L40 28L28 24ZM24 24L38 36L28 39L18 30Z', '#C42A1C'],
      ['M-24 2C-40 -4 -46 -22 -36 -36L-30 -24L-20 -36C-14 -24 -16 -10 -16 0Z', RED], ['M24 2C40 -4 46 -22 36 -36L30 -24L20 -36C14 -24 16 -10 16 0Z', RED], [box(-13, -18, 5, 16, 2), RED], [box(8, -18, 5, 16, 2), RED], [oval(0, 13, 33, 23), RED],
    ],
    on: <G>{[-10.5, 10.5].map((x) => <G key={x}><Circle cx={x} cy={-18} r={5.6} fill={WHITE} stroke={INK} strokeWidth={2.2} /><Circle cx={x} cy={-17.5} r={2.6} fill={INK} /></G>)}<Lines d="M-7 17Q0 24 7 17" /><Circle cx={-17} cy={15} r={4} fill={LIGHT_RED} /><Circle cx={17} cy={15} r={4} fill={LIGHT_RED} /><Lines d="M-22 3Q-14 -4 -4 -5" color={LIGHT_RED} w={3.4} /></G>,
  },
  // A crisp folded pancake, prawns spilling out.
  banhxeo: {
    cut: [[oval(-30, 28, 16, 9), '#5BB04A'], [oval(28, 29, 18, 9), '#7CCB52'], [oval(0, 29, 18, 10), '#5BB04A'], [oval(-20, 21, 11, 9), '#FF8F6B'], [oval(16, 22, 12, 9), '#FF8F6B'], ['M-44 20C-46 -14 -24 -34 0 -34C24 -34 46 -14 44 20C30 14 12 24 0 20C-14 16 -30 26 -44 20Z', YELLOW]],
    on: <G><Lines d="M-34 4C-30 -14 -16 -24 -2 -25" color="#FFF0AE" w={3.6} />{[[-20, 2, 4], [-4, -8, 5], [14, 4, 4.4], [24, -10, 3.6], [6, 10, 3], [30, 6, 3]].map(([x, y, r]) => <Circle key={x} cx={x} cy={y} r={r} fill="#E39A1A" />)}<Lines d="M-26 26Q-20 30 -14 26M10 27Q16 31 22 27" color="#D9502E" /></G>,
  },
  // A split baguette, stuffed.
  banhmi: {
    cut: [['M-42 12C-44 0 -34 -8 -22 -8H22C34 -8 44 0 42 12Z', '#6CBF4B', at(0, -2, -18)], [box(-36, 0, 72, 10, 5), '#FF9FA8', at(0, 0, -18)], ['M-45 -2C-46 -22 -28 -30 0 -30C28 -30 46 -22 45 -2C30 -6 -30 -6 -45 -2Z', '#E8A049', at(0, 0, -18)], ['M-45 10C-30 6 30 6 45 10C46 24 32 30 0 30C-32 30 -46 24 -45 10Z', '#F2BC6A', at(0, 0, -18)]],
    on: <G transform="rotate(-18)"><Lines d="M-26 -23L-18 -13M-8 -26L0 -15M12 -26L20 -15" color="#A8642A" w={3.4} /><Lines d="M-38 -10Q-36 -18 -28 -22" color="#FFD698" w={3} /><Lines d="M-24 2L-14 -2M2 3L12 -1M20 3L30 0" color="#FF8A2B" w={4} /><Lines d="M-12 2H-4M14 2H18" color="#3C9A3F" w={3.6} /></G>,
  },
  // Two skewers, one of balls and one of meat.
  xien: {
    cut: [
      [box(-2.2, -48, 4.4, 96, 2), WOOD, at(-13, 0, 14)], [oval(0, -28, 11), '#FFB547', at(-13, 0, 14)], [oval(0, -7, 11), '#FF8F6B', at(-13, 0, 14)], [oval(0, 14, 11), '#FFB547', at(-13, 0, 14)],
      [box(-2.2, -48, 4.4, 96, 2), WOOD, at(17, 0, 14)], [box(-12, -40, 24, 17, 5), '#B5562B', at(17, 0, 14)], [box(-11, -23, 22, 10, 4), GREEN, at(17, 0, 14)], [box(-12, -13, 24, 17, 5), '#B5562B', at(17, 0, 14)], [box(-11, 4, 22, 10, 4), RED, at(17, 0, 14)],
    ],
    on: <G><G transform={at(-13, 0, 14)}>{[-28, -7, 14].map((y) => <Lines key={y} d={`M-5 ${y - 1}Q-4 ${y - 6} 1 ${y - 6}`} color="#FFE9C8" w={2.6} />)}</G><G transform={at(17, 0, 14)}><Lines d="M-5 -36L3 -28M3 -36L7 -32M-5 -9L3 -1M3 -9L7 -5" color="#7A3216" w={2.8} /><Lines d="M-6 -18H4" color="#7BE0B0" /></G></G>,
  },
  // A bright bunch of bok choy.
  chay: {
    cut: [['M-10 8C-34 10 -48 -8 -40 -28C-20 -34 -4 -18 -4 4Z', '#3FA64A'], ['M10 8C34 10 48 -8 40 -28C20 -34 4 -18 4 4Z', '#3FA64A'], ['M0 8C-20 -4 -20 -32 0 -46C20 -32 20 -4 0 8Z', '#5BC257'], ['M-9 -2C-16 8 -24 20 -20 32C-16 42 16 42 20 32C24 20 16 8 9 -2C4 6 -4 6 -9 -2Z', '#F2FBDD']],
    on: <G><Lines d="M0 -34V0M0 -16L-8 -23M0 -16L8 -23M-12 0Q-20 -14 -32 -20M12 0Q20 -14 32 -20" color="#BDEB9A" /><Lines d="M-8 12Q-13 22 -11 32M8 12Q13 22 11 32" color="#B9D99A" /><Eyes x={0} y={22} gap={6} r={2.4} /><Lines d="M-3 27Q0 30 3 27" w={2.2} /></G>,
  },
  // A phin dripping over a glass of condensed milk.
  caphe: {
    cut: [['M-26 -4H26L20 36Q19 42 13 42H-13Q-19 42 -20 36Z', '#EAF6FF'], [box(-32, -12, 64, 9, 4), '#AEBBD6'], ['M-20 -36H20V-12H-20Z', '#D5DEEE'], [box(-24, -42, 48, 9, 4), '#AEBBD6'], [oval(0, -44, 5), INK]],
    on: <G><Path d="M-22 10H22L19.4 26H-19.4Z" fill="#6B3A20" /><Path d="M-19.4 26H19.4L18 35Q17.4 39 13 39H-13Q-17.4 39 -18 35Z" fill="#FBE6C4" /><Path d="M0 -3V6" stroke="#6B3A20" strokeWidth={3.4} strokeLinecap="round" /><Lines d="M-14 -28V-18" color={WHITE} w={3.4} /><Lines d="M-18 2L-14 26" color={WHITE} w={3.4} /><Rect x={2} y={8} width={11} height={11} rx={2.5} fill="#C99A78" stroke={INK} strokeWidth={1.8} transform="rotate(14 7 13)" /></G>,
  },
  // Milk tea, pearls and a fat straw.
  trasua: {
    cut: [[box(-4, -34, 9, 42, 3), PINK, at(7, -12, 14)], ['M-28 -14C-28 -36 28 -36 28 -14Z', '#EAF6FF'], ['M-26 -8H26L19 36Q18 42 12 42H-12Q-18 42 -19 36Z', '#E9B98A'], [box(-31, -15, 62, 9, 4), WHITE]],
    on: <G>{[[-12, 34], [-3, 35], [7, 34], [13, 28], [-9, 26], [1, 27]].map(([x, y]) => <Circle key={x} cx={x} cy={y} r={4} fill="#3A2230" />)}<Eyes x={0} y={7} gap={8} r={2.8} /><Lines d="M-4 12Q0 16 4 12" w={2.4} /><Circle cx={-14} cy={12} r={3} fill="#F2917A" /><Circle cx={14} cy={12} r={3} fill="#F2917A" /><Lines d="M-19 -21Q-16 -27 -9 -28" color={WHITE} w={3} /></G>,
  },
  // Whisked matcha.
  matcha: {
    cut: [['M10 -44H26L30 -14C30 -4 6 -4 6 -14Z', '#EBC987', at(8, 2, 22)], ['M-42 -4H42C41 24 26 36 12 36H-12C-26 36 -41 24 -42 -4Z', '#3B4468'], [box(-14, 33, 28, 8, 3), '#2A3150'], [oval(0, -4, 42, 12), '#5C6787']],
    on: <G><Ellipse cy={-3} rx={35} ry={8} fill="#8CCB4A" stroke={INK} strokeWidth={2.2} /><Lines d="M-22 -4Q-14 -8 -6 -6M-12 1H2" color="#CDF08E" /><G transform={at(8, 2, 22)}><Lines d="M12 -34H25" color={RED} w={3} /><Lines d="M13 -28L11 -16M18 -28V-15M23 -28L25 -16" color="#B98A3E" w={2.2} /></G><Lines d="M-33 10Q-28 23 -17 28" color="#8E9DC8" w={3.4} /><Circle cx={6} cy={18} r={7} fill={PINK} /><Circle cx={6} cy={18} r={2.6} fill={CREAM} /></G>,
  },
  // Coconut ice cream in its own shell.
  che: {
    cut: [[box(-2.5, -44, 5, 40, 2), BLUE, at(24, 0, 24)], [oval(-15, -14, 17), PINK], [oval(15, -14, 17), '#BDEFC4'], [oval(0, -25, 18), '#FFF7E3'], ['M-42 -2H42C42 26 24 40 0 40C-24 40 -42 26 -42 -2Z', '#8A5330'], [box(-45, -7, 90, 10, 5), WHITE]],
    on: <G><Lines d="M-30 10Q-26 24 -14 31M20 14L26 20M8 26L14 30M22 28L26 25" color="#C08A5E" w={3} /><Path d={HEART} fill={RED} stroke={INK} strokeWidth={2.6} transform={at(0, -36, 0, 0.55)} />{[[-7, -24, 20], [10, -30, -30], [8, -22, 60], [-20, -16, -20], [20, -14, 30]].map(([x, y, a]) => <Path key={x} d="M-2.6 0H2.6" stroke={[RED, BLUE, YELLOW][Math.abs(x) % 3]} strokeWidth={3} strokeLinecap="round" transform={at(x, y, a)} />)}</G>,
  },
}
