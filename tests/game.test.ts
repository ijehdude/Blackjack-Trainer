import { describe, expect, it } from "vitest";
import { handTotal, hiLo, type Card, type Rank } from "@/lib/cards";
import { legalPlays, newGame, step, trueCount, type Action, type Game } from "@/lib/game";
import { bestPlay, DEFAULT_RULES, type Play, type Rules } from "@/lib/strategy";

/** Small deterministic generator, so a failing run can be repeated. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A game whose next cards are fixed. Deal order: player, dealer up, player, dealer hole. */
function rigged(ranks: Rank[], rules: Partial<Rules> = {}, bet = 25, stack = 1000): Game {
  const game = newGame({ ...DEFAULT_RULES, ...rules }, stack, seeded(1));
  const next = ranks.map((rank, i): Card => ({ id: 1000 + i, rank, suit: "club" }));
  return { ...game, bet, shoe: [...game.shoe, ...next.reverse()] };
}

function run(game: Game, ...actions: (Play | Action)[]): Game {
  return actions.reduce<Game>((g, a) => step(g, typeof a === "string" ? { type: "play", play: a } : a), game);
}

const DEAL: Action[] = [{ type: "deal" }, { type: "tick" }];
const finish = (game: Game) => {
  let g = game;
  while (g.phase === "dealer") g = step(g, { type: "tick" });
  return g;
};

describe("dealer", () => {
  it("stands on soft 17", () => {
    const g = finish(run(rigged(["10", "6", "8", "A", "5"]), ...DEAL, "stand"));
    expect(g.dealer).toHaveLength(2);
    expect(g.hands[0].outcome).toBe("win");
  });
  it("draws to 16", () => {
    const g = finish(run(rigged(["10", "10", "8", "6", "2"]), ...DEAL, "stand"));
    expect(handTotal(g.dealer).value).toBe(18);
    expect(g.hands[0].outcome).toBe("push");
  });
  it("draws no cards when every hand has bust", () => {
    const g = finish(run(rigged(["10", "10", "6", "2", "10"]), ...DEAL, "hit"));
    expect(g.dealer).toHaveLength(2);
    expect(g.hands[0].outcome).toBe("bust");
    expect(g.stack).toBe(975);
  });
  it("peeks, so a ten-up blackjack ends the hand before the player can double", () => {
    const g = run(rigged(["6", "K", "5", "A"]), ...DEAL);
    expect(g.phase).toBe("result");
    expect(g.roundNet).toBe(-25);
    expect(g.decisions).toBe(0);
  });
});

describe("blackjack", () => {
  it("pays 3 to 2 to the half dollar and is not graded", () => {
    const g = run(rigged(["A", "5", "K", "K"]), ...DEAL);
    expect(g.hands[0].outcome).toBe("blackjack");
    expect(g.stack).toBe(1037.5);
    expect(g.profit).toBe(37.5);
    expect(g.decisions).toBe(0);
    expect(g.count).toBe(-2); // A, K, K and the 5
  });
  it("pushes against a dealer blackjack", () => {
    const g = run(rigged(["A", "K", "K", "A"]), ...DEAL);
    expect(g.hands[0].outcome).toBe("push");
    expect(g.stack).toBe(1000);
  });
  it("is just 21 after a split", () => {
    const g = finish(run(rigged(["A", "9", "A", "9", "K", "Q"]), ...DEAL, "split"));
    expect(g.hands.map((h) => h.outcome)).toEqual(["win", "win"]);
    expect(g.roundNet).toBe(50);
  });
});

describe("insurance", () => {
  const offered = (hole: Rank) => step(step(rigged(["10", "A", "9", hole]), { type: "deal" }), { type: "tick" });
  it("is offered against an ace and pays 2 to 1", () => {
    const g = step(offered("K"), { type: "insurance", take: true });
    expect(g.phase).toBe("result");
    expect(g.roundNet).toBe(0);
    expect(g.stack).toBe(1000);
  });
  it("is lost when the dealer has no blackjack", () => {
    const g = finish(run(step(offered("7"), { type: "insurance", take: true }), "stand"));
    expect(g.roundNet).toBe(12.5); // 19 beats 18, less the insurance
  });
  it("is graded against the true count", () => {
    expect(step(offered("7"), { type: "insurance", take: false }).decision?.right).toBe(true);
    const hot = { ...offered("7"), count: 20 };
    expect(trueCount(hot)).toBeGreaterThan(3);
    expect(step(hot, { type: "insurance", take: false }).decision?.right).toBe(false);
  });
});

describe("splitting", () => {
  it("respects the double after split setting", () => {
    const cards: Rank[] = ["8", "6", "8", "10", "3", "2"];
    expect(legalPlays(run(rigged(cards), ...DEAL, "split")).double).toBe(true);
    expect(legalPlays(run(rigged(cards, { doubleAfterSplit: false }), ...DEAL, "split")).double).toBe(false);
  });
  it("gives split aces one card each", () => {
    const g = run(rigged(["A", "6", "A", "10", "5", "6"]), ...DEAL, "split");
    expect(g.phase).toBe("dealer");
    expect(g.hands.map((h) => h.cards.length)).toEqual([2, 2]);
  });
  it("stops at four hands", () => {
    const g = run(rigged(["8", "6", "8", "10", "8", "8", "8", "8", "8", "8"]), ...DEAL, "split", "split", "split");
    expect(g.hands).toHaveLength(4);
    expect(legalPlays(g).split).toBe(false);
  });
  it("lets the player finish hands in any order", () => {
    let g = run(rigged(["8", "6", "8", "10", "2", "3"]), ...DEAL, "split", { type: "select", hand: 1 }, "stand");
    expect(g.active).toBe(0);
    g = run(g, "stand");
    expect(g.phase).toBe("dealer");
  });
});

describe("money", () => {
  it("refunds half the bet on surrender", () => {
    const g = finish(run(rigged(["10", "10", "6", "8"]), ...DEAL, "surrender"));
    expect(g.stack).toBe(987.5);
    expect(g.decision?.right).toBe(true);
  });
  it("will not double or split without the chips", () => {
    const g = run(rigged(["8", "6", "8", "10"], {}, 60, 100), ...DEAL);
    expect(legalPlays(g)).toMatchObject({ double: false, split: false, hit: true });
    expect(step(g, { type: "play", play: "double" })).toBe(g);
  });
  it("offers a rebuy only when broke", () => {
    const g = newGame(DEFAULT_RULES, 500);
    expect(step(g, { type: "rebuy" })).toBe(g);
    expect(step({ ...g, stack: 0.5 }, { type: "rebuy" }).stack).toBe(500.5);
  });
});

describe("shoe", () => {
  it("shuffles after the hand that reaches the cut card, before the next bet", () => {
    const g = rigged(["10", "10", "8", "9"]);
    const late = { ...g, shoe: g.shoe.slice(-70), count: 9 };
    const next = step(finish(run(late, ...DEAL, "stand")), { type: "next" });
    expect(next).toMatchObject({ phase: "betting", count: 0, freshShoe: true });
    expect(next.shoe).toHaveLength(312);
  });
});

describe("thousands of random hands", () => {
  for (const decks of [1, 2, 6]) {
    it(`keeps the books, the count and the cards straight with ${decks} deck(s)`, () => {
      const random = seeded(decks);
      let g = newGame({ ...DEFAULT_RULES, decks }, 5000, random);
      let rebuys = 0;
      for (let round = 0; round < 4000; round++) {
        if (g.stack < 1) {
          g = step(g, { type: "rebuy" }, random);
          rebuys++;
        }
        g = step(g, { type: "bet", amount: 1 + Math.floor(random() * 40) }, random);
        const before = g.count;
        const shoeBefore = g.shoe.length;
        g = step(g, { type: "deal" }, random);
        while (g.phase !== "result") {
          if (g.phase === "insurance") g = step(g, { type: "insurance", take: random() < 0.5 }, random);
          else if (g.phase === "player") {
            const legal = legalPlays(g);
            const options = (Object.keys(legal) as Play[]).filter((p) => legal[p]);
            const best = bestPlay(g.hands[g.active].cards, g.dealer[0].rank, g.rules, legal).play;
            expect(options).toContain(best);
            const play = random() < 0.5 ? best : options[Math.floor(random() * options.length)];
            g = step(g, { type: "play", play }, random);
          } else g = step(g, { type: "tick" }, random);
        }
        const table = [...g.dealer, ...g.hands.flatMap((h) => h.cards)];
        expect(new Set([...table, ...g.shoe].map((c) => c.id)).size).toBe(table.length + g.shoe.length);
        if (g.shoe.length === shoeBefore - table.length) {
          expect(g.count - before).toBe(table.reduce((sum, c) => sum + hiLo(c.rank), 0));
        }
        expect(g.stack).toBe(5000 * (1 + rebuys) + g.profit);
        g = step(g, { type: "next" }, random);
      }
      expect(g.right).toBeLessThanOrEqual(g.decisions);
    });
  }
});
