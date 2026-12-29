import { describe, expect, it } from "vitest";
import type { Card, Rank } from "@/lib/cards";
import { DEALER_BUST, explainPlay } from "@/lib/explain";
import { bestPlay, chartFor, DEFAULT_RULES, UPCARDS, type Legal, type Rules } from "@/lib/strategy";
import { createSolver } from "./solver";

const hand = (...ranks: Rank[]): Card[] => ranks.map((rank, id) => ({ id, rank, suit: "spade" }));
const ALL: Legal = { hit: true, stand: true, double: true, split: false, surrender: true };
const HIT_STAND: Legal = { hit: true, stand: true, double: false, split: false, surrender: false };
const play = (cards: Card[], up: Rank, legal: Legal, rules: Rules = DEFAULT_RULES) =>
  bestPlay(cards, up, rules, legal).play;

describe("bestPlay when the chart's first choice is not allowed", () => {
  it("stands on a three-card soft 18 against 3 to 6", () => {
    for (const up of ["3", "4", "5", "6"] as const) expect(play(hand("A", "3", "4"), up, HIT_STAND)).toBe("stand");
  });
  it("hits a three-card soft 17, 11 and 16 against a ten", () => {
    expect(play(hand("A", "2", "4"), "5", HIT_STAND)).toBe("hit");
    expect(play(hand("2", "4", "5"), "6", HIT_STAND)).toBe("hit");
    expect(play(hand("2", "4", "10"), "K", HIT_STAND)).toBe("hit");
  });
  it("hits two aces that cannot be split", () => {
    for (const up of UPCARDS) expect(play(hand("A", "A"), up, ALL)).toBe("hit");
  });
  it("plays an unsplittable pair as its total", () => {
    expect(play(hand("8", "8"), "6", HIT_STAND)).toBe("stand");
    expect(play(hand("8", "8"), "10", HIT_STAND)).toBe("hit");
    expect(play(hand("8", "8"), "10", ALL)).toBe("surrender");
  });
});

describe("bestPlay follows the table rules", () => {
  const split: Legal = { ...ALL, split: true };
  it("splits fewer pairs without double after split", () => {
    const noDas = { ...DEFAULT_RULES, doubleAfterSplit: false };
    expect(play(hand("4", "4"), "6", split)).toBe("split");
    expect(play(hand("4", "4"), "6", split, noDas)).toBe("hit");
    expect(play(hand("2", "2"), "2", split, noDas)).toBe("hit");
  });
  it("doubles 11 against an ace with two decks but not with six", () => {
    expect(play(hand("6", "5"), "A", ALL, { ...DEFAULT_RULES, decks: 2 })).toBe("double");
    expect(play(hand("6", "5"), "A", ALL)).toBe("hit");
  });
  it("treats any two ten-value cards as a pair, and stands on them", () => {
    expect(bestPlay(hand("K", "10"), "6", DEFAULT_RULES, split)).toEqual({ play: "stand", row: "pair-10" });
  });
});

describe("explanations", () => {
  it("quotes dealer bust rates that match the cards", () => {
    const solver = createSolver(6);
    for (const [up, percent] of Object.entries(DEALER_BUST)) {
      const rank = Number(up) === 11 ? 1 : Number(up);
      expect(Math.abs(solver.dealer(rank)[5] * 100 - percent)).toBeLessThan(0.75);
    }
  });

  it("has a clean sentence for every chart cell under every ruleset", () => {
    for (const decks of [1, 2, 6])
      for (const doubleAfterSplit of [true, false])
        for (const lateSurrender of [true, false]) {
          const rules = { decks, doubleAfterSplit, lateSurrender };
          for (const row of chartFor(rules)) {
            const n = Number(row.id.split("-")[1]);
            const rank = (v: number) => (v === 11 ? "A" : String(v)) as Rank;
            const cards =
              row.group === "pair"
                ? hand(rank(n), rank(n))
                : row.group === "soft"
                  ? hand("A", rank(n - 11))
                  : n >= 12
                    ? hand("10", rank(n - 10))
                    : hand("2", rank(n - 2));
            for (const up of UPCARDS)
              for (const legal of [{ ...ALL, split: row.group === "pair" }, { ...HIT_STAND, split: row.group === "pair" }]) {
                const text = explainPlay(cards, up, rules, legal, bestPlay(cards, up, rules, legal));
                expect(text).toMatch(/^[A-Z0-9].*\.$/);
                expect(text).not.toMatch(/undefined|NaN|null/);
                expect(text.length).toBeLessThan(135);
              }
          }
        }
  });
});
