import { Fragment } from 'react'
import { Circle, Ellipse, G, Path, Rect } from 'react-native-svg'
import { INK, LEAF, Lines, box } from './badgeArt'
import { scheme } from './theme'
import { wardStickers } from './wardArt'

/** What's on the skyline, what runs along behind the table, the ground, what hangs overhead and the kind of sign: a ward is a mix of these. */
type Far = 'wall' | 'towers' | 'houses' | 'palms' | 'trees' | 'hills' | 'clouds'
type Band = 'wall' | 'shutters' | 'stalls' | 'brick' | 'canal' | 'sea' | 'hedge' | 'shops' | 'arches' | 'crossing' | 'fence'
type Ground = 'slabs' | 'checks' | 'flowers' | 'sand' | 'deck' | 'grass' | 'rails'
type Hang = 'bulbs' | 'lanterns' | 'flags' | 'clothes' | 'garland' | 'hats' | 'fish'
export type SignKind = 'red' | 'wood' | 'chalk' | 'enamel' | 'pink' | 'mint' | 'yellow'
/** The postcard thing itself: how big, and how far its foot is above the pavement. */
type Mark = { size: number; up?: number }
export type Ward = { far: Far; band: Band; ground: Ground; hang: Hang; sign: SignKind; mark?: Mark }

const plain: Ward = { far: 'wall', band: 'wall', ground: 'slabs', hang: 'bulbs', sign: 'red' }
const river: Ward = { far: 'palms', band: 'canal', ground: 'deck', hang: 'bulbs', sign: 'wood' }
const alley: Ward = { far: 'houses', band: 'shops', ground: 'slabs', hang: 'bulbs', sign: 'yellow' }
const lakeside: Ward = { far: 'clouds', band: 'canal', ground: 'checks', hang: 'flags', sign: 'mint', mark: { size: 1.35 } }
const landmark: Ward = { far: 'towers', band: 'hedge', ground: 'slabs', hang: 'flags', sign: 'enamel', mark: { size: 1.75 } }

const wards: Record<string, Ward> = {
  // Sài Gòn.
  'Sài Gòn': { far: 'trees', band: 'hedge', ground: 'checks', hang: 'bulbs', sign: 'red', mark: { size: 1.6 } },
  'Bến Thành': { far: 'clouds', band: 'stalls', ground: 'checks', hang: 'flags', sign: 'red', mark: { size: 1.7 } },
  'Xuân Hòa': { far: 'trees', band: 'canal', ground: 'slabs', hang: 'bulbs', sign: 'mint', mark: { size: 1.6 } },
  'An Đông': { far: 'houses', band: 'shutters', ground: 'checks', hang: 'clothes', sign: 'yellow' },
  'An Khánh': river,
  'Chợ Lớn': { far: 'houses', band: 'shops', ground: 'flowers', hang: 'lanterns', sign: 'red' },
  'Cầu Ông Lãnh': { far: 'towers', band: 'canal', ground: 'slabs', hang: 'hats', sign: 'wood', mark: { size: 1.25, up: 66 } },
  'Hòa Hưng': alley,
  'Tân Định': { far: 'clouds', band: 'arches', ground: 'flowers', hang: 'flags', sign: 'pink', mark: { size: 1.75 } },
  'Tân Hưng': { far: 'clouds', band: 'hedge', ground: 'grass', hang: 'bulbs', sign: 'mint', mark: { size: 1.7 } },
  'Chợ Quán': { far: 'trees', band: 'brick', ground: 'slabs', hang: 'garland', sign: 'chalk', mark: { size: 1.1 } },
  'Thạnh Mỹ Tây': landmark,
  'Tân Sơn Hòa': { far: 'houses', band: 'fence', ground: 'slabs', hang: 'flags', sign: 'chalk', mark: { size: 1.1, up: 176 } },
  'Nhiêu Lộc': { far: 'trees', band: 'canal', ground: 'flowers', hang: 'fish', sign: 'enamel', mark: { size: 1.1, up: 74 } },
  'Cầu Kiệu': { far: 'trees', band: 'hedge', ground: 'flowers', hang: 'garland', sign: 'pink' },
  'Phú Nhuận': { far: 'houses', band: 'crossing', ground: 'rails', hang: 'bulbs', sign: 'yellow', mark: { size: 1.35, up: 50 } },
  // Hà Nội.
  'Hoàn Kiếm': { ...lakeside, far: 'trees', ground: 'slabs', hang: 'lanterns', sign: 'red', mark: { size: 1.1, up: 76 } },
  'Ba Đình': { ...lakeside, hang: 'garland', sign: 'pink', mark: { size: 1.2 } },
  'Tây Hồ': { ...lakeside, ground: 'deck', hang: 'fish', sign: 'wood' },
  'Đống Đa': { far: 'trees', band: 'brick', ground: 'checks', hang: 'lanterns', sign: 'wood', mark: { size: 1.7 } },
  'Cầu Giấy': { far: 'towers', band: 'hedge', ground: 'grass', hang: 'bulbs', sign: 'mint', mark: { size: 1.6 } },
  'Hai Bà Trưng': { far: 'houses', band: 'shutters', ground: 'flowers', hang: 'garland', sign: 'yellow', mark: { size: 1.6 } },
  'Thanh Xuân': { far: 'towers', band: 'fence', ground: 'slabs', hang: 'clothes', sign: 'enamel', mark: { size: 1.3 } },
  'Mỹ Đình': { far: 'clouds', band: 'hedge', ground: 'grass', hang: 'flags', sign: 'chalk', mark: { size: 1.6 } },
  // Đà Nẵng.
  'Hải Châu': { far: 'towers', band: 'canal', ground: 'slabs', hang: 'flags', sign: 'yellow', mark: { size: 1.4 } },
  'An Thượng': { far: 'palms', band: 'sea', ground: 'sand', hang: 'flags', sign: 'enamel', mark: { size: 1.3, up: 60 } },
  'Mỹ An': { far: 'palms', band: 'sea', ground: 'sand', hang: 'hats', sign: 'red', mark: { size: 1.5, up: 40 } },
  'Sơn Trà': { far: 'hills', band: 'hedge', ground: 'sand', hang: 'garland', sign: 'mint', mark: { size: 1 } },
  'Thanh Khê': { far: 'hills', band: 'sea', ground: 'deck', hang: 'fish', sign: 'wood', mark: { size: 1.2, up: 56 } },
  // From before the wards.
  'Thảo Điền': river, 'Gò Vấp': alley, 'Bình Thạnh': landmark, 'Phú Mỹ Hưng': { ...landmark, ground: 'grass' }, 'Thủ Đức': plain,
}
export const wardOf = (area: string) => wards[area] ?? plain

const day: Record<Ground, [fill: string, joint: string]> = { slabs: ['#E4D9CB', '#C6B7A5'], checks: ['#F1E6D6', '#D8B7A2'], flowers: ['#E4EAE3', '#9DBBB2'], sand: ['#F7E1AE', '#DDBB7A'], deck: ['#E5C196', '#BE9263'], grass: ['#D3E6AE', '#9FC277'], rails: ['#DDD3CB', '#B3A498'] }
const night: Record<Ground, [fill: string, joint: string]> = { slabs: ['#39405E', '#2B314B'], checks: ['#3D3F5E', '#2C2E4A'], flowers: ['#33475A', '#263647'], sand: ['#4B4763', '#38354F'], deck: ['#4A3F55', '#352D42'], grass: ['#2E4A4C', '#21383C'], rails: ['#3E4058', '#2A2C42'] }
/** The ground's colour in a ward, for a page that carries on along it. */
export const pavement = (area: string) => (scheme === 'dark' ? night : day)[wardOf(area).ground][0]

const many = (n: number) => Array.from({ length: Math.max(0, Math.ceil(n)) }, (_, i) => i)
/** Thin outlines, so what's behind stays behind. */
const edge = { stroke: INK, strokeWidth: 2, strokeLinejoin: 'round' as const }

/** The skyline: white and ink over the wall's own paint, so it suits day and night. */
function Skyline({ kind, w }: { kind: Far; w: number }) {
  if (kind === 'wall') return <Path d={`M${w - 44} -112Q${w - 36} -120 ${w - 24} -114Q${w - 18} -104 ${w - 32} -102Z`} fill="#FFFFFF" opacity={0.4} />
  if (kind === 'clouds') return <G fill="#FFFFFF" opacity={0.5}>{[[0.1, -168, 1], [0.52, -206, 0.8], [0.9, -132, 1.1]].map(([x, y, k]) => <Path key={x} transform={`translate(${x * w} ${y}) scale(${k})`} d="M-34 10Q-44 10 -42 0Q-38 -8 -28 -6Q-22 -20 -6 -16Q4 -26 16 -14Q32 -16 34 -2Q42 10 28 10Z" />)}</G>
  if (kind === 'towers')
    return (
      <G>
        <G fill={INK} opacity={0.13}>{many(w / 62).map((i) => <Rect key={i} x={i * 62 - 8} y={-150 - ((i * 37) % 60)} width={40 + ((i * 13) % 14)} height={220} rx={3} />)}</G>
        <G fill="#FFFFFF" opacity={0.42}>{many(w / 62).flatMap((i) => many(8).map((j) => <Rect key={`${i}-${j}`} x={i * 62 + (j % 2) * 15} y={-138 - ((i * 37) % 60) + Math.floor(j / 2) * 15} width={8} height={7} rx={1} />))}</G>
      </G>
    )
  if (kind === 'houses')
    // Tube houses, shoulder to shoulder, each a floor taller or shorter than the next.
    return <G>{many(w / 58 + 1).map((i) => {
      const x = i * 58 - 12, h = 158 + ((i * 41) % 52)
      return (
        <G key={i}>
          <Path d={box(x, -h, 56, h, 2)} fill={i % 2 ? '#FFFFFF' : INK} opacity={i % 2 ? 0.34 : 0.1} />
          <G opacity={0.4}>
            <Path d={`M${x} ${-h}H${x + 56}`} stroke={INK} strokeWidth={3} />
            {[0, 1].map((r) => <Fragment key={r}><Rect x={x + 9} y={-h + 13 + r * 44} width={15} height={21} rx={i % 3 ? 1 : 7} fill={INK} /><Rect x={x + 32} y={-h + 13 + r * 44} width={15} height={21} rx={i % 3 ? 1 : 7} fill={INK} /><Path d={`M${x + 4} ${-h + 38 + r * 44}H${x + 52}`} stroke="#FFFFFF" strokeWidth={4} /></Fragment>)}
            {i % 3 === 1 && <Path d={`M${x + 28} ${-h}V${-h - 17}M${x + 19} ${-h - 15}H${x + 37}M${x + 22} ${-h - 9}H${x + 34}`} stroke={INK} strokeWidth={2.4} />}
          </G>
        </G>
      )
    })}</G>
  if (kind === 'palms')
    return <G>{[[0.05, 178], [0.94, 214]].map(([x, h]) => (
      <G key={x} transform={`translate(${x * w} 0)`}>
        <Path d={`M-5 0Q4 ${-h / 2} -3 ${-h}H4Q12 ${-h / 2} 6 0Z`} fill="#A8743F" {...edge} />
        {[-172, -138, -100, -62, -22, 10].map((a) => <Path key={a} d={LEAF} fill="#3FA65A" stroke={INK} strokeWidth={1.1} transform={`translate(0 ${-h}) rotate(${a}) scale(2.3)`} />)}
        <Circle cx={-4} cy={-h + 5} r={5} fill="#8A5A2B" {...edge} /><Circle cx={6} cy={-h + 6} r={5} fill="#8A5A2B" {...edge} />
      </G>
    ))}</G>
  if (kind === 'hills') return <G><Path d={`M-10 0V-128Q${w * 0.16} -196 ${w * 0.36} -140Q${w * 0.56} -90 ${w * 0.74} -152Q${w * 0.88} -190 ${w + 10} -146V0Z`} fill="#2E9B57" opacity={0.4} /><Path d={`M-10 0V-96Q${w * 0.3} -150 ${w * 0.55} -104T${w + 10} -112V0Z`} fill="#2E9B57" opacity={0.5} /></G>
  // Tall street trees, their trunks painted white at the foot.
  return <G>{[[0.03, 196, 1.1], [0.36, 168, 0.8], [0.68, 200, 0.95], [1, 180, 1.1]].map(([x, h, k]) => (
    <G key={x} transform={`translate(${x * w} 0)`}>
      <Path d={`M-6 0L-4 ${-h + 24}H4L6 0Z`} fill="#8A5A35" opacity={0.75} />
      <Path transform={`translate(0 ${-h}) scale(${k})`} d="M-40 26Q-58 12 -44 -4Q-46 -26 -22 -26Q-8 -46 12 -32Q38 -36 40 -10Q58 6 40 24Q20 38 0 28Q-20 40 -40 26Z" fill="#3FA65A" opacity={0.62} />
    </G>
  ))}</G>
}

/** What runs along behind the table, from the pavement up to about 88. */
function Along({ kind, w, dark }: { kind: Band; w: number; dark: boolean }) {
  if (kind === 'shutters')
    return <G>{many(w / 118 + 1).map((i) => <G key={i}><Path d={box(i * 118 - 14, -96, 110, 98, 2)} fill={['#8FB9D9', '#F2B6A0', '#9CCFB4', '#F0D08A'][i % 4]} {...edge} />{many(9).map((j) => <Path key={j} d={`M${i * 118 - 12} ${-84 + j * 9}H${i * 118 + 94}`} stroke={INK} strokeWidth={1.6} opacity={0.26} />)}<Path d={box(i * 118 + 32, -14, 18, 6, 2)} fill={INK} /></G>)}</G>
  if (kind === 'stalls')
    return (
      <G>
        <Rect y={-74} width={w} height={74} fill="#7A3E22" /><Rect y={-34} width={w} height={34} fill="#C98A4E" /><Path d={`M0 -34H${w}`} stroke={INK} strokeWidth={2.4} />
        {many(w / 20 + 1).map((i) => <Circle key={i} cx={i * 20 + 4} cy={-39} r={8.5} fill={['#FF8A2B', '#5BB04A', '#F2402F', '#FFC21A'][Math.floor(i / 3) % 4]} {...edge} />)}
        <Path d={`M0 -36H${w}V-26H0Z`} fill="#E3A573" {...edge} />{many(w / 58 + 1).map((i) => <Path key={i} d={`M${i * 58 + 24} -26V0`} stroke={INK} strokeWidth={2} opacity={0.4} />)}
        {many(w / 26 + 1).map((i) => <Path key={i} d={`M${i * 26} -104H${i * 26 + 26}V-74A13 11 0 0 1 ${i * 26} -74Z`} fill={i % 2 ? '#FFF9E8' : '#F2402F'} {...edge} />)}
      </G>
    )
  if (kind === 'brick') return <G><Rect y={-88} width={w} height={88} fill="#D9714E" />{many(6).flatMap((r) => many(w / 34 + 1).map((i) => <Path key={`${r}-${i}`} d={box(i * 34 - (r % 2) * 17 + 1.5, -78 + r * 13 + 1.5, 31, 10, 1)} fill={(i + r * 2) % 5 ? '#C85F3E' : '#E88C68'} />))}<Path d={`M0 -90H${w}V-79H0Z`} fill="#F7E3C4" {...edge} /></G>
  if (kind === 'canal')
    return (
      <G>
        <Rect y={-92} width={w} height={92} fill="#58BDEB" /><Path d={many(w / 60 + 1).map((i) => `M${i * 60 + 6} ${-80 + (i % 3) * 8}h20M${i * 60 + 34} ${-56 + (i % 2) * 8}h16`).join('')} stroke="#D6F2FF" strokeWidth={3} strokeLinecap="round" />
        {/* The white concrete railing every canal and lake has. */}
        {many(w / 26 + 1).map((i) => <Path key={i} d={`M${i * 26 + 4} -36Q${i * 26 - 1} -22 ${i * 26 + 4} -8H${i * 26 + 13}Q${i * 26 + 18} -22 ${i * 26 + 13} -36Z`} fill="#FFFDF5" {...edge} />)}
        <Path d={`M-4 -45H${w + 4}V-35H-4ZM-4 -9H${w + 4}V2H-4Z`} fill="#FFFDF5" {...edge} />
      </G>
    )
  if (kind === 'sea') return <G><Rect y={-92} width={w} height={92} fill="#3FAFE6" /><Path d={`M0 -92H${w}`} stroke="#D6F2FF" strokeWidth={3} /><Path d={many(w / 70 + 1).map((i) => `M${i * 70 + 10} -74q10 -8 20 0t20 0M${i * 70 - 16} -52q10 -8 20 0t20 0`).join('')} fill="none" stroke="#BFEAFF" strokeWidth={3} strokeLinecap="round" /><Path d={`M0 2V-22${many(w / 40 + 1).map(() => 'q10 -12 20 0t20 0').join('')}V2Z`} fill="#8FD9F7" /><Path d={`M0 2V-8${many(w / 40 + 1).map(() => 'q10 -9 20 0t20 0').join('')}V2Z`} fill="#FFFFFF" /></G>
  if (kind === 'hedge')
    return (
      <G>
        <Path d={`M-6 2V-58${many(w / 44 + 1).map(() => 'q4 -24 22 -20q20 -4 22 20').join('')}V2Z`} fill="#4DB05F" {...edge} />
        <Path d={many(w / 44 + 1).map((i) => `M${i * 44 + 4} -52q6 -10 14 -10M${i * 44 + 14} -24q6 6 12 0`).join('')} fill="none" stroke="#A6E08E" strokeWidth={3} strokeLinecap="round" />
        {many(w / 37 + 1).map((i) => <G key={i} transform={`translate(${i * 37 + 8} ${-42 + ((i * 17) % 30)})`}>{[0, 72, 144, 216, 288].map((a) => <Circle key={a} cy={-4} r={3.6} fill={i % 2 ? '#FF7DB8' : '#FFF4DC'} transform={`rotate(${a})`} />)}<Circle r={2.6} fill="#FFC21A" /></G>)}
      </G>
    )
  if (kind === 'shops')
    // Ground floors: a folding door, a window, a door again, each under its own little awning.
    return <G>{many(w / 84 + 1).map((i) => {
      const x = i * 84 - 20
      return (
        <G key={i}>
          <Path d={box(x, -92, 82, 94, 1)} fill={['#FFE0A3', '#BFE0D2', '#F9C3B5'][i % 3]} {...edge} />
          {i % 2 ? <><Path d={box(x + 14, -60, 54, 34, 2)} fill="#7FC3E8" {...edge} /><Path d={`M${x + 41} -60V-26M${x + 14} -43H${x + 68}`} stroke={INK} strokeWidth={1.8} /></> : <><Path d={box(x + 14, -60, 54, 62, 1)} fill="#2E8B6B" {...edge} /><Path d={`M${x + 27} -58V0M${x + 41} -58V0M${x + 55} -58V0`} stroke={INK} strokeWidth={1.8} opacity={0.6} /></>}
          <Path d={`M${x + 6} -80H${x + 76}L${x + 80} -62H${x + 2}Z`} fill={['#F2402F', '#2459BE', '#FFC21A'][i % 3]} {...edge} />
        </G>
      )
    })}</G>
  if (kind === 'arches') return <G><Rect y={-92} width={w} height={92} fill="#FFB3D1" /><Path d={`M-4 -96H${w + 4}V-86H-4Z`} fill="#FFFFFF" {...edge} />{many(w / 62 + 1).map((i) => <G key={i}><Path d={`M${i * 62 - 6} 2V-44A20 22 0 0 1 ${i * 62 + 34} -44V2Z`} fill="#E8588F" {...edge} /><Path d={`M${i * 62 + 1} 2V-42A13 15 0 0 1 ${i * 62 + 27} -42V2Z`} fill="#A83468" /><Path d={`M${i * 62 + 45} -74v8m-4 -4h8`} stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" /></G>)}</G>
  if (kind === 'crossing')
    return (
      <G>
        <Rect y={-88} width={w} height={88} fill={INK} opacity={0.14} />
        <Path d={`M-4 -52H${w + 4}V-38H-4Z`} fill="#FFFFFF" {...edge} />{many(w / 40 + 1).map((i) => <Path key={i} d={`M${i * 40} -39L${i * 40 + 9} -51H${i * 40 + 27}L${i * 40 + 18} -39Z`} fill="#F2402F" />)}
        {[26, w - 26].map((x) => <G key={x}><Path d={box(x - 5, -84, 10, 86, 2)} fill="#FFC21A" {...edge} /><Circle cx={x} cy={-86} r={9} fill="#F2402F" {...edge} /><Circle cx={x - 2.5} cy={-88.5} r={2.4} fill="#FFFFFF" /></G>)}
      </G>
    )
  if (kind === 'fence') return <G><Rect y={-84} width={w} height={84} fill="#8FC7E0" /><Path d={many(w / 16 + 6).map((i) => `M${i * 16} -84L${i * 16 - 84} 0M${i * 16 - 84} -84L${i * 16} 0`).join('')} stroke="#FFFFFF" strokeWidth={1.8} opacity={0.75} /><Path d={`M-4 -88H${w + 4}V-81H-4Z`} fill="#A9B5D3" {...edge} />{many(w / 96 + 1).map((i) => <Path key={i} d={box(i * 96 + 14, -92, 8, 94, 2)} fill="#A9B5D3" {...edge} />)}</G>
  return <G><Rect y={-84} width={w} height={84} fill={INK} opacity={dark ? 0.28 : 0.13} /><Rect y={-88} width={w} height={5} fill="#FFF6DC" opacity={dark ? 0.18 : 0.85} /><Path d="M10 -24Q16 -34 26 -28Q38 -30 36 -18Q26 -10 16 -14Z" fill="#FFF6DC" opacity={0.45} /></G>
}

/** The ground: `deep` is where its pattern stops, so nothing runs through the words below. */
function Underfoot({ kind, w, deep, height, dark }: { kind: Ground; w: number; deep: number; height: number; dark: boolean }) {
  const [fill, joint] = (dark ? night : day)[kind]
  const base = <Rect width={w} height={height} fill={fill} />
  if (kind === 'checks') return <G>{base}{many(3).flatMap((r) => many(w / 28 + 3).map((i) => { const h = deep / 3; return (i + r) % 2 ? null : <Path key={`${r}-${i}`} d={`M${i * 28 - r * 9} ${r * h}h28l-9 ${h}h-28Z`} fill={joint} /> }))}<Rect width={w} height={3} fill={INK} opacity={0.35} /></G>
  if (kind === 'flowers') return <G>{base}{many(w / 36 + 1).map((i) => <G key={i} transform={`translate(${i * 36 + 14} ${deep / 2 + 1}) scale(1 ${Math.min(0.8, deep / 46)})`} fill={joint}><Path d="M-18 -26L0 -17L18 -26M-18 26L0 17L18 26" fill="none" stroke={joint} strokeWidth={2} />{[0, 90, 180, 270].map((a) => <Ellipse key={a} cy={-8} rx={4.6} ry={7.6} transform={`rotate(${a})`} />)}<Circle r={3} fill={fill} /></G>)}<Rect width={w} height={3} fill={INK} opacity={0.35} /></G>
  if (kind === 'sand') return <G>{base}<Path d={many(w / 48 + 1).map((i) => `M${i * 48 + 6} ${10 + ((i * 7) % 5)}q7 -5 14 0M${i * 48 + 28} ${deep - 8 - ((i * 5) % 6)}q7 -5 14 0`).join('')} fill="none" stroke={joint} strokeWidth={2.4} strokeLinecap="round" /></G>
  if (kind === 'deck') return <G>{base}<Rect width={w} height={4} fill={joint} /><Path d={many(3).map((r) => `M0 ${(r + 1) * (deep / 3)}H${w}`).join('')} stroke={joint} strokeWidth={2.2} /><Path d={many(w / 90 + 1).map((i) => `M${i * 90 + 22} 4v${deep / 3 - 4}M${i * 90 + 66} ${deep / 3}v${deep / 3}M${i * 90 + 38} ${(deep / 3) * 2}v${deep / 3}`).join('')} stroke={joint} strokeWidth={2.2} /></G>
  if (kind === 'grass') return <G>{base}<Path d={many(w / 30 + 1).map((i) => `M${i * 30 + 2} ${10 + ((i * 11) % Math.max(6, deep - 14))}l3 -7l3 7l4 -6l2 6`).join('')} fill="none" stroke={joint} strokeWidth={2.4} strokeLinejoin="round" strokeLinecap="round" /></G>
  if (kind === 'rails')
    return <G>{base}{many(w / 30 + 1).map((i) => <Path key={i} d={`M${i * 30 + 8} 3H${i * 30 + 20}L${i * 30 + 14} ${deep}H${i * 30}Z`} fill={dark ? '#5A4A58' : '#B98A62'} />)}{[7, deep - 9].map((y) => <Path key={y} d={`M-4 ${y}H${w + 4}V${y + 5}H-4Z`} fill="#A9B5D3" {...edge} strokeWidth={1.8} />)}</G>
  return <G>{base}<Rect width={w} height={4} fill={joint} /><Path d={`${many(w / 40 + 2).map((i) => `M${i * 40 + 4} 4L${i * 40 + 4 - deep * 0.7} ${deep}`).join('')}M0 ${deep}H${w}`} stroke={joint} strokeWidth={2} /></G>
}

/** One thing on the line overhead. The vibe gives it its colour; every other one is cream, so it reads as a string of things. */
function Hung({ kind, color, i, lit }: { kind: Hang; color: string; i: number; lit: boolean }) {
  const fill = i % 2 ? '#FFF4DC' : color
  if (kind === 'lanterns') return <G>{lit && <Circle cy={15} r={20} fill={color} opacity={0.22} />}<Path d="M0 0V5M0 25V33" stroke={INK} strokeWidth={2} /><Ellipse cy={15} rx={12} ry={9.5} fill={color} {...edge} /><Path d="M-4.5 6.5Q-8 15 -4.5 23.5M4.5 6.5Q8 15 4.5 23.5" fill="none" stroke={INK} strokeWidth={1.4} opacity={0.5} /><Path d={`${box(-5, 3, 10, 4, 1)}${box(-5, 23, 10, 4, 1)}`} fill="#FFC21A" {...edge} strokeWidth={1.6} /></G>
  if (kind === 'flags') return <Path d="M-15 0H15L0 23Z" fill={fill} {...edge} />
  if (kind === 'clothes') return i % 3 === 1 ? <Path d="M-9 0H9L11 25H2L0 10L-2 25H-11Z" fill="#6E9BE8" {...edge} /> : <Path d="M-8 0Q0 7 8 0L18 6L13 14L9 12V26H-9V12L-13 14L-18 6Z" fill={i % 3 ? '#FFF4DC' : color} {...edge} />
  if (kind === 'hats') return <G transform={`rotate(${i % 2 ? 7 : -6})`}><Path d="M0 0V5" stroke={INK} strokeWidth={2} /><Path d="M0 4L20 21Q0 28 -20 21Z" fill="#F6DDA0" {...edge} /><Path d="M-11 14Q0 18 11 14M-15.500 18Q0 23 15.500 18" fill="none" stroke={color} strokeWidth={2.4} /></G>
  if (kind === 'fish') return <G><Path d="M0 0V6" stroke={INK} strokeWidth={2} /><Path d="M-15 15Q-4 3 9 14L18 7V25L9 18Q-4 28 -15 15Z" fill={fill} {...edge} /><Circle cx={-7} cy={13.5} r={1.8} fill={INK} /><Path d="M1 10Q4 15 1 21" fill="none" stroke={INK} strokeWidth={1.5} /></G>
  if (kind === 'garland') return <G><Path d={LEAF} fill="#4DB05F" stroke={INK} strokeWidth={1.4} transform="translate(-16 4) rotate(20) scale(.8)" /><Path d={LEAF} fill="#4DB05F" stroke={INK} strokeWidth={1.4} transform="translate(16 4) rotate(140) scale(.8)" />{[0, 72, 144, 216, 288].map((a) => <Circle key={a} cy={-5.500} r={5} fill={fill} stroke={INK} strokeWidth={1.6} transform={`translate(0 11) rotate(${a})`} />)}<Circle cy={11} r={4} fill="#FFC21A" /></G>
  return <G>{lit && <Circle cy={13} r={15} fill={color} opacity={0.22} />}<Path d={box(-3.5, 0, 7, 6, 2)} fill={INK} /><Circle cy={12} r={6.4} fill={color} stroke={INK} strokeWidth={2} /><Circle cx={-2} cy={10} r={1.6} fill="#FFFFFF" opacity={0.9} /></G>
}

/** A ward's corner of the street, drawn behind a table. `floor` is where the ground starts, `deep` how far its pattern goes, `drop` how far down the line hangs. */
export function WardScene({ area, width: w, height, floor, deep, color, drop = 0, bright, markAt, low }: { area: string; width: number; height: number; floor: number; deep: number; color: string; drop?: number; /** Daytime whatever the phone's set to, for small pictures that would go murky. */ bright?: boolean; /** Where the ward's landmark stands, instead of at the right. */ markAt?: number; /** Keep anything that flies high within a short picture. */ low?: boolean }) {
  const { far, band, ground, hang, mark } = wardOf(area)
  const dark = scheme === 'dark' && !bright
  const big = mark && wardStickers[area]
  const n = hang === 'bulbs' ? 6 : 7
  return (
    <G>
      <G transform={`translate(0 ${floor})`}>
        <Skyline kind={far} w={w} />
        {big && (
          <G transform={`translate(${markAt ?? w - 26 - 44 * mark.size} ${-Math.min(mark.up ?? 78, low ? 96 : 999) - 42 * mark.size}) scale(${mark.size})`}>
            {big.cut.map(([d, fill, transform], i) => <Path key={i} d={d} fill={fill} transform={transform} stroke={INK} strokeWidth={2} strokeLinejoin="round" />)}
            {big.on}
          </G>
        )}
        <Along kind={band} w={w} dark={dark} />
        {/* Evening: everything back there goes dim. */}
        {dark && <Rect y={-floor} width={w} height={floor} fill="#0B1020" opacity={band === 'wall' ? 0 : 0.5} />}
        <Underfoot kind={ground} w={w} deep={deep} height={height - floor} dark={dark} />
      </G>
      <G transform={`translate(0 ${drop})`}>
        <Lines d={`M-10 6Q${w / 2} 30 ${w + 10} 4M-10 0Q${w * 0.4} 16 ${w + 10} 12`} color={dark ? '#0F1730' : '#3A4568'} w={2.2} />
        {many(n).map((i) => {
          const p = (i + 0.5) / n
          return <G key={i} transform={`translate(${p * w} ${6 + 48 * p * (1 - p)})`}><Hung kind={hang} color={color} i={i} lit={dark} /></G>
        })}
      </G>
    </G>
  )
}
