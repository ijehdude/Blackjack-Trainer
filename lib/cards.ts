export const SUITS = ["spade", "heart", "diamond", "club"] as const;
export const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"] as const;

export type Suit = (typeof SUITS)[number];
export type Rank = (typeof RANKS)[number];

export interface Card {
  /** Unique within a shoe, so a card keeps its identity as it moves around the table. */
  id: number;
  rank: Rank;
  suit: Suit;
}

export type Random = () => number;

/** A freshly shuffled shoe, leaving out any cards still on the table. */
export function buildShoe(decks: number, inPlay: readonly Card[] = [], random: Random = Math.random): Card[] {
  const held = new Set(inPlay.map((c) => c.id));
  const shoe: Card[] = [];
  for (let id = 0; id < decks * 52; id++) {
    if (held.has(id)) continue;
    shoe.push({ id, rank: RANKS[id % 13], suit: SUITS[Math.floor(id / 13) % 4] });
  }
  for (let i = shoe.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shoe[i], shoe[j]] = [shoe[j], shoe[i]];
  }
  return shoe;
}

/** 2 to 10 at face value, face cards 10, aces 11. */
export function rankValue(rank: Rank): number {
  if (rank === "A") return 11;
  return rank === "J" || rank === "Q" || rank === "K" ? 10 : Number(rank);
}

export interface Total {
  value: number;
  /** An ace is being counted as 11. */
  soft: boolean;
}

export function handTotal(cards: readonly Card[]): Total {
  let value = 0;
  let elevens = 0;
  for (const { rank } of cards) {
    value += rankValue(rank);
    if (rank === "A") elevens++;
  }
  while (value > 21 && elevens > 0) {
    value -= 10;
    elevens--;
  }
  return { value, soft: elevens > 0 };
}

export function isNatural(cards: readonly Card[]): boolean {
  return cards.length === 2 && handTotal(cards).value === 21;
}

export function isPair(cards: readonly Card[]): boolean {
  return cards.length === 2 && rankValue(cards[0].rank) === rankValue(cards[1].rank);
}

/** Hi-Lo: 2 to 6 count +1, 7 to 9 count 0, tens and aces count -1. */
export function hiLo(rank: Rank): number {
  const value = rankValue(rank);
  return value >= 10 ? -1 : value <= 6 ? 1 : 0;
}
