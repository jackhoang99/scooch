import type { ReactNode } from 'react'
import { Circle, Ellipse, G, Path } from 'react-native-svg'
import type { Dish } from '../shared/core'
import { INK, LEAF, at, box } from './badgeArt'

const Saucer = ({ rx = 13, ry = 5.4, children }: { rx?: number; ry?: number; children?: ReactNode }) => <><Ellipse rx={rx} ry={ry} fill="#FFFFFF" stroke={INK} strokeWidth={2} />{children}</>
const Dip = ({ color, children }: { color: string; children?: ReactNode }) => <Saucer rx={12}><Ellipse cy={-0.4} rx={7.8} ry={2.9} fill={color} />{children}</Saucer>
/** A line with an ink edge, for anything long and thin. */
const Rod = ({ d, color, w = 1.8 }: { d: string; color: string; w?: number }) => <><Path d={d} fill="none" stroke={INK} strokeWidth={w + 2.4} strokeLinecap="round" /><Path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" /></>
const Glass = ({ color, ice }: { color: string; ice?: boolean }) => (
  <><Path d="M-7 -10H7L5 10H-5Z" fill="#FFFFFF" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" /><Path d="M-5.4 -4H5.4L4 8.6H-4Z" fill={color} />{ice && <Path d={box(-3, -3, 4.6, 4.6, 1)} fill="#FFFFFF" opacity={0.85} />}</>
)
const STEEL = '#C3CEE6', WOOD = '#D9A050'
const Spoon = ({ turn = -12 }: { turn?: number }) => <G transform={at(0, 0, turn)}><Rod d="M-3 0H13" color={STEEL} /><Ellipse cx={-8} rx={6} ry={3.4} fill={STEEL} stroke={INK} strokeWidth={1.8} /></G>
const Lime = ({ x, y }: { x: number; y: number }) => <G transform={at(x, y)}><Path d="M-6 0A6 5 0 0 1 6 0Z" fill="#8FCB4A" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" /><Path d="M-3.4 -0.8A3.4 2.6 0 0 1 3.4 -0.8Z" fill="#E8F7B8" /></G>

/** Everything that can sit beside a plate, drawn round its own middle. */
const sides = {
  herbs: <Saucer rx={12} ry={4.6}><Path d="M-9 -1C-7 -9 -1 -8 0 -3C2 -10 9 -9 9 -1Z" fill="#4FB04A" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" /></Saucer>,
  limes: <Saucer rx={12} ry={4.8}><Lime x={-4} y={0} /><Lime x={5} y={1} /></Saucer>,
  pickles: <Saucer rx={12.5} ry={4.8}>{[-6, 0, 6].map((x) => <G key={x}><Ellipse cx={x} cy={-1} rx={4} ry={2.8} fill="#BFE48A" stroke="#3E8E3A" strokeWidth={1.6} /></G>)}</Saucer>,
  bowl: <><Path d="M-14 -5H14C13 5 8 9 0 9S-13 5 -14 -5Z" fill="#F2402F" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" /><Ellipse cy={-5} rx={14} ry={4.6} fill="#FFF9E8" stroke={INK} strokeWidth={2} /><Rod d="M-14 -10L17 -16M-13 -6L18 -11" color={WOOD} /></>,
  rice: <><Path d="M-11 -5C-9 -14 9 -14 11 -5Z" fill="#FFFFFF" stroke={INK} strokeWidth={2} /><Path d="M-14 -5H14C13 5 8 9 0 9S-13 5 -14 -5Z" fill="#2F6BFF" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" /><Rod d="M-16 14L12 9M-14 17L14 12" color={WOOD} /></>,
  sticks: <><Rod d="M-15 -4L14 -9M-15 1L14 -5" color={WOOD} /><G transform={at(-1, 8)}><Spoon turn={-10} /></G></>,
  cutlery: <><G transform={at(1, -5)}><Spoon turn={-10} /></G><Rod d="M-3 6L14 3" color={STEEL} /><Path d="M-14 4.5L-4 2.6L-3.2 9L-13 10.6M-14.4 7.6L-5 6" fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" /></>,
  toothpicks: <><Path d="M-4 -4L-6 -14M0 -4V-15M4 -4L6 -14" stroke={WOOD} strokeWidth={2.2} strokeLinecap="round" /><Path d="M-7 -5H7L5.6 9H-5.6Z" fill="#17A86B" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" /></>,
  napkins: <><Path d="M-13 5L-8 -5H13L8 5Z" fill="#FFFFFF" stroke={INK} strokeWidth={2} strokeLinejoin="round" /><Path d="M-13 5V8.6H8L13 -1.6V-5M8 5V8.6" fill="#DDE5F6" stroke={INK} strokeWidth={2} strokeLinejoin="round" /><Path d="M-5 0H6" stroke="#FF7DB8" strokeWidth={2} strokeLinecap="round" /></>,
  chilli: <Dip color="#D9302A" />,
  fishSauce: <Dip color="#E08A1E"><Circle cx={-2} cy={-1} r={1.2} fill="#D9302A" /><Circle cx={3} r={1.1} fill="#D9302A" /></Dip>,
  soy: <Dip color="#4A2A20" />,
  saltLime: <Dip color="#F0B9A0"><Lime x={5} y={-1} /></Dip>,
  tea: <Glass color="#E8A23C" ice />,
  water: <Glass color="#A9DCF7" ice />,
  milkCoffee: <Glass color="#8A5530" ice />,
  biscuits: <Saucer rx={14} ry={5.6}>{[[-6, -1.6], [6, -1.6], [0, -5]].map(([x, y]) => <Ellipse key={x} cx={x} cy={y} rx={6} ry={3.4} fill="#E0A458" stroke={INK} strokeWidth={1.8} />)}</Saucer>,
  mochi: <Saucer rx={14} ry={5.6}>{([[-6, '#FFB3CF'], [6, '#CFE8A4']] as const).map(([x, fill]) => <Path key={x} d={`M${x - 6} 0C${x - 6} -10 ${x + 6} -10 ${x + 6} 0Z`} fill={fill} stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />)}</Saucer>,
  strawberries: <Saucer rx={14} ry={5.6}>{[-6, 5].map((x) => <G key={x} transform={at(x, -3)}><Path d="M0 5C-7 1 -6 -5 0 -4C6 -5 7 1 0 5Z" fill="#F2402F" stroke={INK} strokeWidth={1.8} /><Path d="M-3 -4L0 -6.6L3 -4" fill="none" stroke="#3E8E3A" strokeWidth={2.2} strokeLinecap="round" /></G>)}</Saucer>,
  seeds: <Saucer rx={14} ry={5.6}>{[[-7, 0], [-2, -2], [3, 0], [7, -2], [0, 2]].map(([x, y]) => <Path key={x} d={LEAF} fill={INK} transform={at(x, y, 20, 0.22)} />)}</Saucer>,
  sugar: <Saucer rx={11} ry={4.6}><Path d={box(-7, -6, 6.4, 6.4, 1)} fill="#FFFFFF" stroke={INK} strokeWidth={1.7} /><Path d={box(1, -5, 6.4, 6.4, 1)} fill="#FFFFFF" stroke={INK} strokeWidth={1.7} /></Saucer>,
  spoon: <Spoon />,
} satisfies Record<string, ReactNode>
type Side = keyof typeof sides

/** What each dish really comes with: back left, front left, back right, front right. */
const laid: Record<Dish, [Side, Side, Side, Side]> = {
  pho: ['herbs', 'sticks', 'tea', 'limes'], comtam: ['pickles', 'cutlery', 'tea', 'fishSauce'], bundau: ['herbs', 'sticks', 'tea', 'limes'],
  lau: ['herbs', 'bowl', 'tea', 'chilli'], nuong: ['herbs', 'bowl', 'tea', 'saltLime'], oc: ['limes', 'toothpicks', 'tea', 'fishSauce'],
  haisan: ['limes', 'napkins', 'tea', 'saltLime'], banhxeo: ['herbs', 'sticks', 'tea', 'fishSauce'], banhmi: ['pickles', 'napkins', 'milkCoffee', 'chilli'],
  xien: ['pickles', 'napkins', 'tea', 'chilli'], chay: ['herbs', 'rice', 'tea', 'soy'], caphe: ['sugar', 'seeds', 'tea', 'spoon'],
  trasua: ['strawberries', 'biscuits', 'water', 'napkins'], matcha: ['biscuits', 'mochi', 'water', 'spoon'], che: ['biscuits', 'strawberries', 'water', 'spoon'],
}
/** Where each one goes, and how big, so it stays between the plate and the edge of the table. */
const spots = [[43, 17, 1], [29, 46, 0.88], [151, 17, 1], [161, 47, 0.95]] as const

/** The things around the plate. Goes inside the table's own drawing. */
export const Sides = ({ dish }: { dish: Dish }) => <>{laid[dish].map((side, i) => <G key={i} transform={at(spots[i][0], spots[i][1], 0, spots[i][2])}>{sides[side]}</G>)}</>
