import { useEffect, useRef, useState } from 'react'
import { View } from 'react-native'
import type { Person } from '../shared/core'
import { extra, mascotArt } from './art'
import { buzz } from './AskSheet'
import { deal } from './deal'
import { either, lieIdeas, likely } from './gameCards'
import type { Game } from './gameCards'
import { Appear, Confetti, Press } from './motion'
import { useStore } from './store'
import { c, sheet } from './theme'
import { Btn, Pic, T } from './ui'
import { plural } from './words'
import type { Two } from './words'

/** Words on the game colours, which stay bright at night too. */
export const INK = '#101A3A'

export const games: Record<Game, { name: Two; how: Two; color: string; art: number }> = {
  likely: {
    name: ['Ai dễ nhất?', 'Most likely to…'], color: '#FFC928', art: extra.eyes,
    how: ['Đọc thẻ, đếm ba, cả bàn cùng chỉ một người. Ai bị chỉ nhiều nhất thì giải thích.', 'Read the card, count to three, all point at someone. Whoever gets the most fingers explains.'],
  },
  either: {
    name: ['Bên này, bên kia', 'This or that'], color: '#9DDCFF', art: extra.dice,
    how: ['Hai lựa chọn. Đếm ba rồi giơ tay trái hoặc tay phải. Bên ít người hơn nói trước.', 'Two choices. On three, left hand or right hand. The smaller side goes first.'],
  },
  lie: {
    name: ['Hai thật, một xạo', 'Two truths and a lie'], color: '#FFB3D1', art: extra.party,
    how: ['Một người kể ba chuyện về mình, một chuyện là xạo. Cả bàn đoán chuyện nào.', 'One person says three things about themselves, and one is made up. The table guesses which.'],
  },
}

/** The main button, dark on every game's colour. */
const Go = ({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) => <Btn label={label} onPress={onPress} disabled={disabled} color="#FFFFFF" style={{ backgroundColor: INK }} />
const Quiet = ({ label, onPress }: { label: string; onPress: () => void }) => <Btn tone="plain" label={label} onPress={onPress} color={INK} />

/** Three, two, one, big enough to read from across the table. */
function Count({ onDone }: { onDone: () => void }) {
  const [n, setN] = useState(3)
  const done = useRef(onDone)
  done.current = onDone
  useEffect(() => {
    buzz('tap')
    const id = setTimeout(() => (n > 1 ? setN(n - 1) : (buzz('success'), done.current())), 800)
    return () => clearTimeout(id)
  }, [n])
  return (
    <View style={s.middle} accessibilityLiveRegion="assertive">
      <Appear key={n} rise={30}><T kind="big" color={INK} style={{ fontSize: 170, lineHeight: 215 }}>{n}</T></Appear>
    </View>
  )
}

/** The people playing, to tap. */
export const Who = ({ people, on, onPick }: { people: Person[]; on: (p: Person) => boolean; onPick: (p: Person) => void }) => (
  <View style={s.people}>
    {people.map((p) => (
      <Press key={p.id} onPress={() => (buzz('tap'), onPick(p))} accessibilityRole="button" accessibilityLabel={p.name} accessibilityState={{ selected: on(p) }} depth={0.92} style={[s.person, on(p) && { backgroundColor: INK }]}>
        <View style={[s.face, { backgroundColor: c.stool[p.color] }]}><Pic art={mascotArt[p.mascot]} size={44} still /></View>
        <T kind="bold" color={on(p) ? '#FFFFFF' : INK} numberOfLines={1} style={{ fontSize: 15 }}>{p.name}</T>
      </Press>
    ))}
  </View>
)

type Props = { people: Person[]; onEnd: () => void }

/** Who's most likely to…: everyone points at once, and the one picked explains. */
export function Likely({ people, onEnd }: Props) {
  const { t } = useStore()
  const [card, setCard] = useState(() => deal('likely', likely.length))
  const [step, setStep] = useState<'read' | 'count' | 'pick' | 'recap'>('read')
  const [got, setGot] = useState<{ who: Person; card: number }[]>([])
  const [picked, setPicked] = useState<Person | null>(null)
  const keep = picked ? [...got, { who: picked, card }] : got
  const next = () => (setGot(keep), setPicked(null), setCard(deal('likely', likely.length)), setStep('read'))
  const words = t(...likely[card])
  if (step === 'count') return <Count onDone={() => setStep('pick')} />
  if (step === 'recap')
    return (
      <>
        <View style={s.middle}>
          <Pic art={extra.party} size={84} />
          <T kind="big" color={INK} style={s.center}>{t('Cả bàn đã chốt', 'The table has spoken')}</T>
          {got.map((g, i) => <T key={i} color={INK} style={s.center}><T kind="bold" color={INK}>{g.who.name}</T>{t(' dễ ', ' is most likely to ')}{t(...likely[g.card])}{t(' nhất', '')}</T>)}
        </View>
        <Go label={t('Xong', 'Done')} onPress={onEnd} />
        <Confetti play />
      </>
    )
  return (
    <>
      <View style={s.middle}>
        <T kind="title" color={INK}>{t('Ai dễ…', 'Who’s most likely to…')}</T>
        <Appear key={card}><T kind="big" color={INK} style={s.card}>{words}{t(' nhất?', '?')}</T></Appear>
        {step === 'pick' && (
          <Appear style={{ gap: 12, alignSelf: 'stretch' }}>
            <T kind="bold" color={INK} style={s.center}>{picked ? t(`${picked.name} ơi, có đúng không? Kể nghe coi!`, `${picked.name}, is it true? Tell us!`) : t('Ai được chỉ nhiều nhất?', 'Who got the most fingers?')}</T>
            <Who people={people} on={(p) => p.id === picked?.id} onPick={(p) => setPicked(p.id === picked?.id ? null : p)} />
          </Appear>
        )}
      </View>
      {step === 'read' ? <Go label={t('Đếm 3, 2, 1 rồi chỉ', 'Count down and point')} onPress={() => setStep('count')} /> : <Go label={t('Thẻ tiếp', 'Next card')} onPress={next} />}
      {step === 'read' ? <Quiet label={t('Bỏ thẻ này', 'Skip this card')} onPress={next} /> : <Quiet label={t('Dừng chơi', 'Finish')} onPress={() => (setGot(keep), keep.length ? setStep('recap') : onEnd())} />}
    </>
  )
}

/** This or that: left hand or right hand, and the smaller side explains first. */
export function Either({ onEnd }: Props) {
  const { t } = useStore()
  const [card, setCard] = useState(() => deal('either', either.length))
  const [step, setStep] = useState<'read' | 'count' | 'talk'>('read')
  const next = () => (setCard(deal('either', either.length)), setStep('read'))
  if (step === 'count') return <Count onDone={() => setStep('talk')} />
  return (
    <>
      <Appear key={card} style={s.halves}>
        {either[card].map((side, i) => (
          <View key={i} style={[s.half, { backgroundColor: i ? '#FFC928' : '#FFFFFF' }]}>
            <T kind="small" color={INK}>{i ? t('Tay phải', 'Right hand') : t('Tay trái', 'Left hand')}</T>
            <T kind="big" color={INK} style={s.card}>{t(...side)}</T>
          </View>
        ))}
      </Appear>
      {step === 'talk' && <Appear><T kind="bold" color={INK} style={s.center}>{t('Bên ít tay hơn nói trước: vì sao?', 'Fewer hands goes first: why that one?')}</T></Appear>}
      {step === 'read' ? <Go label={t('Đếm 3, 2, 1 rồi giơ tay', 'Count down and raise a hand')} onPress={() => setStep('count')} /> : <Go label={t('Câu tiếp', 'Next one')} onPress={next} />}
      {step === 'read' ? <Quiet label={t('Bỏ câu này', 'Skip this one')} onPress={next} /> : <Quiet label={t('Dừng chơi', 'Finish')} onPress={onEnd} />}
    </>
  )
}

/** Two truths and a lie: everyone gets a turn, with a point for each right guess and for each person fooled. */
export function Lie({ people, onEnd }: Props) {
  const { t } = useStore()
  const [order] = useState(() => [...people].sort(() => Math.random() - 0.5))
  const [turn, setTurn] = useState(0)
  const ideas = () => [0, 1, 2].map(() => deal('lie', lieIdeas.length))
  const [hints, setHints] = useState(ideas)
  const [step, setStep] = useState<'tell' | 'count' | 'guess' | 'recap'>('tell')
  const [right, setRight] = useState<string[]>([])
  const [points, setPoints] = useState<Record<string, number>>({})
  const teller = order[turn]
  const others = people.filter((p) => p.id !== teller.id)
  const onward = () => {
    setRight([])
    if (turn + 1 >= order.length) return setStep('recap')
    setTurn(turn + 1), setHints(ideas()), setStep('tell')
  }
  const score = () => {
    const sum = { ...points }
    for (const id of right) sum[id] = (sum[id] ?? 0) + 1
    sum[teller.id] = (sum[teller.id] ?? 0) + others.length - right.length
    setPoints(sum)
    onward()
  }
  if (step === 'count') return <Count onDone={() => setStep('guess')} />
  if (step === 'recap') {
    const rank = [...people].sort((a, b) => (points[b.id] ?? 0) - (points[a.id] ?? 0))
    const best = points[rank[0].id] ?? 0
    const winners = rank.filter((p) => best > 0 && points[p.id] === best)
    return (
      <>
        <View style={s.middle}>
          <Pic art={extra.party} size={84} />
          <T kind="big" color={INK} style={s.center}>{winners.length === 1 ? t(`${winners[0].name} thắng!`, `${winners[0].name} wins!`) : winners.length ? t('Hoà nhau rồi!', 'It’s a tie!') : t('Hết lượt rồi!', 'That’s everyone!')}</T>
          {best > 0 && rank.map((p) => <T key={p.id} kind="bold" color={INK}>{p.name} · {t(`${points[p.id] ?? 0} điểm`, plural(points[p.id] ?? 0, 'point'))}</T>)}
        </View>
        <Go label={t('Xong', 'Done')} onPress={onEnd} />
        <Confetti play />
      </>
    )
  }
  return (
    <>
      <View style={s.middle}>
        <View style={[s.teller, { backgroundColor: c.stool[teller.color] }]}><Pic art={mascotArt[teller.mascot]} size={92} /></View>
        {step === 'tell' ? (
          <>
            <Appear key={teller.id}><T kind="big" color={INK} style={s.center}>{t(`Tới lượt ${teller.name}`, `${teller.name}’s turn`)}</T></Appear>
            <T color={INK} style={s.center}>{t('Kể ba chuyện về bạn. Hai chuyện thật, một chuyện xạo. Đừng để lộ nha.', 'Say three things about yourself out loud. Two true, one made up. Keep a straight face.')}</T>
            <View style={s.ideas}>
              <T kind="small" color={INK}>{t('Bí ý tưởng?', 'Stuck for ideas?')}</T>
              {hints.map((i) => <T key={i} kind="bold" color={INK} style={s.center}>{t(...lieIdeas[i])}</T>)}
            </View>
          </>
        ) : (
          <>
            <T kind="title" color={INK} style={s.center}>{t('Giơ 1, 2 hoặc 3 ngón tay!', 'Hold up 1, 2 or 3 fingers!')}</T>
            <T color={INK} style={s.center}>{t(`${teller.name} nói đáp án đi. Ai đoán đúng?`, `${teller.name}, tell us which. Who got it right?`)}</T>
            <Who people={others} on={(p) => right.includes(p.id)} onPick={(p) => setRight(right.includes(p.id) ? right.filter((x) => x !== p.id) : [...right, p.id])} />
          </>
        )}
      </View>
      {step === 'tell' ? <Go label={t('Kể xong rồi, đoán thôi', 'All three said, let’s guess')} onPress={() => setStep('count')} /> : <Go label={right.length ? (turn + 1 < order.length ? t('Người tiếp theo', 'Next person') : t('Xem kết quả', 'See the scores')) : t('Không ai đoán đúng', 'Nobody got it')} onPress={score} />}
      {step === 'tell' && <Quiet label={t('Bỏ qua lượt này', 'Skip this turn')} onPress={onward} />}
    </>
  )
}

const s = sheet(() => ({
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
  center: { textAlign: 'center' },
  card: { textAlign: 'center', fontSize: 34, lineHeight: 46 },
  people: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  person: { width: 82, alignItems: 'center', gap: 4, paddingVertical: 8, paddingHorizontal: 4, borderRadius: 20, backgroundColor: '#FFFFFF99' },
  face: { width: 52, height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  teller: { width: 112, height: 112, borderRadius: 38, alignItems: 'center', justifyContent: 'center' },
  ideas: { alignItems: 'center', gap: 4, backgroundColor: '#FFFFFF99', borderRadius: 22, paddingVertical: 14, paddingHorizontal: 20 },
  halves: { flex: 1, gap: 12 },
  half: { flex: 1, borderRadius: 30, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 18 },
}))
