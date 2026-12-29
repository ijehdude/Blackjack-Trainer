/**
 * Independent expected-value solver, used only by the tests.
 *
 * It knows nothing about the charts in lib/strategy.ts. For a given number of
 * decks it works out the value of every play by enumerating the remaining
 * shoe, so the charts can be checked against arithmetic rather than memory.
 *
 * Rules: dealer stands on all 17s, peeks for blackjack, double any two cards,
 * split aces take one card each. Resplits are not modelled; they scale the
 * value of a split without changing whether splitting is right.
 *
 * Ranks are 1 (ace) to 10 (any ten-value card).
 */
type Shoe = number[]; // index = rank, value = cards left; index 0 = total

export interface Values {
  hit: number;
  stand: number;
  double: number;
  split?: number;
}

export function total(cards: readonly number[]): { value: number; soft: boolean } {
  const hard = cards.reduce((a, b) => a + b, 0);
  return cards.includes(1) && hard + 10 <= 21
    ? { value: hard + 10, soft: true }
    : { value: hard, soft: false };
}

export function createSolver(decks: number) {
  const dealerCache = new Map<string, number[]>();
  const playCache = new Map<string, number>();

  function shoeWithout(removed: readonly number[]): Shoe {
    const shoe = [0, ...Array<number>(9).fill(4 * decks), 16 * decks];
    for (const r of removed) shoe[r]--;
    shoe[0] = shoe.slice(1).reduce((a, b) => a + b, 0);
    return shoe;
  }

  /** The hole-card rank ruled out once the dealer has peeked. */
  const peeked = (up: number) => (up === 1 ? 10 : up === 10 ? 1 : 0);

  /** Chance of drawing `rank`, given that the hole card is not the peeked rank. */
  function drawChance(shoe: Shoe, rank: number, up: number): number {
    const x = peeked(up);
    const n = shoe[0];
    if (!x) return shoe[rank] / n;
    if (rank === x) return shoe[x] / (n - 1);
    return (shoe[rank] * (1 - 1 / (n - shoe[x]))) / (n - 1);
  }

  /** Dealer finishing odds: [17, 18, 19, 20, 21, bust]. */
  function dealer(shoe: Shoe, up: number): number[] {
    const key = `${up}|${shoe.join()}`;
    const hit = dealerCache.get(key);
    if (hit) return hit;
    const out = [0, 0, 0, 0, 0, 0];
    const s = [...shoe];
    const draw = (hard: number, ace: boolean, p: number) => {
      const value = ace && hard + 10 <= 21 ? hard + 10 : hard;
      if (value >= 17) {
        out[value > 21 ? 5 : value - 17] += p;
        return;
      }
      for (let r = 1; r <= 10; r++) {
        if (!s[r]) continue;
        const q = s[r] / s[0];
        s[r]--;
        s[0]--;
        draw(hard + r, ace || r === 1, p * q);
        s[r]++;
        s[0]++;
      }
    };
    const x = peeked(up);
    const live = s[0] - (x ? s[x] : 0);
    for (let r = 1; r <= 10; r++) {
      if (r === x || !s[r]) continue;
      const q = s[r] / live;
      s[r]--;
      s[0]--;
      draw(up + r, up === 1 || r === 1, q);
      s[r]++;
      s[0]++;
    }
    dealerCache.set(key, out);
    return out;
  }

  /** `gone` lists cards out of the shoe that are not in this hand (split partner). */
  function stand(cards: readonly number[], up: number, gone: readonly number[]): number {
    const { value } = total(cards);
    if (value > 21) return -1;
    const odds = dealer(shoeWithout([...cards, up, ...gone]), up);
    let ev = odds[5];
    for (let i = 0; i < 5; i++) ev += odds[i] * Math.sign(value - (17 + i));
    return ev;
  }

  function overDraws(
    cards: readonly number[],
    up: number,
    gone: readonly number[],
    f: (next: number[]) => number,
  ): number {
    const shoe = shoeWithout([...cards, up, ...gone]);
    let ev = 0;
    for (let r = 1; r <= 10; r++) {
      if (shoe[r] > 0) ev += drawChance(shoe, r, up) * f([...cards, r].sort((a, b) => a - b));
    }
    return ev;
  }

  /** Best value from here when only hitting and standing remain. */
  function playOn(cards: readonly number[], up: number, gone: readonly number[]): number {
    const { value, soft } = total(cards);
    if (value > 21) return -1;
    const key = `${up}|${cards.join()}|${gone.join()}`;
    const cached = playCache.get(key);
    if (cached !== undefined) return cached;
    const s = stand(cards, up, gone);
    const ev = !soft && value >= 18 ? s : Math.max(s, hit(cards, up, gone));
    playCache.set(key, ev);
    return ev;
  }

  const hit = (cards: readonly number[], up: number, gone: readonly number[]): number =>
    overDraws(cards, up, gone, (next) => playOn(next, up, gone));

  const double = (cards: readonly number[], up: number, gone: readonly number[]): number =>
    2 * overDraws(cards, up, gone, (next) => stand(next, up, gone));

  function split(rank: number, up: number, das: boolean): number {
    const gone = [rank];
    return (
      2 *
      overDraws([rank], up, gone, (next) => {
        if (rank === 1) return stand(next, up, gone);
        const on = playOn(next, up, gone);
        return das ? Math.max(on, double(next, up, gone)) : on;
      })
    );
  }

  /** Value of each play for one exact two-card hand. */
  function hand(cards: readonly [number, number], up: number, das: boolean): Values {
    const sorted = [...cards].sort((a, b) => a - b);
    return {
      hit: hit(sorted, up, []),
      stand: stand(sorted, up, []),
      double: double(sorted, up, []),
      ...(cards[0] === cards[1] ? { split: split(cards[0], up, das) } : {}),
    };
  }

  /** Average over every unpaired two-card hand making this total. */
  function row(value: number, soft: boolean, up: number): Values {
    const sum = { hit: 0, stand: 0, double: 0 };
    let weight = 0;
    const shoe = shoeWithout([up]);
    for (let a = 1; a <= 10; a++) {
      for (let b = a + 1; b <= 10; b++) {
        const t = total([a, b]);
        if (t.value !== value || t.soft !== soft) continue;
        const w = shoe[a] * shoe[b];
        const v = hand([a, b], up, false);
        sum.hit += w * v.hit;
        sum.stand += w * v.stand;
        sum.double += w * v.double;
        weight += w;
      }
    }
    return { hit: sum.hit / weight, stand: sum.stand / weight, double: sum.double / weight };
  }

  return { hand, row, dealer: (up: number) => dealer(shoeWithout([up]), up) };
}
