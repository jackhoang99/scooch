import type { ReactNode } from 'react'
import { Circle, Ellipse, G, Path, Rect } from 'react-native-svg'
import type { BadgeId } from '../shared/badges'

/**
 * The badges, each drawn as a sticker of something from the street, around a middle of 0 0 and
 * about 46 out each way. `cut` is the flat pieces, back to front: a shape, its colour and where it
 * goes. Together they're the sticker's outline, so its border and its empty slot come from them.
 * `on` is what's drawn on top.
 */
export type Sticker = { cut: [d: string, fill: string, transform?: string][]; on: ReactNode }
export const INK = '#1B2142'
export const RED = '#F2402F', BLUE = '#2F6BFF', YELLOW = '#FFC21A', GREEN = '#17A86B', PINK = '#FF7DB8', CREAM = '#FFF4DC', WHITE = '#FFFFFF', WOOD = '#B8703A'

export const oval = (x: number, y: number, rx: number, ry = rx) => `M${x - rx} ${y}A${rx} ${ry} 0 1 0 ${x + rx} ${y}A${rx} ${ry} 0 1 0 ${x - rx} ${y}Z`
export const box = (x: number, y: number, w: number, h: number, r = 3) => `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`
export const at = (x: number, y: number, turn = 0, size = 1) => `translate(${x} ${y}) rotate(${turn}) scale(${size})`
export const HEART = 'M0 10C-12 2 -12 -8 -5.5 -9.5C-2.5 -10 -0.5 -8 0 -6C0.5 -8 2.5 -10 5.5 -9.5C12 -8 12 2 0 10Z'
export const LEAF = 'M0 0C4 -8 13 -11 24 -8C19 2 10 6 0 0Z'
export const Lines = ({ d, color = INK, w = 2.6 }: { d: string; color?: string; w?: number }) => <Path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
export const Eyes = ({ x, y, gap, r = 2.6 }: { x: number; y: number; gap: number; r?: number }) => <G>{[x - gap, x + gap].map((e) => <G key={e}><Circle cx={e} cy={y} r={r} fill={INK} /><Circle cx={e + r * 0.35} cy={y - r * 0.35} r={r * 0.35} fill={WHITE} /></G>)}</G>

/** A pair of chopsticks standing in a bowl, leaning by `turn`. */
export const sticks = (x: number, y: number, turn: number, fill: string): Sticker['cut'] => [[box(-5, -42, 4.4, 46, 2), fill, at(x, y, turn - 3)], [box(1, -42, 4.4, 46, 2), fill, at(x, y, turn + 4)]]

const bubble = 'M-17 -19H17A8 8 0 0 1 25 -11V9A8 8 0 0 1 17 17H-1L-15 27L-12 17H-17A8 8 0 0 1 -25 9V-11A8 8 0 0 1 -17 -19Z'
const glass = 'M-15 -20H15L11.5 21Q11 24 8 24H-8Q-11 24 -11.5 21Z'

export const stickers: Record<BadgeId | 'secret', Sticker> = {
  // A stack of lunch tins, a different dish in each.
  dishes: {
    cut: [
      ['M-25 30V-30A14 14 0 0 1 -11 -44H11A14 14 0 0 1 25 -30V30H17V-30A6 6 0 0 0 11 -36H-11A6 6 0 0 0 -17 -30V30Z', '#8E9DBD'],
      ['M-25 -20C-22 -32 22 -32 25 -20Z', RED], [box(-29, -21, 58, 21, 5), CREAM], [box(-31, 0, 62, 21, 5), BLUE], [box(-29, 21, 58, 21, 5), CREAM],
    ],
    on: (
      <G>
        <Lines d="M-22 -15V-7M-22 27V35M-24 6V14" color={WHITE} w={3.4} /><Lines d="M-13 -24.5Q-4 -27.5 4 -27" color="#FF9A8C" w={2.8} />
        {[-10, 4, 18].map((x, i) => <G key={x}><Path d={HEART} fill={[RED, GREEN, RED][i]} transform={at(x, -10, 0, 0.5)} /><Path d={HEART} fill={[GREEN, RED, GREEN][i]} transform={at(x, 32, 0, 0.5)} /></G>)}
        <G transform={at(2, 10.5)}>{[0, 72, 144, 216, 288].map((a) => <Ellipse key={a} cx={0} cy={-5} rx={3} ry={4} fill={WHITE} transform={`rotate(${a})`} />)}<Circle r={2.6} fill={YELLOW} /></G>
      </G>
    ),
  },
  // The front gate of Bến Thành market.
  areas: {
    cut: [
      [box(-41, 2, 82, 38, 2), '#FFE3A8'], ['M-48 4L-39 -10H39L48 4Z', RED], [box(-15, -28, 30, 34, 1), '#FFE3A8'], ['M-21 -26L-11 -41H11L21 -26Z', RED],
    ],
    on: (
      <G>
        <Path d="M-10 40V22A10 10 0 0 1 10 22V40ZM-33 40V25A7 7 0 0 1 -19 25V40ZM19 40V25A7 7 0 0 1 33 25V40Z" fill="#7A3E22" stroke={INK} strokeWidth={2.2} />
        <Circle cy={-12} r={9} fill={WHITE} stroke={INK} strokeWidth={2.4} /><Lines d="M0 -17V-12L4 -10" w={2.2} />
        <Lines d="M-36 -5H-19M19 -5H33M-9 -36H4" color="#FF9A8C" w={2.8} />
      </G>
    ),
  },
  // A red motorbike with its box strapped on.
  cities: {
    cut: [
      [oval(-24, 28, 13), '#39415C'], [oval(28, 28, 13), '#39415C'],
      ['M-41 24C-42 6 -32 -2 -18 -2H0C7 -2 6 14 13 14C18 14 14 2 10 -25L20 -29C25 -8 30 2 41 15L30 16L22 27H-11C-13 14 -34 12 -41 24Z', RED],
      ['M-26 -3C-26 -12 -18 -12 -6 -11C2 -11 6 -8 5 -2H-24Z', '#39415C'], [box(-45, -32, 26, 28, 4), YELLOW], [box(2, -39, 22, 7, 3), '#39415C'], [oval(23, -25, 6.5), '#FFF1B8'],
    ],
    on: (
      <G>
        <Circle cx={-24} cy={28} r={5} fill="#DCE3F2" /><Circle cx={28} cy={28} r={5} fill="#DCE3F2" /><Lines d="M-33 10Q-26 4 -16 4H-6" color="#FF9A8C" w={3} />
        <Lines d="M-32 -30V-6" color="#D9921A" w={3} /><Path d={HEART} fill={RED} transform={at(-32, -18, 0, 0.62)} /><Lines d="M22 -8L27 4" color="#FF9A8C" w={3} />
      </G>
    ),
  },
  // Plastic stools stacked up, ready for whoever turns up.
  people: {
    cut: [
      ['M-27 -6H27L38 38Q39 42 35 42H27Q24 42 23 39L18 14H-18L-23 39Q-24 42 -27 42H-35Q-39 42 -38 38Z', BLUE],
      [box(-31, -13, 62, 13, 5), BLUE], [box(-29, -26, 58, 13, 5), YELLOW], [box(-27, -39, 54, 13, 5), RED],
    ],
    on: (
      <G>
        <Lines d="M-19 -34H-1" color="#FF9A8C" w={3.2} /><Lines d="M-21 -21H-3" color="#FFE99A" w={3.2} /><Lines d="M-23 -8H-5" color="#8DB0FF" w={3.2} />
        <Lines d="M-17 5H17" color="#1D4BC4" w={3.6} /><Lines d="M-26 8L-31 34" color="#8DB0FF" w={3} /><Path d={box(8, -34.5, 12, 4, 2)} fill={INK} />
      </G>
    ),
  },
  // Two glasses of iced tea, clinking.
  friends: {
    cut: [[HEART, PINK, at(0, -31, 0, 1.45)], [glass, '#E4F3FF', at(-22, 15, 15, 1.12)], [glass, '#E4F3FF', at(22, 15, -15, 1.12)]],
    on: (
      <G>
        {[[-22, 15], [22, -15]].map(([x, turn]) => (
          <G key={x} transform={at(x, 15, turn, 1.12)}>
            <Path d="M-13 -9H13L10.5 20Q10 22 8 22H-8Q-10 22 -10.5 20Z" fill="#E0902F" /><Path d="M-13 -9H13L12.6 -4H-12.6Z" fill="#F7BC62" />
            <Rect x={-8} y={-13} width={10} height={10} rx={2.5} fill="#F3FBFF" stroke={INK} strokeWidth={1.7} transform="rotate(-12 -3 -8)" /><Rect x={0} y={-3} width={9} height={9} rx={2.5} fill="#F3FBFF" stroke={INK} strokeWidth={1.7} transform="rotate(16 5 2)" />
            <Lines d="M-8.5 4L-7.5 15" color="#FFE0A3" w={2.6} />
          </G>
        ))}
        <Lines d="M-8 -37Q-7 -41 -3.5 -41" color="#FFD2E6" w={2.8} />
      </G>
    ),
  },
  // Your own stall on wheels.
  host: {
    cut: [
      [oval(-21, 35, 10), '#39415C'], [oval(21, 35, 10), '#39415C'], [box(-34, -20, 68, 32, 1), CREAM], [box(-41, 7, 82, 24, 4), GREEN],
      ...[0, 1, 2, 3, 4, 5].map((i): [string, string] => [`M${-36 + 12 * i} -42H${-24 + 12 * i}L${-30.7 + 15.4 * i} -18A7.7 7.7 0 0 1 ${-46.1 + 15.4 * i} -18Z`, i % 2 ? WHITE : RED]),
    ],
    on: (
      <G>
        <Circle cx={-21} cy={35} r={3.6} fill="#DCE3F2" /><Circle cx={21} cy={35} r={3.6} fill="#DCE3F2" /><Lines d="M-34 13H-14" color="#7BE0B0" w={3} />
        <G stroke={INK} strokeWidth={2} strokeLinejoin="round"><Path d="M-22 -2H-2C-2 4 -6 7 -12 7C-18 7 -22 4 -22 -2Z" fill={WHITE} /><Path d="M6 7V-6H24V7Z" fill="#BFE4FF" /></G>
        <Path d="M9 6C10 0 20 0 21 6Z" fill={WOOD} /><Path d={HEART} fill={YELLOW} transform={at(0, 19.5, 0, 0.7)} />
      </G>
    ),
  },
  // The page of a tear-off calendar, the same table marked again.
  weekly: {
    cut: [[box(-31, -26, 68, 68, 6), '#C9D3EA'], [box(-36, -32, 70, 70, 7), WHITE], ['M-36 -12V-25A7 7 0 0 1 -29 -32H27A7 7 0 0 1 34 -25V-12Z', RED], [box(-22, -42, 8, 18, 4), YELLOW], [box(12, -42, 8, 18, 4), YELLOW]],
    on: (
      <G>
        <Lines d="M-8 -25H6" color="#FF9A8C" w={3} />
        {[0, 1, 2, 3, 4, 5].map((i) => <Rect key={i} x={-28 + (i % 3) * 20} y={-4 + Math.floor(i / 3) * 19} width={14} height={13} rx={3} fill={i === 4 ? '#FFE3DF' : '#E7ECF8'} />)}
        <Path d={HEART} fill={RED} stroke={INK} strokeWidth={1.8} transform={at(-1, 21, -8, 1.3)} /><Lines d="M-25 2L-22 5L-17 -1M-5 2L-2 5L3 -1" color={GREEN} w={3} />
      </G>
    ),
  },
  // An alarm clock whose hands are a tick: on time, every time.
  reliable: {
    cut: [
      [box(-4, -4, 8, 15, 3), '#39415C', at(-21, 33, 35)], [box(-4, -4, 8, 15, 3), '#39415C', at(21, 33, -35)], [box(-3.5, -42, 7, 14, 2), '#39415C'],
      [oval(0, 0, 14, 11), YELLOW, at(-21, -28, -38)], [oval(0, 0, 14, 11), YELLOW, at(21, -28, 38)], [oval(0, 6, 33), GREEN],
    ],
    on: (
      <G>
        <Circle cy={6} r={24} fill={WHITE} stroke={INK} strokeWidth={2.4} />{[0, 90, 180, 270].map((a) => <Path key={a} d="M0 -20V-16" stroke="#A9B5D3" strokeWidth={3} strokeLinecap="round" transform={`translate(0 6) rotate(${a})`} />)}
        <Lines d="M-10 7L-2 15L13 -3" w={9} /><Lines d="M-10 7L-2 15L13 -3" color={GREEN} w={5} /><Lines d="M-27 -2A28.5 28.5 0 0 1 -15 -18" color="#7BE0B0" w={2.8} />
      </G>
    ),
  },
  // A rooster, up before you.
  early: {
    cut: [
      ['M-22 20C-34 20 -34 2 -46 4C-50 22 -40 40 -22 40Z', GREEN], ['M-22 14C-30 8 -28 -8 -38 -10C-46 6 -38 26 -22 30Z', '#FF8A2B'],
      ['M-15 -15C-25 -27 -13 -36 -7 -28C-7 -43 9 -43 9 -29C17 -37 27 -25 16 -13Z', RED],
      ['M-29 42C-34 12 -26 -21 1 -21C24 -21 30 0 29 42Z', WHITE], ['M26 -9L45 1L26 9Z', YELLOW], ['M23 7C32 10 31 25 24 25C16 25 18 12 23 7Z', RED], ['M-24 12C-12 4 6 10 8 28C-6 37 -23 31 -24 12Z', '#FFE3A8'],
    ],
    on: <G><Circle cx={11} cy={-4} r={4} fill={INK} /><Circle cx={12.4} cy={-5.4} r={1.4} fill={WHITE} /><Circle cx={4} cy={5} r={3.6} fill="#FFC0B4" /><Lines d="M-14 18Q-9 22 -3 20M-9 26Q-4 28 1 25" color="#D9A441" /><Lines d="M27 0H37" w={2} /></G>,
  },
  // An owl with the moon behind it.
  night: {
    cut: [
      [oval(17, -17, 28), '#FFE27A'],
      ['M-37 -28C-29 -24 -20 -27 -8 -27C4 -27 13 -24 21 -28C27 -15 26 -4 26 8C26 30 12 42 -8 42C-28 42 -42 30 -42 8C-42 -4 -43 -15 -37 -28Z', '#6A55D8'], [oval(0, 0, 9, 17), '#4B38B0', at(-36, 14, 14)], [oval(0, 0, 9, 17), '#4B38B0', at(20, 14, -14)],
    ],
    on: (
      <G>
        <Circle cx={33} cy={-28} r={4} fill="#F0C64B" /><Circle cx={36} cy={-12} r={2.6} fill="#F0C64B" />
        <Path d="M-24 18C-22 8 6 8 8 18C10 30 2 37 -8 37C-18 37 -26 30 -24 18Z" fill="#D9CFFF" /><Lines d="M-17 20L-13 24L-9 20M-6 20L-2 24L2 20M-12 28L-8 32L-4 28" color="#8E79EE" />
        {[-20, 4].map((x) => <G key={x}><Circle cx={x} cy={-6} r={12} fill={WHITE} stroke={INK} strokeWidth={2.4} /><Circle cx={x + 1} cy={-5} r={6.4} fill={INK} /><Circle cx={x + 3.4} cy={-7.6} r={2.4} fill={WHITE} /></G>)}
        <Path d="M-13 1L-8 11L-3 1Q-8 -2 -13 1Z" fill={YELLOW} stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
      </G>
    ),
  },
  // Ă meets A.
  swap: {
    cut: [[bubble, BLUE, 'translate(17 -17) scale(-1 1)'], [bubble, RED, 'translate(-16 13)']],
    on: <G><Lines d="M9 -9L17 -28L25 -9M12 -15H22" color={WHITE} w={4.6} /><Lines d="M-25 25L-16 6L-7 25M-22 19H-10M-22 -2Q-16 4 -10 -2" color={WHITE} w={4.6} /><Lines d="M-36 6V3Q-36 -1 -31 -1" color="#FF9A8C" w={2.8} /></G>,
  },
  // A hotpot with everyone's chopsticks in it.
  big: {
    cut: [
      ...sticks(-14, 2, -34, WOOD), ...sticks(1, 0, 2, RED), ...sticks(16, 2, 36, GREEN),
      [box(-50, 4, 14, 10, 4), '#39415C'], [box(36, 4, 14, 10, 4), '#39415C'], ['M-42 2H42C41 28 28 40 0 40C-28 40 -41 28 -42 2Z', '#AEBBD6'], [oval(0, 2, 42, 13), '#E3E9F6'],
    ],
    on: (
      <G>
        <Ellipse cy={3} rx={35} ry={8.6} fill="#F2622F" stroke={INK} strokeWidth={2.2} /><Ellipse cx={-17} cy={2} rx={6} ry={3.2} fill={YELLOW} /><Ellipse cx={18} cy={5} rx={7} ry={3} fill="#5BBF4F" /><Circle cx={2} cy={5} r={3.6} fill="#FFD9C9" /><Circle cx={-6} cy={0} r={2.4} fill="#5BBF4F" /><Circle cx={10} cy={0} r={2.4} fill={RED} />
        <Lines d="M-32 20C-28 28 -22 32 -14 34" color={WHITE} w={3.4} />
      </G>
    ),
  },
  // A star someone drew a smile on.
  stickers: {
    cut: [['M-5 -38Q0 -46 5 -38L14 -18L36 -15Q45 -13 39 -6L23 10L27 32Q28 41 19 37L0 26L-19 37Q-28 41 -27 32L-23 10L-39 -6Q-45 -13 -36 -15L-14 -18Z', YELLOW]],
    on: <G><Eyes x={0} y={-3} gap={9} r={3.6} /><Path d="M-8 5Q0 7 8 5Q7 16 0 16Q-7 16 -8 5Z" fill="#B3261A" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" /><Circle cx={-17} cy={4} r={4} fill="#FF9A6B" /><Circle cx={17} cy={4} r={4} fill="#FF9A6B" /><Lines d="M-2 -33L-10 -15L-27 -11" color="#FFF0AE" w={3.4} /></G>,
  },
  // A letter asking you back.
  again: {
    cut: [[box(-28, -40, 56, 50, 4), WHITE], ['M-42 -8L0 20L42 -8V32A6 6 0 0 1 36 38H-36A6 6 0 0 1 -42 32Z', '#FFE3A8']],
    on: (
      <G>
        <Path d={HEART} fill={RED} stroke={INK} strokeWidth={1.6} transform={at(0, -20, 0, 1.35)} /><Lines d="M-7 -26Q-6 -29 -3.5 -29" color="#FFB2A8" w={2.6} />
        <Lines d="M-40 36L-12 13M40 36L12 13" />{[-28, -14, 0, 14, 28].map((x, i) => <Path key={x} d={`M${x - 3} 36.5L${x} 30.5H${x + 6}L${x + 3} 36.5Z`} fill={i % 2 ? BLUE : RED} />)}
      </G>
    ),
  },
  // A tall glass of chè.
  sweet: {
    cut: [[box(-3, -46, 7, 40, 3), BLUE, at(12, 0, 20)], ['M-27 -14C-33 -26 -20 -35 -12 -31C-8 -41 10 -41 13 -31C23 -34 32 -24 27 -14Z', WHITE], ['M-28 -15H28L20 35Q19 41 13 41H-13Q-19 41 -20 35Z', '#EAF6FF'], [oval(-8, -36, 7), RED]],
    on: (
      <G>
        <Path d="M-25.5 -9H25.5L23.7 3H-23.7Z" fill="#FFF7E8" /><Path d="M-23.7 3H23.7L21.7 15H-21.7Z" fill="#5CC46A" /><Path d="M-21.7 15H21.7L20 25H-20Z" fill={YELLOW} /><Path d="M-20 25H20L18.5 34Q18 38.5 13 38.5H-13Q-18 38.5 -18.5 34Z" fill="#A8324A" />
        {[[-12, 30], [-3, 34], [6, 29], [13, 34]].map(([x, y]) => <Ellipse key={x} cx={x} cy={y} rx={3.6} ry={2.4} fill="#D95F73" />)}{[[-13, 7], [0, 9], [11, 7]].map(([x, y]) => <Rect key={x} x={x - 3} y={y - 2} width={6} height={6} rx={1.5} fill="#A9EBA9" />)}
        <Lines d="M-20 -7L-15 28" color={WHITE} w={3.4} /><Circle cx={-10.5} cy={-38.5} r={2} fill="#FFB2A8" />
      </G>
    ),
  },
  // Phở, with the sun just up.
  dawn: {
    cut: [[oval(-6, -10, 29), '#FF9A2E'], ...sticks(24, 6, 28, RED), ['M-34 4C-30 -10 -20 -8 -16 -11C-8 -15 -2 -9 4 -12C14 -16 26 -10 33 4Z', '#F9E7BA'], [box(-15, 32, 30, 10, 3), '#DCE4F4'], ['M-43 2H43C42 26 26 37 12 37H-12C-26 37 -42 26 -43 2Z', WHITE], [box(-47, -2, 94, 9, 4.5), WHITE]],
    on: (
      <G>
        <Path d="M-31 -19C-28 -27 -22 -32 -14 -34" fill="none" stroke="#FFD08A" strokeWidth={3.4} strokeLinecap="round" />
        <Lines d="M-24 -4Q-18 -9 -12 -4M-6 -4Q0 -9 6 -4" color="#D9B871" /><G stroke={INK} strokeWidth={2} strokeLinejoin="round"><Path d={LEAF} fill="#4FB04A" transform={at(12, -4, -28, 0.8)} /><Path d={LEAF} fill="#7CCB52" transform={at(14, -3, 6, 0.7)} /><Circle cx={-20} cy={-9} r={4.4} fill={RED} /></G>
        <Lines d="M-41 2.5H41" color={BLUE} w={2.8} /><Lines d="M-24 17C-24 12 -17 12 -17 16C-17 20 -22 20 -21 17M-17 18H-6M24 17C24 12 17 12 17 16C17 20 22 20 21 17M17 18H6M-10 28H10" color={BLUE} />
      </G>
    ),
  },
  // A snail in no hurry to the next place.
  snails: {
    cut: [
      [box(-2.5, -24, 5, 26, 2), '#C9D67E', at(28, 6, -8)], [box(-2.5, -24, 5, 26, 2), '#C9D67E', at(37, 6, 14)], [oval(24, -20, 5.5), WHITE], [oval(43, -18, 5.5), WHITE],
      ['M-48 36C-38 24 -24 22 -10 22H12C22 22 18 2 30 0C44 -2 50 10 47 22C45 34 36 38 24 38H-44Q-49 38 -48 36Z', '#C9D67E'], [oval(-7, -5, 32), '#FF9A3C'],
    ],
    on: (
      <G>
        <Lines d="M-7 -2C-4 -8 -14 -12 -17 -4C-20 8 -4 14 5 5C15 -7 4 -25 -12 -22C-25 -19 -31 -8 -28 5" w={4} color="#B8571A" /><Lines d="M-31 -14C-27 -24 -20 -30 -11 -32" color="#FFD29A" w={3.2} />
        <Circle cx={25} cy={-20} r={2.6} fill={INK} /><Circle cx={44} cy={-18} r={2.6} fill={INK} /><Lines d="M33 15Q37 19 42 14" w={2.4} /><Circle cx={30} cy={13} r={2.8} fill="#F59A7B" />
      </G>
    ),
  },
  // A food cover over whatever this one is.
  secret: {
    cut: [[oval(0, -36, 7), YELLOW], ['M-42 22C-42 -14 -24 -33 0 -33C24 -33 42 -14 42 22Z', PINK], [box(-47, 18, 94, 13, 6), '#D94E93']],
    on: <G><Lines d="M-33 -2Q0 -14 33 -2M-25 18C-24 -8 -14 -26 0 -32C14 -26 24 -8 25 18" color="#FFB6D8" w={2.4} /><Lines d="M-8 -11C-8 -22 9 -22 9 -11C9 -4 0 -5 0 3" color={WHITE} w={6} /><Circle cy={12} r={3.6} fill={WHITE} /></G>,
  },
}
