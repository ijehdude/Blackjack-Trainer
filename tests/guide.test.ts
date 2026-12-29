import { expect, it } from "vitest";
import { GUIDE } from "@/lib/guide";
import { isPair, type Card } from "@/lib/cards";
import { PLAYS } from "@/lib/format";
import { bestPlay, DECK_OPTIONS } from "@/lib/strategy";

it("only shows guide examples that are right for every deck count", () => {
  for (const decks of DECK_OPTIONS)
    for (const doubleAfterSplit of [true, false])
      for (const play of PLAYS)
        for (const { cards, upcard } of GUIDE[play].examples) {
          const hand = cards.map((rank, id): Card => ({ id, rank, suit: "heart" }));
          const legal = { hit: true, stand: true, double: true, split: isPair(hand), surrender: true };
          const rules = { decks, doubleAfterSplit, lateSurrender: true };
          expect(bestPlay(hand, upcard, rules, legal).play, `${cards} vs ${upcard}, ${decks} deck`).toBe(play);
        }
});
