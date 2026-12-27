import Svg, { Circle, G, Path } from 'react-native-svg'
import { HEART, INK, box } from './badgeArt'

const pen = { stroke: INK, strokeWidth: 3, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }

/** The four things people do at a table, drawn like everything else on the street. */
export function LiveIcon({ of, size = 42 }: { of: 'chat' | 'play' | 'post' | 'safe'; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="-30 -30 60 60">
      {of === 'chat' && <G>
        <Path d="M4 -4H20Q27 -4 27 3V12Q27 19 20 19H19V27L10 19H4Q-3 19 -3 12V3Q-3 -4 4 -4Z" fill="#FFFFFF" {...pen} />
        <Path d="M-19 -26H8Q16 -26 16 -18V-5Q16 3 8 3H-8L-18 12V3H-19Q-27 3 -27 -5V-18Q-27 -26 -19 -26Z" fill="#F2402F" {...pen} />
        <Path d="M-16 -15H5M-16 -8H-3" stroke="#FFFFFF" strokeWidth={3.4} strokeLinecap="round" />
      </G>}
      {of === 'play' && <G>
        <G transform="translate(8 7) rotate(14)"><Path d={box(-16, -16, 32, 32, 7)} fill="#2F6BFF" {...pen} />{[[-7, -7], [7, 7], [0, 0]].map(([x, y]) => <Circle key={x} cx={x} cy={y} r={3.2} fill="#FFFFFF" />)}</G>
        <G transform="translate(-11 -10) rotate(-12)"><Path d={box(-14, -14, 28, 28, 6)} fill="#FFFFFF" {...pen} />{[[-6, -6], [6, 6], [-6, 6], [6, -6]].map(([x, y]) => <Circle key={`${x}${y}`} cx={x} cy={y} r={2.8} fill="#F2402F" />)}</G>
      </G>}
      {of === 'post' && <G>
        <Path d="M-11 -15L-7 -23H7L11 -15Z" fill="#A9B5D3" {...pen} /><Path d={box(-27, -15, 54, 37, 7)} fill="#FFF9E8" {...pen} /><Path d="M-25.500 -4H25.500V7H-25.500Z" fill="#17A86B" />
        <Circle cy={4} r={13} fill="#5C6787" {...pen} /><Circle cy={4} r={7} fill="#7FC3E8" {...pen} strokeWidth={2.2} /><Circle cx={-2.5} cy={1.5} r={2} fill="#FFFFFF" /><Circle cx={19} cy={-9} r={2.6} fill="#F2402F" />
      </G>}
      {of === 'safe' && <G>
        <Path d="M0 -27Q12 -19 24 -19Q26 14 0 27Q-26 14 -24 -19Q-12 -19 0 -27Z" fill="#17A86B" {...pen} /><Path d="M-17 -12Q-8 -13 0 -18" fill="none" stroke="#8FE3BC" strokeWidth={3.4} strokeLinecap="round" />
        <Path d={HEART} fill="#FFFFFF" transform="translate(0 2) scale(1.15)" />
      </G>}
    </Svg>
  )
}
