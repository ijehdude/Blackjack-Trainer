import type { Rank } from "./cards";
import type { Play } from "./strategy";

export interface Example {
  cards: [Rank, Rank];
  upcard: Rank;
}

/** Examples are checked against every chart in tests/guide.test.ts. */
export const GUIDE: Record<Play, { summary: string; examples: Example[] }> = {
  hit: {
    summary: "Take a card when your total only wins if the dealer busts, and the dealer probably won't.",
    examples: [
      { cards: ["8", "4"], upcard: "7" },
      { cards: ["A", "7"], upcard: "9" },
    ],
  },
  stand: {
    summary: "Stop when another card is more likely to hurt you than help, or when the dealer is in trouble.",
    examples: [
      { cards: ["10", "6"], upcard: "6" },
      { cards: ["9", "8"], upcard: "K" },
    ],
  },
  double: {
    summary: "Double your bet for exactly one more card. Do it when you are ahead and one card is enough.",
    examples: [
      { cards: ["6", "5"], upcard: "6" },
      { cards: ["A", "6"], upcard: "5" },
    ],
  },
  split: {
    summary: "Turn a pair into two hands, each with its own bet. Always split aces and 8s. Never split 5s or 10s.",
    examples: [
      { cards: ["8", "8"], upcard: "9" },
      { cards: ["A", "A"], upcard: "8" },
    ],
  },
  surrender: {
    summary: "Give up the hand for half your bet. You can only do it on your first two cards, before splitting.",
    examples: [
      { cards: ["10", "6"], upcard: "A" },
      { cards: ["9", "7"], upcard: "10" },
    ],
  },
};

export const COUNT_VALUES: { value: string; ranks: Rank[]; why: string }[] = [
  { value: "+1", ranks: ["2", "3", "4", "5", "6"], why: "Low cards help the dealer. You want them gone." },
  { value: "0", ranks: ["7", "8", "9"], why: "These barely matter either way." },
  { value: "\u22121", ranks: ["10", "J", "Q", "K", "A"], why: "High cards help you. You miss them once they're dealt." },
];

export const BET_SPREAD: { count: string; bet: string }[] = [
  { count: "+1 or less", bet: "Minimum" },
  { count: "+2", bet: "2\u00d7" },
  { count: "+3", bet: "4\u00d7" },
  { count: "+4 or more", bet: "8\u00d7" },
];
