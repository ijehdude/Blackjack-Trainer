import { handTotal, rankValue, type Card, type Rank } from "./cards";

export type Play = "hit" | "stand" | "double" | "split" | "surrender";
export type Legal = Record<Play, boolean>;

export interface Rules {
  decks: number;
  lateSurrender: boolean;
  doubleAfterSplit: boolean;
}

export const DECK_OPTIONS = [1, 2, 4, 6, 8] as const;
export const DEFAULT_RULES: Rules = { decks: 6, lateSurrender: true, doubleAfterSplit: true };

export type Group = "hard" | "soft" | "pair";
/** For example "hard-16", "soft-18" or "pair-8". Aces are "pair-11". */
export type RowId = `${Group}-${number}`;

export interface Cell {
  play: Play;
  /** What to do when `play` is not allowed, e.g. doubling on three cards. */
  otherwise?: Play;
}

export interface ChartRow {
  id: RowId;
  group: Group;
  label: string;
  cells: Cell[];
}

export type Chart = ChartRow[];

/** Dealer upcards in chart order. */
export const UPCARDS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "A"] as const;

export function upcardIndex(rank: Rank): number {
  return rankValue(rank) - 2;
}

/*
 * One character per dealer upcard, 2 to ace.
 *
 *   H hit    S stand    D double    R surrender (otherwise hit)
 *   r surrender (otherwise stand)
 *   P split  p split only if doubling after a split is allowed
 *   . a pair played as its plain total
 *
 * Dealer stands on all 17s and peeks for blackjack. tests/strategy.test.ts
 * recomputes every cell from the cards in the shoe, so edit with care.
 */
type Rows = Record<number, string>;
interface Source {
  hard: Rows;
  soft: Rows;
  pair: Rows;
}

const MANY_DECKS: Source = {
  hard: {
    17: "SSSSSSSSSS",
    16: "SSSSSHHRRR",
    15: "SSSSSHHHRH",
    14: "SSSSSHHHHH",
    13: "SSSSSHHHHH",
    12: "HHSSSHHHHH",
    11: "DDDDDDDDDH",
    10: "DDDDDDDDHH",
    9: "HDDDDHHHHH",
    8: "HHHHHHHHHH",
    7: "HHHHHHHHHH",
  },
  soft: {
    20: "SSSSSSSSSS",
    19: "SSSSSSSSSS",
    18: "SDDDDSSHHH",
    17: "HDDDDHHHHH",
    16: "HHDDDHHHHH",
    15: "HHDDDHHHHH",
    14: "HHHDDHHHHH",
    13: "HHHDDHHHHH",
  },
  pair: {
    11: "PPPPPPPPPP",
    10: "..........",
    9: "PPPPP.PP..",
    8: "PPPPPPPPPP",
    7: "PPPPPP....",
    6: "pPPPP.....",
    5: "..........",
    4: "...pp.....",
    3: "ppPPPP....",
    2: "ppPPPP....",
  },
};

const TWO_DECKS: Source = {
  hard: { ...MANY_DECKS.hard, 16: "SSSSSHHHRR", 11: "DDDDDDDDDD", 9: "DDDDDHHHHH" },
  soft: MANY_DECKS.soft,
  pair: { ...MANY_DECKS.pair, 7: "PPPPPPp...", 6: "PPPPPp...." },
};

const ONE_DECK: Source = {
  hard: { ...TWO_DECKS.hard, 15: "SSSSSHHHHH", 8: "HHHDDHHHHH" },
  soft: {
    20: "SSSSSSSSSS",
    19: "SSSSDSSSSS",
    18: "SDDDDSSHHS",
    17: "DDDDDHHHHH",
    16: "HHDDDHHHHH",
    15: "HHDDDHHHHH",
    14: "HHDDDHHHHH",
    13: "HHDDDHHHHH",
  },
  pair: {
    ...TWO_DECKS.pair,
    7: "PPPPPPp.r.",
    4: "..ppp.....",
    3: "ppPPPPp...",
    2: "pPPPPP....",
  },
};

const descending = (rows: Rows) =>
  Object.keys(rows)
    .map(Number)
    .sort((a, b) => b - a);

function parseCell(code: string, group: Group, total: number, up: number, rules: Rules, source: Source): Cell {
  switch (code) {
    case "H":
      return { play: "hit" };
    case "S":
      return { play: "stand" };
    case "D":
      return { play: "double", otherwise: group === "soft" && total >= 18 ? "stand" : "hit" };
    case "R":
    case "r": {
      const otherwise = code === "R" ? "hit" : "stand";
      return rules.lateSurrender ? { play: "surrender", otherwise } : { play: otherwise };
    }
    case "P":
      return { play: "split" };
    case "p":
      if (rules.doubleAfterSplit) return { play: "split" };
    // falls through: without DAS this pair is played as its total
    default: {
      const hard = total * 2;
      const row = Math.min(17, Math.max(7, hard));
      return parseCell(source.hard[row][up], "hard", row, up, rules, source);
    }
  }
}

function rowLabel(group: Group, n: number): string {
  if (group === "hard") return n === 17 ? "17+" : n === 7 ? "4–7" : String(n);
  if (group === "soft") return `A,${n - 11}`;
  return n === 11 ? "A,A" : `${n},${n}`;
}

const chartCache = new Map<string, Chart>();

/** The complete basic strategy chart for a set of table rules. */
export function chartFor(rules: Rules): Chart {
  const key = `${Math.min(rules.decks, 4)}|${rules.lateSurrender}|${rules.doubleAfterSplit}`;
  const cached = chartCache.get(key);
  if (cached) return cached;

  const source = rules.decks === 1 ? ONE_DECK : rules.decks === 2 ? TWO_DECKS : MANY_DECKS;
  const chart = (["hard", "soft", "pair"] as const).flatMap((group) =>
    descending(source[group]).map(
      (n): ChartRow => ({
        id: `${group}-${n}`,
        group,
        label: rowLabel(group, n),
        cells: [...source[group][n]].map((code, up) => parseCell(code, group, n, up, rules, source)),
      }),
    ),
  );
  chartCache.set(key, chart);
  return chart;
}

export function chartRow(rules: Rules, id: RowId): ChartRow {
  const row = chartFor(rules).find((r) => r.id === id);
  if (!row) throw new Error(`No chart row ${id}`);
  return row;
}

export interface Advice {
  play: Play;
  /** The chart row consulted, or null for the one hand the chart leaves out (see below). */
  row: RowId | null;
}

/** The right play for a hand, given what the player is allowed to do. */
export function bestPlay(cards: readonly Card[], upcard: Rank, rules: Rules, legal: Legal): Advice {
  const { value, soft } = handTotal(cards);
  const up = upcardIndex(upcard);

  let id: RowId;
  if (legal.split) id = `pair-${rankValue(cards[0].rank)}`;
  // Two aces that cannot be split, for want of chips: soft 12 is always a hit.
  else if (soft && value === 12) return { play: "hit", row: null };
  else if (soft) id = `soft-${Math.min(20, value)}`;
  else id = `hard-${Math.min(17, Math.max(7, value))}`;

  const cell = chartRow(rules, id).cells[up];
  return { play: legal[cell.play] ? cell.play : (cell.otherwise ?? "hit"), row: id };
}
