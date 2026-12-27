import type { ReactNode } from 'react'
import { Circle, ClipPath, Defs, Ellipse, G, Line, Path, Rect } from 'react-native-svg'
import type { BadgeId } from '../shared/badges'

/**
 * The frames badges give, each drawn as a thing from the street: an awning, a phở bowl, a neon sign.
 * The mascot's tile is the square from 0 to 100 with corners of 30, and the drawing may reach PAD
 * outside it. `back` goes behind the tile and `front` over it, so a mascot can sit inside its frame.
 * Flat colours with a dark outline and one step of light and shade. Levels add parts: 1, 2, then 3.
 */
export const PAD = 40
type Layers = { back?: ReactNode; front: ReactNode }

const GOLD = '#F7BE2E', GOLD_LIGHT = '#FFE58A', GOLD_DARK = '#D18A12'

// ── Drawing tools ────────────────────────────────────────────────────────

/** The tile's outline, `o` further out. */
const tile = (o: number) => {
  const r = 30 + o, a = -o, b = 100 + o
  return `M${a + r} ${a}H${b - r}A${r} ${r} 0 0 1 ${b} ${a + r}V${b - r}A${r} ${r} 0 0 1 ${b - r} ${b}H${a + r}A${r} ${r} 0 0 1 ${a} ${b - r}V${a + r}A${r} ${r} 0 0 1 ${a + r} ${a}Z`
}
/** A point on that outline: `s` goes once round from the top middle, clockwise. `turn` is the way it's heading, in degrees. */
const walk = (o: number, s: number) => {
  const r = 30 + o, arc = (Math.PI / 2) * r, side = 40 + arc
  let d = (((s % 1) + 1) % 1) * side * 4 + 20
  const q = Math.floor(d / side) % 4
  d %= side
  // Worked out for the top side and its right corner, then turned a quarter at a time.
  let x = 30 + d, y = -o, turn = 0
  if (d > 40) {
    const a = (d - 40) / r
    x = 70 + Math.sin(a) * r
    y = 30 - Math.cos(a) * r
    turn = (a * 180) / Math.PI
  }
  for (let i = 0; i < q; i++) [x, y] = [100 - y, x]
  return { x, y, turn: turn + q * 90 }
}
/** Part of the outline as an open line. */
const part = (o: number, from: number, to: number) => `M${Array.from({ length: 41 }, (_, i) => walk(o, from + ((to - from) * i) / 40)).map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}`
const around = (n: number, o: number, draw: (p: { x: number; y: number; turn: number }, i: number) => ReactNode) => Array.from({ length: n }, (_, i) => draw(walk(o, i / n), i))

/** A solid band around the tile, lit from the top left and shaded underneath. */
const Band = ({ out, fill, light, dark, ink }: { out: number; fill: string; light: string; dark: string; ink: string }) => (
  <G>
    <Path d={tile(out) + tile(-1)} fillRule="evenodd" fill={fill} />
    <Path d={part(out - 2.6, 0.3, 0.7)} fill="none" stroke={dark} strokeWidth={4} />
    <Path d={part(out - 2.8, 0.66, 1.06)} fill="none" stroke={light} strokeWidth={2.6} strokeLinecap="round" />
    <Path d={tile(out)} fill="none" stroke={ink} strokeWidth={2.8} />
    <Path d={tile(-1)} fill="none" stroke={ink} strokeWidth={2.2} />
  </G>
)
/** Overlapping circles as one puffy shape: outlines first, then fills over the joins. */
const Puff = ({ at, fill, ink }: { at: [number, number, number][]; fill: string; ink: string }) => (
  <G>
    {at.map(([x, y, r], i) => <Circle key={`o${i}`} cx={x} cy={y} r={r + 1.4} fill={ink} />)}
    {at.map(([x, y, r], i) => <Circle key={i} cx={x} cy={y} r={r} fill={fill} />)}
  </G>
)
const at = (x: number, y: number, turn = 0, size = 1) => `translate(${x} ${y}) rotate(${turn}) scale(${size})`
const HEART = 'M0 10C-12 2 -12 -8 -5.5 -9.5C-2.5 -10 -0.5 -8 0 -6C0.5 -8 2.5 -10 5.5 -9.5C12 -8 12 2 0 10Z'
const STAR = 'M0 -11L3.2 -3.8L11 -3.2L5 2L7 9.6L0 5.4L-7 9.6L-5 2L-11 -3.2L-3.2 -3.8Z'
const LEAF = 'M0 0C5 -8 14 -11 25 -8C20 2 10 6 0 0Z'
const Leaf = ({ x, y, turn, size = 1, fill, vein, ink }: { x: number; y: number; turn: number; size?: number; fill: string; vein: string; ink: string }) => (
  <G transform={at(x, y, turn, size)}><Path d={LEAF} fill={fill} stroke={ink} strokeWidth={2.2 / size} strokeLinejoin="round" /><Path d="M4 -1.5Q12 -4 19 -6" fill="none" stroke={vein} strokeWidth={1.6} strokeLinecap="round" /></G>
)
const Stick = ({ from, to, fill, light, ink }: { from: [number, number]; to: [number, number]; fill: string; light: string; ink: string }) => (
  <G strokeLinecap="round">
    <Line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={ink} strokeWidth={8} />
    <Line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={fill} strokeWidth={4.8} />
    <Line x1={from[0] + (to[0] - from[0]) * 0.8} y1={from[1] + (to[1] - from[1]) * 0.8} x2={to[0]} y2={to[1]} stroke={light} strokeWidth={4.8} />
  </G>
)
const Lantern = ({ x, y, size = 1, fill, dark, ink }: { x: number; y: number; size?: number; fill: string; dark: string; ink: string }) => (
  <G transform={at(x, y, 0, size)} strokeLinejoin="round">
    <Path d="M0 12V21M-3 13V19M3 13V19" stroke={GOLD_DARK} strokeWidth={2} strokeLinecap="round" />
    <Ellipse rx={12} ry={10} fill={fill} stroke={ink} strokeWidth={2.4} />
    <Path d="M0 -9.5C7 -5 7 5 0 9.5M6 -8C13 -4 13 4 6 8" fill="none" stroke={dark} strokeWidth={1.8} />
    <Path d="M-6.5 -5C-8.5 -2 -8.5 1 -7.5 3.5" fill="none" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" opacity={0.75} />
    <Rect x={-5.5} y={-13} width={11} height={4.6} rx={1.6} fill={GOLD} stroke={ink} strokeWidth={2} />
    <Rect x={-5} y={8.6} width={10} height={4.2} rx={1.6} fill={GOLD} stroke={ink} strokeWidth={2} />
  </G>
)

// ── The frames ───────────────────────────────────────────────────────────

/** A white enamel plate with a hand-painted blue rim, chopsticks laid across it. */
const plate = (n: number): Layers => {
  const ink = '#1B2550', rim = n === 3 ? GOLD : '#2C5FD0'
  return {
    front: (
      <G>
        <Band out={15} fill="#FBFCFF" light="#FFFFFF" dark="#CFD9EE" ink={ink} />
        <Path d={tile(11.6)} fill="none" stroke={rim} strokeWidth={4} />
        <Path d={tile(2.6)} fill="none" stroke="#2C5FD0" strokeWidth={1.5} />
        {[0.125, 0.375, 0.625, 0.875, 0, 0.25, 0.5, 0.75].slice(0, n === 1 ? 4 : 8).map((s) => {
          const p = walk(6.6, s)
          return (
            <G key={s} transform={at(p.x, p.y, p.turn)}>
              <Path d="M-11 0Q-7 -3 -4 0Q-7 3 -11 0ZM11 0Q7 -3 4 0Q7 3 11 0Z" fill="#2C5FD0" />
              {[0, 72, 144, 216, 288].map((a) => <Circle key={a} cx={Math.cos((a * Math.PI) / 180) * 2.4} cy={Math.sin((a * Math.PI) / 180) * 2.4} r={1.7} fill="#2C5FD0" />)}
              <Circle r={1.4} fill={GOLD} />
            </G>
          )
        })}
        {n >= 2 && (
          <G transform={at(3, 102, -20)}>
            <Circle r={15} fill="#5FA833" stroke={ink} strokeWidth={2.6} /><Circle r={11.4} fill="#E6F6B4" />
            {[0, 60, 120, 180, 240, 300].map((a) => <Path key={a} d="M0 -2L3.6 -9.2Q0 -11 -3.6 -9.2Z" fill="#A9D65B" transform={`rotate(${a})`} />)}
          </G>
        )}
        {n === 3 && <G><Leaf x={2} y={2} turn={-160} fill="#4FB04A" vein="#A6E08C" ink={ink} /><Leaf x={0} y={4} turn={-105} size={0.95} fill="#3C9A3F" vein="#A6E08C" ink={ink} /><Path d="M4 4C12 -4 22 -8 32 -7C26 -2 16 4 8 8Z" fill="#E5342B" stroke={ink} strokeWidth={2.2} strokeLinejoin="round" /></G>}
        <Stick from={[56, 126]} to={[124, 52]} fill="#B8402C" light={n === 3 ? GOLD : '#F3D9B0'} ink={ink} />
        <Stick from={[68, 130]} to={[131, 64]} fill="#CF5138" light={n === 3 ? GOLD : '#F3D9B0'} ink={ink} />
      </G>
    ),
  }
}

/** A blue enamel street plaque crowned with the Bến Thành market clock. */
const market = (n: number): Layers => {
  const ink = '#101F47', roof = n === 3 ? GOLD : '#E4573D', roofDark = n === 3 ? GOLD_DARK : '#B93A27'
  const house = (s: number, wall: string, tiles: string) => {
    const p = walk(13, s)
    return (
      <G key={s} transform={at(p.x, p.y, p.turn)} stroke={ink} strokeWidth={2.2} strokeLinejoin="round">
        <Rect x={-7.5} y={-17} width={15} height={18} fill={wall} /><Path d="M-10 -16L0 -24L10 -16Z" fill={tiles} />
        <Rect x={-3} y={-8} width={6} height={9} fill="#5B3A2A" strokeWidth={1.6} /><Path d="M-4 -12.5H4" stroke={ink} strokeWidth={2.4} />
      </G>
    )
  }
  return {
    back: n >= 2 ? <G>{house(0.892, '#FFD166', '#C8553D')}{house(0.108, '#8FD3C1', '#C8553D')}{n === 3 && <G>{house(0.815, '#FF9FB2', '#7A5BD0')}{house(0.185, '#9CC4FF', '#7A5BD0')}</G>}</G> : undefined,
    front: (
      <G>
        <Band out={13} fill="#2459BE" light="#7FAAF5" dark="#17408F" ink={ink} />
        <Path d={tile(6.4)} fill="none" stroke={n === 3 ? GOLD_LIGHT : '#FFFFFF'} strokeWidth={2.2} />
        {[0.375, 0.625].map((s) => { const p = walk(6.4, s); return <G key={s}><Circle cx={p.x} cy={p.y} r={4.6} fill="#E8EDF7" stroke={ink} strokeWidth={2} /><Path d={`M${p.x - 2.4} ${p.y - 2.4}L${p.x + 2.4} ${p.y + 2.4}`} stroke={ink} strokeWidth={1.6} /></G> })}
        <G stroke={ink} strokeWidth={2.4} strokeLinejoin="round">
          <Rect x={23} y={-17} width={54} height={18} rx={1.5} fill="#FFE9BC" />
          <Path d="M17 -16L24 -24H76L83 -16Z" fill={roof} />
          <Path d="M40 -17V-31H60V-17Z" fill="#FFE9BC" /><Path d="M36 -30L43 -38H57L64 -30Z" fill={roof} />
        </G>
        <Path d="M21 -18H79" stroke={roofDark} strokeWidth={2} />
        <Path d="M27.5 0V-7A4.5 4.5 0 0 1 36.5 -7V0ZM63.5 0V-7A4.5 4.5 0 0 1 72.5 -7V0ZM43.5 0V-7.5A6.5 6.5 0 0 1 56.5 -7.5V0Z" fill="#6B3E2E" />
        <Circle cx={50} cy={-22.5} r={6} fill="#FFFFFF" stroke={ink} strokeWidth={2.2} /><Path d="M50 -26V-22.5L52.8 -21" fill="none" stroke={ink} strokeWidth={1.7} strokeLinecap="round" />
        {n === 3 && <G transform={at(50, 107, 0, 1.25)}><Path d={STAR} fill={GOLD} stroke={ink} strokeWidth={2.2} strokeLinejoin="round" /><Path d="M-5 -2L-1.6 -2.4L0 -6" fill="none" stroke={GOLD_LIGHT} strokeWidth={1.8} strokeLinecap="round" /></G>}
      </G>
    ),
  }
}

/** A road that goes all the way round, a motorbike on it and a red-topped milestone beside it. */
const road = (n: number): Layers => {
  const ink = '#171B2C', top = n === 3 ? GOLD : '#E4402F'
  return {
    back: n >= 2 ? (
      <G>
        <Path d="M121 122C126 100 123 72 114 42" fill="none" stroke={ink} strokeWidth={12} strokeLinecap="round" /><Path d="M121 122C126 100 123 72 114 42" fill="none" stroke="#C98A4E" strokeWidth={7} strokeLinecap="round" />
        <Path d="M119 108L127 106M120 94L127 91M118 79L126 77M115 64L123 62" stroke="#8A5A2B" strokeWidth={2.2} strokeLinecap="round" />
      </G>
    ) : undefined,
    front: (
      <G>
        <Band out={16} fill="#4A5268" light="#76809B" dark="#343B4F" ink={ink} />
        <Path d={tile(7.4)} fill="none" stroke={n === 3 ? GOLD : '#FFFFFF'} strokeWidth={3} strokeDasharray="10 8" />
        <G transform={at(58, -15, 0, 1.05)} strokeLinejoin="round" strokeLinecap="round">
          <G stroke={ink} strokeWidth={2.2}>
            <Circle cx={-14} cy={-6} r={6.4} fill="#2B3042" /><Circle cx={15} cy={-6} r={6.4} fill="#2B3042" />
            <Path d="M15 -6L9 -21" strokeWidth={3} /><Path d="M4 -22L12 -21" strokeWidth={3} />
            <Path d="M-20 -12C-17 -17 -10 -18 0 -16L5 -17L9 -20L12 -10L6 -5H-6C-9 -11 -17 -13 -20 -12Z" fill="#E4402F" />
            <Path d="M-17 -18.5H-2Q-1 -15.5 -3 -15.5H-15Q-18 -15.5 -17 -18.5Z" fill="#2B3042" />
            <Circle cx={12.5} cy={-19} r={2.8} fill={GOLD_LIGHT} strokeWidth={1.8} />
          </G>
          <Circle cx={-14} cy={-6} r={2.2} fill="#D8DEEA" /><Circle cx={15} cy={-6} r={2.2} fill="#D8DEEA" /><Path d="M6 -16L8.5 -9" stroke="#FFFFFF" strokeWidth={2.2} />
        </G>
        {n >= 2 && <G>{[-175, -130, -78, -28, 22, 62].map((a) => <Leaf key={a} x={114} y={36} turn={a} size={0.98} fill="#3FA65A" vein="#9BE0A0" ink={ink} />)}{[[110, 40], [118, 41]].map(([x, y]) => <Circle key={x} cx={x} cy={y} r={4.6} fill="#8A5A2B" stroke={ink} strokeWidth={2} />)}</G>}
        <G stroke={ink} strokeWidth={2.6} strokeLinejoin="round">
          <Path d="M-16 122V96A14 14 0 0 1 12 96V122Z" fill="#FFFFFF" /><Path d="M-16 100V96A14 14 0 0 1 12 96V100Z" fill={top} />
        </G>
        <Path d="M8 103V119" stroke="#CBD3E3" strokeWidth={4} /><Path d="M-9 107.5H3M-6 114H0" stroke={ink} strokeWidth={2.6} strokeLinecap="round" />
        <Path d="M-11 95A9 9 0 0 1 -4 87.5" fill="none" stroke="#FFFFFF" strokeWidth={2.2} strokeLinecap="round" opacity={0.8} />
      </G>
    ),
  }
}

/** A steel table seen from above, with plastic stools pulled up all round it. */
const stools = (n: number): Layers => {
  const ink = '#27304D'
  const paint = [['#F2402F', '#FF8272'], ['#2F6BFF', '#7FA6FF'], ['#FFC21A', '#FFE07A'], ['#17A86B', '#62D3A2'], ['#FF7DB8', '#FFB6D8'], ['#8B5CF0', '#BCA0FF'], ['#FF8A2B', '#FFBB7E'], ['#19B5C9', '#7CE0EA']]
  const seat = (s: number, i: number, size = 1) => {
    const p = walk(9, s)
    return (
      <G key={s} transform={at(p.x, p.y, p.turn, size)}>
        <Rect x={-16} y={-16} width={32} height={30} rx={8} fill={paint[i][0]} stroke={ink} strokeWidth={2.8} />
        <Rect x={-10.5} y={-11.5} width={21} height={20} rx={5} fill={paint[i][1]} /><Circle cy={-7} r={3} fill={ink} />
      </G>
    )
  }
  return {
    back: <G>{n >= 2 && [0.125, 0.375, 0.625, 0.875].map((s, i) => seat(s, i + 4, 0.9))}{[0, 0.25, 0.5, 0.75].map((s, i) => seat(s, i))}</G>,
    front: n === 3 ? <Band out={6} fill={GOLD} light={GOLD_LIGHT} dark={GOLD_DARK} ink={ink} /> : <Band out={6} fill="#C4CEDF" light="#FFFFFF" dark="#93A1BA" ink={ink} />,
  }
}

/** A friendship bracelet: two colours of thread braided together, tied off with a heart bead. */
const bracelet = (n: number): Layers => {
  const ink = '#6E1B48', a = ['#FF5E9C', '#FFA3C8'], b = n === 3 ? [GOLD, GOLD_LIGHT] : ['#35B8C6', '#93E3EA']
  const bead = (s: number, fill: string, light: string) => { const p = walk(6, s); return <G key={s}><Circle cx={p.x} cy={p.y} r={9} fill={fill} stroke={ink} strokeWidth={2.4} /><Circle cx={p.x - 3} cy={p.y - 3} r={2.4} fill={light} /></G> }
  return {
    back: (
      <G strokeLinecap="round">
        {[[44, 108, 34, 134], [50, 110, 50, 137], [56, 108, 66, 134]].map(([x1, y1, x2, y2], i) => <G key={i}><Line x1={x1} y1={y1} x2={x2} y2={y2} stroke={ink} strokeWidth={7} /><Line x1={x1} y1={y1} x2={x2} y2={y2} stroke={i === 1 ? b[0] : a[0]} strokeWidth={3.6} /></G>)}
      </G>
    ),
    front: (
      <G>
        <Path d={tile(6)} fill="none" stroke={ink} strokeWidth={15} />
        {around(34, 6, (p, i) => (
          <G key={i} transform={at(p.x, p.y, p.turn + 38)}>
            <Ellipse rx={8.6} ry={4.7} fill={(i % 2 ? b : a)[0]} stroke={ink} strokeWidth={1.7} /><Path d="M-4.5 -1.4Q0 -3 4 -1.6" fill="none" stroke={(i % 2 ? b : a)[1]} strokeWidth={1.7} strokeLinecap="round" />
          </G>
        ))}
        {n >= 2 && [bead(0.25, '#FFFFFF', '#E9D7E2'), bead(0.75, '#FFFFFF', '#E9D7E2')]}
        {n === 3 && [bead(0.125, '#8B5CF0', '#CDB8FF'), bead(0.875, '#8B5CF0', '#CDB8FF')]}
        <G transform={at(50, 107, 0, 1.75)}><Path d={HEART} fill={n === 3 ? GOLD : '#F2305F'} stroke={ink} strokeWidth={1.7} strokeLinejoin="round" /><Path d="M-7 -3.5Q-6.4 -6.6 -4 -6.6" fill="none" stroke={n === 3 ? '#FFF6CF' : '#FFB2C4'} strokeWidth={1.8} strokeLinecap="round" /></G>
      </G>
    ),
  }
}

/** A street stall: striped awning up top, a wooden counter below, the mascot serving. */
const stall = (n: number): Layers => {
  const ink = '#4A1A1A', a = ['#F2402F', '#C42A1C'], b = n === 3 ? [GOLD, GOLD_DARK] : ['#FFF8EC', '#E3D3BC']
  return {
    back: (
      <G stroke={ink} strokeWidth={2.4}>
        <Rect x={-13} y={-10} width={8} height={120} fill="#B9753C" /><Rect x={105} y={-10} width={8} height={120} fill="#B9753C" />
      </G>
    ),
    front: (
      <G strokeLinejoin="round">
        <Path d={tile(0)} fill="none" stroke={ink} strokeWidth={2.4} />
        <Rect x={-19} y={96} width={138} height={18} rx={4} fill="#C98645" stroke={ink} strokeWidth={2.6} /><Rect x={-17.6} y={97.4} width={135.2} height={5} rx={2} fill="#EDB67A" />
        <Path d="M14 104V112M50 104V112M86 104V112" stroke="#9C6029" strokeWidth={2} />
        {/* A bowl waiting on the counter. */}
        <G stroke={ink} strokeWidth={2.2}><Path d="M86 84H112C112 92 106 97 99 97C92 97 86 92 86 84Z" fill="#FFFFFF" /><Path d="M88 84C90 78 95 80 97 77C101 81 106 77 110 84Z" fill="#7CC24B" /></G><Path d="M89.5 88.5H108.5" stroke="#2C5FD0" strokeWidth={2} />
        {Array.from({ length: 8 }, (_, i) => {
          const t = -8 + 14.5 * i, u = -21 + 17.75 * i, [fill, shade] = i % 2 ? b : a
          return (
            <G key={i}>
              <Path d={`M${t} -27H${t + 14.5}L${u + 17.75} -3A8.875 8.875 0 0 1 ${u} -3Z`} fill={fill} stroke={ink} strokeWidth={2.4} />
              <Path d={`M${u + 1.4} -3H${u + 16.4}A7.4 7.4 0 0 1 ${u + 1.4} -3Z`} fill={shade} />
            </G>
          )
        })}
        <Rect x={-11} y={-31} width={122} height={6.5} rx={3} fill="#B9753C" stroke={ink} strokeWidth={2.4} />
        {n >= 2 && [-15, 115].map((x) => <G key={x}><Line x1={x} y1={3} x2={x} y2={14} stroke={ink} strokeWidth={2.2} /><Lantern x={x} y={25} size={0.9} fill="#FF5A3C" dark="#C42A1C" ink={ink} /></G>)}
        {n === 3 && <G transform={at(50, -28, 0, 1.05)}><Circle r={12} fill="#F2402F" stroke={ink} strokeWidth={2.4} /><Path d={STAR} transform="scale(0.72)" fill={GOLD_LIGHT} /></G>}
      </G>
    ),
  }
}

/** A tear-off wall calendar, with a week of the same table marked off along the top. */
const calendar = (): Layers => {
  const ink = '#232B52'
  return {
    back: <G stroke={ink} strokeWidth={2.4}>{[12, 6, 0].map((d, i) => <Rect key={d} x={-13 + d * 0.12} y={-10 + d} width={126 - d * 0.24} height={122} rx={13} fill={['#C9D2E8', '#E3E9F6', '#FFFFFF'][i]} />)}</G>,
    front: (
      <G strokeLinejoin="round">
        <Path d={tile(0)} fill="none" stroke={ink} strokeWidth={2.4} />
        <Path d="M-13 2V-11A14 14 0 0 1 1 -25H99A14 14 0 0 1 113 -11V2Z" fill="#E9402F" stroke={ink} strokeWidth={2.6} />
        <Path d="M-6 -11A8 8 0 0 1 2 -19.5H34" fill="none" stroke="#FF8E7E" strokeWidth={2.8} strokeLinecap="round" /><Path d="M-11.6 -1H111.6" stroke="#B72A1C" strokeWidth={3.4} />
        {[20, 80].map((x) => <G key={x}><Circle cx={x} cy={-17} r={5} fill="#8E1F14" /><Path d={`M${x} -17V-31`} stroke={ink} strokeWidth={8.4} strokeLinecap="round" /><Path d={`M${x} -17V-31`} stroke={GOLD} strokeWidth={4.4} strokeLinecap="round" /></G>)}
        {[0, 1, 2, 3, 4, 5, 6].map((i) => <Circle key={i} cx={32 + i * 6} cy={-9} r={2.2} fill={i === 5 ? GOLD_LIGHT : '#FFFFFF'} />)}
        <Circle cx={62} cy={-9} r={5} fill="none" stroke={GOLD_LIGHT} strokeWidth={2} />
        {/* The page's corner, lifting ready to tear. */}
        <Path d="M80 112C96 110 108 100 113 80C106 88 98 88 92 88C92 98 90 106 80 112Z" fill="#DDE5F5" stroke={ink} strokeWidth={2.4} />
        <G transform={at(2, 101, -14, 1.35)}><Path d={HEART} fill="none" stroke={ink} strokeWidth={5.6} /><Path d={HEART} fill="none" stroke="#E9402F" strokeWidth={2.8} strokeLinecap="round" /></G>
      </G>
    ),
  }
}

/** Bamboo poles lashed at the corners. Bends, never breaks, always there. Turns golden at the top level. */
const bamboo = (n: number): Layers => {
  const ink = n === 3 ? '#5C3508' : '#1E4420'
  const [fill, light, dark] = n === 3 ? [GOLD, GOLD_LIGHT, GOLD_DARK] : ['#6CB544', '#B4E07F', '#458A2E']
  const pole = (turn: number, key: string) => (
    <G key={key} transform={`rotate(${turn} 50 50)`}>
      <Rect x={-27} y={-14} width={154} height={14} rx={5} fill={fill} stroke={ink} strokeWidth={2.6} />
      <Path d="M-23 -10.5H123" stroke={light} strokeWidth={2.6} /><Path d="M-23 -3.2H123" stroke={dark} strokeWidth={3} />
      {[16, 52, 86].map((x) => <G key={x}><Rect x={x - 2.5} y={-15.5} width={5} height={17} rx={2.2} fill={light} stroke={ink} strokeWidth={2} /></G>)}
    </G>
  )
  return {
    back: <Rect x={-7} y={-7} width={114} height={114} rx={4} fill={n === 3 ? '#FFF1C2' : '#E9DDAE'} stroke={ink} strokeWidth={2} />,
    front: (
      <G>
        <Path d={tile(0)} fill="none" stroke={ink} strokeWidth={2.4} />
        {[pole(90, 'r'), pole(270, 'l'), pole(0, 't'), pole(180, 'b')]}
        {[[-7, -7], [107, -7], [-7, 107], [107, 107]].map(([x, y]) => (
          <G key={`${x}${y}`} transform={at(x, y, 45)} strokeLinecap="round">
            <Path d="M-10 -5.5H10M-10 0H10M-10 5.5H10" stroke={ink} strokeWidth={7} /><Path d="M-10 -5.5H10M-10 0H10M-10 5.5H10" stroke={n === 3 ? '#E4402F' : '#F1D9A2'} strokeWidth={3.6} />
          </G>
        ))}
        <Leaf x={112} y={-12} turn={20} size={0.95} fill="#4DA83E" vein="#B4E07F" ink={ink} /><Leaf x={104} y={-15} turn={-48} fill="#63BC48" vein="#C9EE9C" ink={ink} />
        {n === 3 && <G><Leaf x={-10} y={112} turn={165} fill="#63BC48" vein="#C9EE9C" ink={ink} /><Leaf x={-6} y={116} turn={98} size={0.9} fill="#4DA83E" vein="#B4E07F" ink={ink} /><Leaf x={96} y={-13} turn={-100} size={0.8} fill="#4DA83E" vein="#B4E07F" ink={ink} /></G>}
      </G>
    ),
  }
}

/** The sun coming up behind you, over a bank of morning cloud. */
const sunrise = (n: number): Layers => {
  const ink = '#7A2A12', count = n === 3 ? 13 : 9
  return {
    back: (
      <G>
        {Array.from({ length: count }, (_, i) => {
          const a = Math.PI * (1 + i / (count - 1)), w = n === 3 ? 0.085 : 0.12, long = i % 2 ? 80 : 90
          // Square-ish corners stick out further, so rays there start and end further too.
          const k = 1 + 0.09 * Math.abs(Math.sin(2 * a))
          const p = (t: number, r: number) => `${(50 + Math.cos(t) * r * k).toFixed(1)} ${(46 + Math.sin(t) * r * k).toFixed(1)}`
          return <Path key={i} d={`M${p(a - w * 1.5, 50)}L${p(a - w * 0.35, long)}Q${p(a, long + 3)} ${p(a + w * 0.35, long)}L${p(a + w * 1.5, 50)}Z`} fill={i % 2 ? '#FF7A45' : n === 3 ? GOLD : '#FFB930'} stroke={ink} strokeWidth={2.6} strokeLinejoin="round" />
        })}
      </G>
    ),
    front: (
      <G>
        {n === 3 ? <Band out={9} fill={GOLD} light="#FFF0B0" dark="#F08A2B" ink={ink} /> : <Band out={9} fill="#FF9A3C" light="#FFD58A" dark="#EE6B32" ink={ink} />}
        <Puff ink={ink} fill="#FFFFFF" at={[[-14, 110, 10], [2, 102, 13], [20, 109, 12], [36, 114, 8], [66, 114, 8], [82, 109, 11], [99, 101, 14], [115, 110, 10]]} />
        <Path d="M-20 114H40M62 114H122" stroke="#FFD9C4" strokeWidth={5} strokeLinecap="round" />
        {n === 3 && [[-17, 74, 1.1], [116, 66, 1.25], [122, 86, 0.8]].map(([x, y, k]) => <G key={y} transform={at(x, y, 0, k)}><Path d="M-12 -5C-8 -10 -3 -8 0 -2C3 -8 8 -10 12 -5C7 -5 4 -1 0 5C-4 -1 -7 -5 -12 -5Z" fill="#FFFFFF" stroke={ink} strokeWidth={2.2} strokeLinejoin="round" /></G>)}
      </G>
    ),
  }
}

/** A late-night neon sign: glass tubes on a dark board, a moon, and the plug hanging down. */
const neon = (n: number): Layers => {
  const ink = '#0D0830', board = '#241A5E', pink = '#FF4D9D', blue = '#43E0FF', sun = '#FFD94A'
  const tube = (d: string, color: string, dash?: string) => (
    <G key={d.slice(0, 24) + color} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dash}>
      <Path d={d} stroke={color} strokeWidth={8} opacity={0.28} /><Path d={d} stroke={color} strokeWidth={3.6} /><Path d={d} stroke="#FFFFFF" strokeWidth={1.2} opacity={0.85} />
    </G>
  )
  const star = (x: number, y: number, size: number) => <G key={x} transform={at(x, y, 12, size)}><Circle r={15} fill={board} stroke={ink} strokeWidth={2.4} />{tube(STAR, sun)}</G>
  return {
    back: <G fill="none" strokeLinecap="round"><Path d="M66 112C66 126 80 120 82 130" stroke={ink} strokeWidth={6} /><Path d="M66 112C66 126 80 120 82 130" stroke="#9A8CF0" strokeWidth={3} /><Rect x={76} y={128} width={12} height={9} rx={2.5} fill="#9A8CF0" stroke={ink} strokeWidth={2.2} /><Path d="M79 137V141M85 137V141" stroke="#9A8CF0" strokeWidth={2.4} /></G>,
    front: (
      <G>
        <Path d={tile(15) + tile(-1)} fillRule="evenodd" fill={board} /><Path d={tile(15)} fill="none" stroke={ink} strokeWidth={2.8} /><Path d={tile(-1)} fill="none" stroke={ink} strokeWidth={2.2} />
        <Path d={part(12.6, 0.68, 1.02)} fill="none" stroke="#5546B0" strokeWidth={1.8} strokeLinecap="round" />
        {tube(part(8, 0.02, 0.85), pink)}
        {n === 3 && tube(part(2.6, 0.08, 0.8), blue)}
        <Circle cx={3} cy={3} r={24} fill={board} stroke={ink} strokeWidth={2.8} />
        <G transform={at(3, 3, -18)}>{tube('M6 -16A17 17 0 1 0 15 9A14 14 0 0 1 6 -16Z', sun)}</G>
        {star(103, 101, n === 3 ? 1.05 : 0.85)}
        {n === 3 && star(-8, 88, 0.62)}
      </G>
    ),
  }
}

/** Two speech bubbles wrapped round each other: Ă on one side, A on the other. */
const bubbles = (n: number): Layers => {
  const ink = '#152150', red = ['#F2402F', '#FF8C7D', '#C42A1C'], blue = ['#2F6BFF', '#8DB0FF', '#1D4BC4'], word = n === 3 ? GOLD_LIGHT : '#FFFFFF'
  const bubble = (x: number, y: number, [fill, light]: string[], flip: number, breve: boolean) => (
    <G transform={`translate(${x} ${y})`}>
      <G transform={`scale(${flip} ${flip})`}><Path d="M-13 -17H13A9 9 0 0 1 22 -8V8A9 9 0 0 1 13 17H2L-14 27L-11 17H-13A9 9 0 0 1 -22 8V-8A9 9 0 0 1 -13 -17Z" fill={fill} stroke={ink} strokeWidth={2.8} strokeLinejoin="round" /></G>
      <Path d="M-17 -5A7 7 0 0 1 -10 -12.5H-2" fill="none" stroke={light} strokeWidth={2.6} strokeLinecap="round" />
      <Path d={`M-8 11L0 -7L8 11M-5 5H5${breve ? 'M-5 -13.5Q0 -8.5 5 -13.5' : ''}`} fill="none" stroke={word} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
    </G>
  )
  return {
    front: (
      <G fill="none">
        <Path d={tile(6.5)} stroke={ink} strokeWidth={17} />
        <Path d={part(6.5, 0.625, 1.125)} stroke={red[0]} strokeWidth={11.8} /><Path d={part(6.5, 0.125, 0.625)} stroke={blue[0]} strokeWidth={11.8} />
        <Path d={part(9.2, 0.68, 1.06)} stroke={red[1]} strokeWidth={2.6} strokeLinecap="round" /><Path d={part(10, 0.3, 0.57)} stroke={blue[2]} strokeWidth={3.6} strokeLinecap="round" />
        {[0.72, 0.76, 0.8, 0.22, 0.26, 0.3].map((s) => { const p = walk(5.5, s); return <Circle key={s} cx={p.x} cy={p.y} r={2.3} fill={word} /> })}
        {bubble(103, -2, blue, 1, false)}{bubble(-2, 100, red, 1, true)}
        {n === 3 && <G><G transform={at(-3, -3, -12, 1.2)}><Path d={STAR} fill={GOLD} stroke={ink} strokeWidth={2.2} strokeLinejoin="round" /></G><G transform={at(104, 102, 10, 1.3)}><Path d={HEART} fill={GOLD} stroke={ink} strokeWidth={2.1} strokeLinejoin="round" /></G></G>}
      </G>
    ),
  }
}

/** Festival lanterns strung over the table, one more for every guest who squeezed in. */
const lanterns = (n: number): Layers => {
  const ink = '#4B1230', paint = [['#F2402F', '#B5261A'], ['#FFC21A', '#D9921A'], ['#2F9BFF', '#1C6CC4'], ['#FF6FAE', '#CC3F80'], ['#2DBE7C', '#17865A']]
  const hung = n === 3 ? [[-14, -9, 0], [16, -20, 1], [50, -23, 3], [84, -20, 2], [114, -9, 4]] : [[4, -16, 0], [50, -23, 1], [96, -16, 2]]
  const low = n === 3 ? [[-19, 40, 2], [119, 40, 0], [-17, 78, 3], [117, 78, 1]] : []
  return {
    back: (
      <G>
        <Path d={n === 3 ? 'M-34 -30Q50 -46 134 -30' : 'M-24 -30Q50 -46 124 -30'} fill="none" stroke={ink} strokeWidth={2.4} />
        {hung.map(([x, y, i]) => <G key={x}><Line x1={x} y1={-37} x2={x} y2={y - 10} stroke={ink} strokeWidth={2.2} /><Lantern x={x} y={y} size={1.08} fill={paint[i][0]} dark={paint[i][1]} ink={ink} /></G>)}
      </G>
    ),
    front: (
      <G>
        {n === 3 ? <Band out={8} fill={GOLD} light={GOLD_LIGHT} dark={GOLD_DARK} ink={ink} /> : <Band out={8} fill="#A8324A" light="#E67A8C" dark="#7D1F35" ink={ink} />}
        {around(20, 3.6, (p, i) => <Circle key={i} cx={p.x} cy={p.y} r={1.9} fill={n === 3 ? '#FFFFFF' : GOLD} />)}
        {low.map(([x, y, i]) => <G key={`${x}${y}`}><Line x1={x} y1={y - 22} x2={x} y2={y - 10} stroke={ink} strokeWidth={2.2} /><Lantern x={x} y={y} size={0.95} fill={paint[i][0]} dark={paint[i][1]} ink={ink} /></G>)}
      </G>
    ),
  }
}

/** Stickers people gave you, stuck round a paper doily. */
const doily = (n: number): Layers => {
  const ink = '#3A2A5E'
  const stuck = (x: number, y: number, turn: number, size: number, d: string, fill: string, face?: boolean) => (
    <G key={`${x}${y}`} transform={at(x, y, turn, size)} strokeLinejoin="round">
      <Path d={d} fill={ink} stroke={ink} strokeWidth={9 / 1.2} /><Path d={d} fill="#FFFFFF" stroke="#FFFFFF" strokeWidth={4.8} /><Path d={d} fill={fill} />
      {face && <G><Circle cx={-3} cy={-1} r={1.3} fill={ink} /><Circle cx={3} cy={-1} r={1.3} fill={ink} /><Path d="M-2.6 2Q0 4.6 2.6 2" fill="none" stroke={ink} strokeWidth={1.4} strokeLinecap="round" /></G>}
    </G>
  )
  const FLOWER = 'M0 -10A5 5 0 0 1 7 -5A5 5 0 0 1 7 5A5 5 0 0 1 0 10A5 5 0 0 1 -7 5A5 5 0 0 1 -7 -5A5 5 0 0 1 0 -10Z'
  return {
    front: (
      <G>
        {around(32, 11, (p, i) => <Circle key={i} cx={p.x} cy={p.y} r={6.9} fill={ink} />)}
        {around(32, 11, (p, i) => <Circle key={i} cx={p.x} cy={p.y} r={4.6} fill={n === 3 ? GOLD_LIGHT : '#FFFFFF'} />)}
        <Path d={tile(11) + tile(-1)} fillRule="evenodd" fill={n === 3 ? GOLD_LIGHT : '#FFFFFF'} />
        <Path d={tile(4.6)} fill="none" stroke={n === 3 ? '#FFFFFF' : '#FFC2DB'} strokeWidth={6} /><Path d={tile(-1)} fill="none" stroke={ink} strokeWidth={2.2} />
        {around(32, 11, (p, i) => <Circle key={i} cx={p.x} cy={p.y} r={1.7} fill={n === 3 ? GOLD_DARK : '#F58DB6'} />)}
        {stuck(100, 2, 14, 1.35, HEART, '#FF4F7B')}
        {stuck(1, 98, -12, 1.35, STAR, '#FFC21A', true)}
        {n === 3 && [stuck(102, 98, 10, 1.25, FLOWER, '#7C6BFF', true), stuck(-1, 3, -10, 1.2, FLOWER, '#35C58B', true), stuck(50, 111, 4, 1, HEART, '#2F9BFF')]}
      </G>
    ),
  }
}

/** An airmail envelope, sealed with wax: come back and eat with us. */
const airmail = (n: number): Layers => {
  const ink = '#25305E', wax = n === 3 ? [GOLD, GOLD_LIGHT, GOLD_DARK] : ['#D42E40', '#FF8A93', '#9E1B2C']
  return {
    back: n === 3 ? <G>{[1, -1].map((f) => <G key={f} transform={`translate(${50 + f * 58} 100) scale(${f} 1)`}><Path d="M-4 10C10 14 26 8 32 -12C24 -8 22 -10 26 -20C16 -14 12 -18 14 -28C2 -22 -6 -10 -4 10Z" fill="#FFFFFF" stroke={ink} strokeWidth={2.6} strokeLinejoin="round" /><Path d="M4 4C12 4 19 0 23 -7M3 -4C8 -5 13 -9 15 -14" fill="none" stroke="#C6D0E8" strokeWidth={2.4} strokeLinecap="round" /></G>)}</G> : undefined,
    front: (
      <G>
        <Path d={tile(14) + tile(-1)} fillRule="evenodd" fill="#FFFDF6" />
        {around(26, 0, (_, i) => { const a = walk(1.4, i / 26), b = walk(12.6, i / 26 + 0.014); return <Path key={i} d={`M${a.x} ${a.y}L${b.x} ${b.y}`} stroke={i % 2 ? '#2F6BFF' : '#F2402F'} strokeWidth={6.8} /> })}
        <Path d={part(11.8, 0.68, 1.04)} fill="none" stroke="#FFFFFF" strokeWidth={2.4} strokeLinecap="round" opacity={0.75} />
        <Path d={tile(14)} fill="none" stroke={ink} strokeWidth={2.8} /><Path d={tile(-1)} fill="none" stroke={ink} strokeWidth={2.2} />
        {n >= 2 && (
          <G transform={at(100, 0, 12)}>
            <Rect x={-16} y={-19} width={32} height={38} rx={2.5} fill="#FFFFFF" stroke={ink} strokeWidth={2.6} strokeDasharray="4.2 1.6" /><Rect x={-11.5} y={-14.5} width={23} height={29} fill="#8FD3C1" />
            {/* A little red stool, the only stamp that would do. */}
            <Path d="M-7 -5H7L9 10H5L4 0H-4L-5 10H-9Z" fill="#F2402F" stroke={ink} strokeWidth={1.8} strokeLinejoin="round" />
          </G>
        )}
        <Puff ink={ink} fill={wax[0]} at={[[50, 109, 14], [39, 104, 6], [61, 103, 6], [42, 118, 6], [59, 118, 6], [50, 97, 6]]} />
        <Circle cx={50} cy={109} r={11} fill="none" stroke={wax[2]} strokeWidth={2} /><G transform={at(50, 109.5, 0, 0.72)}><Path d={HEART} fill={wax[1]} /></G>
      </G>
    ),
  }
}

/** A glass of chè tipped over the top: coconut cream running down, jelly and a cherry. */
const dessert = (key: string): Layers => {
  const ink = '#6A1F52'
  const cream = 'M-13 14C-13 -8 2 -17 22 -17H78C98 -17 113 -8 113 14V38A6 6 0 0 1 101 38V20A5 5 0 0 0 91 20V22A6 6 0 0 1 79 22V8A7 5 0 0 0 65 8V12A6 6 0 0 1 53 12V6A6 4 0 0 0 41 6V17A6 6 0 0 1 29 17V11A5 5 0 0 0 19 11V28A6 6 0 0 1 7 28V26A4 4 0 0 0 -1 26V50A6 6 0 0 1 -13 50Z'
  const cube = (x: number, y: number, turn: number, fill: string, light: string) => <G key={x} transform={at(x, y, turn)}><Rect x={-8} y={-8} width={16} height={16} rx={3.5} fill={fill} stroke={ink} strokeWidth={2.4} /><Path d="M-4 3V-4H3" fill="none" stroke={light} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" /></G>
  return {
    back: <G>{cube(24, -21, -16, '#3FB56B', '#A5EBB9')}{cube(42, -25, 14, '#8B5CF0', '#CDB8FF')}<Path d="M88 -8L112 -36" stroke={ink} strokeWidth={10} strokeLinecap="round" /><Path d="M88 -8L112 -36" stroke="#FFD94A" strokeWidth={5.6} strokeLinecap="round" /></G>,
    front: (
      <G>
        <Band out={11} fill="#FF9CCB" light="#FFD3E8" dark="#E765A4" ink={ink} />
        {around(22, 5.4, (p, i) => (p.y > 62 ? <Circle key={i} cx={p.x} cy={p.y} r={4.4} fill={['#C2263A', '#FFD94A', '#3FB56B', '#FFFFFF'][i % 4]} stroke={ink} strokeWidth={1.8} /> : null))}
        <Defs><ClipPath id={`cream${key}`}><Path d={cream} /></ClipPath></Defs>
        <Path d={cream} fill="#FFF9EE" stroke={ink} strokeWidth={2.8} strokeLinejoin="round" />
        <G clipPath={`url(#cream${key})`}><Path d={cream} transform="translate(0 -5)" fill="none" stroke="#F1DCC8" strokeWidth={4.6} /><Path d={cream} fill="none" stroke={ink} strokeWidth={2.8} /></G>
        <Path d="M-5 10C-4 -2 6 -9 20 -10H34" fill="none" stroke="#FFFFFF" strokeWidth={4} strokeLinecap="round" />
        {[[8, 2, 30, '#FF5E9C'], [30, -4, -40, '#35B8C6'], [50, -6, 20, '#FFC21A'], [84, -3, 60, '#FF5E9C'], [98, 6, -20, '#35B8C6'], [107, 24, 80, '#FFC21A'], [-7, 28, 100, '#8B5CF0']].map(([x, y, turn, fill]) => <Rect key={`${x}`} x={-3.6} y={-1.4} width={7.2} height={2.8} rx={1.4} fill={fill as string} transform={at(x as number, y as number, turn as number)} />)}
        <Path d="M66 -27C67 -34 72 -38 79 -38" fill="none" stroke={ink} strokeWidth={3} strokeLinecap="round" /><Circle cx={65} cy={-20} r={9.6} fill="#E5243B" stroke={ink} strokeWidth={2.6} /><Circle cx={61.5} cy={-23.5} r={2.6} fill="#FFB0B8" />
      </G>
    ),
  }
}

/** Sitting in a bowl of phở as the sun comes up. */
const bowl = (): Layers => {
  const ink = '#1D2A5C', blue = '#2C5FD0'
  return {
    back: (
      <G>
        <Circle cx={50} cy={14} r={50} fill="#FFB43A" stroke="#B4501C" strokeWidth={2.8} /><Circle cx={50} cy={14} r={42} fill="#FFD166" />
        <Stick from={[92, 90]} to={[128, -14]} fill="#B8402C" light={GOLD} ink={ink} /><Stick from={[82, 90]} to={[114, -22]} fill="#CF5138" light={GOLD} ink={ink} />
      </G>
    ),
    front: (
      <G strokeLinejoin="round" strokeLinecap="round">
        <Path d={tile(0)} fill="none" stroke={ink} strokeWidth={2.6} />
        {/* What's piled along the rim. */}
        <Path d="M4 82C10 72 16 78 22 73C28 79 36 72 42 78C48 73 54 77 58 82Z" fill="#F7E3B2" stroke={ink} strokeWidth={2.2} /><Path d="M12 80C16 76 20 79 24 76M32 80C36 76 40 78 44 80" fill="none" stroke="#D9B871" strokeWidth={1.8} />
        <Leaf x={4} y={82} turn={-150} size={1.05} fill="#3FA64A" vein="#A6E08C" ink={ink} /><Leaf x={6} y={82} turn={-100} size={0.9} fill="#5BBF4F" vein="#C1EE9F" ink={ink} />
        <G transform={at(74, 77)}><Circle r={7} fill="#E5342B" stroke={ink} strokeWidth={2.2} /><Circle r={3} fill="#FFD9A8" /></G><G transform={at(88, 78)}><Circle r={5.6} fill="#FFFFFF" stroke={ink} strokeWidth={2} /><Circle r={2.4} fill="#8FD36B" /></G>
        <Path d="M-20 86C-19 112 2 126 28 127H72C98 126 119 112 120 86Z" fill="#FFFFFF" stroke={ink} strokeWidth={2.8} />
        <Path d="M-8 108C4 121 20 124.5 34 124.5H72C90 124 106 116 113 104C104 113 88 117 70 117H34C16 117 0 114 -8 108Z" fill="#D3DDF1" />
        <Path d="M34 128H66L63 135H37Z" fill="#E6ECF8" stroke={ink} strokeWidth={2.6} />
        <Rect x={-25} y={80} width={150} height={10} rx={5} fill="#FFFFFF" stroke={ink} strokeWidth={2.8} /><Path d="M-19 85H119" stroke={blue} strokeWidth={3} />
        {/* Clouds, the way they're brushed on a Bát Tràng bowl. */}
        <Path d="M4 102C4 96 12 95 13 100C14 104 8 105 8 101M13 101C16 95 25 96 25 102H34M50 96C44 96 43 104 49 105C54 105 54 99 50 100M41 110H59M96 102C96 96 88 95 87 100C86 104 92 105 92 101M87 101C84 95 75 96 75 102H66" fill="none" stroke={blue} strokeWidth={2.6} />
      </G>
    ),
  }
}

/** A snail with your tile for a shell, off to the next ốc place. */
const snail = (): Layers => {
  const ink = '#4A2E12', body = '#C9D67E', shade = '#9DB04E'
  return {
    back: (
      <G strokeLinecap="round">
        {[[113, 84, 108, 56], [124, 84, 131, 58]].map(([x1, y1, x2, y2]) => <G key={x1}><Line x1={x1} y1={y1} x2={x2} y2={y2} stroke={ink} strokeWidth={8.4} /><Line x1={x1} y1={y1} x2={x2} y2={y2} stroke={body} strokeWidth={4} /></G>)}
      </G>
    ),
    front: (
      <G strokeLinecap="round" strokeLinejoin="round">
        <Path d="M-36 126C-24 112 -4 106 14 106H92C102 106 104 96 105 88C107 76 122 73 130 82C140 95 132 126 106 126Z" fill={body} stroke={ink} strokeWidth={2.8} />
        <Path d="M-27 123C-14 118 0 117 14 117H98C110 117 122 114 127 102C126 118 116 123.5 106 123.5H-27Z" fill={shade} />
        <Band out={14} fill="#E39A3B" light="#FFD58A" dark="#B86A1E" ink={ink} />
        {around(20, 0, (_, i) => { const a = walk(0.8, i / 20), m = walk(7, i / 20 + 0.018), b = walk(12.4, i / 20 + 0.022); return <Path key={i} d={`M${a.x} ${a.y}Q${m.x} ${m.y} ${b.x} ${b.y}`} fill="none" stroke="#A85B18" strokeWidth={2.8} /> })}
        {/* The shell's own curl, where it starts. */}
        <Circle cx={0} cy={2} r={19} fill="#E39A3B" stroke={ink} strokeWidth={2.8} /><Path d="M0 2C4 -2 -3 -8 -8 -3C-14 4 -5 14 4 12C15 9 15 -8 3 -12" fill="none" stroke="#8A4A12" strokeWidth={3.4} /><Path d="M-13 -5C-11 -10 -7 -13 -2 -14" fill="none" stroke="#FFE3A8" strokeWidth={2.6} />
        <Circle cx={108} cy={54} r={6} fill="#FFFFFF" stroke={ink} strokeWidth={2.4} /><Circle cx={131} cy={56} r={6} fill="#FFFFFF" stroke={ink} strokeWidth={2.4} /><Circle cx={109.5} cy={54} r={2.6} fill={ink} /><Circle cx={132.5} cy={56} r={2.6} fill={ink} />
        <Path d="M117 97Q122 101.5 127 96" fill="none" stroke={ink} strokeWidth={2.6} /><Circle cx={113.5} cy={95} r={2.6} fill="#F59A7B" />
        <Leaf x={-14} y={112} turn={-150} size={0.9} fill="#4DA83E" vein="#B4E07F" ink={ink} />
      </G>
    ),
  }
}

const draw: Record<BadgeId, (tier: number, key: string) => Layers> = {
  dishes: plate, areas: market, cities: road, people: stools, friends: bracelet, host: stall, weekly: calendar, reliable: bamboo,
  early: sunrise, night: neon, swap: bubbles, big: lanterns, stickers: doily, again: airmail, sweet: (_, key) => dessert(key), dawn: bowl, snails: snail,
}
/** A frame's two layers. `key` keeps shapes that clip apart when several are on one page. */
export const frameArt = (id: BadgeId, tier: number, key: string) => draw[id](tier, key)
