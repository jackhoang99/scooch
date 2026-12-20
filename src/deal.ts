/** Cards left in each pile, kept while the app is open, so leaving a game and coming back doesn't repeat any. */
const piles: Record<string, number[]> = {}

/** The next card from a shuffled pile of `size`. No card comes back until every one has been drawn. */
export const deal = (pile: string, size: number, random = Math.random): number => {
  if (!piles[pile]?.length) {
    const all = Array.from({ length: size }, (_, i) => i)
    for (let i = size - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[all[i], all[j]] = [all[j], all[i]]
    }
    piles[pile] = all
  }
  return piles[pile].pop()!
}
