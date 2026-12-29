import { handTotal, rankValue, type Card, type Rank } from "./cards";
import { chartRow, upcardIndex, type Advice, type Legal, type Rules } from "./strategy";

/** How often the dealer busts for each upcard, in percent (six decks, no blackjack). */
export const DEALER_BUST: Record<number, number> = {
  2: 35, 3: 37, 4: 40, 5: 42, 6: 42, 7: 26, 8: 24, 9: 23, 10: 23, 11: 17,
};

/** "an ace", "an 8", "a 10" */
export function withArticle(rank: Rank): string {
  const value = rankValue(rank);
  if (value === 11) return "an ace";
  return value === 8 ? "an 8" : `a ${value}`;
}

/** One or two sentences on why `advice.play` is right for this hand. */
export function explainPlay(
  cards: readonly Card[],
  upcard: Rank,
  rules: Rules,
  legal: Legal,
  { play, row }: Advice,
): string {
  const { value, soft } = handTotal(cards);
  const up = rankValue(upcard);
  const shown = withArticle(upcard);
  const dealerBusts = `the dealer busts about ${DEALER_BUST[up]}% of the time showing ${shown}`;

  if (play === "surrender") {
    return "You would win this hand less than one time in four. Giving up half the bet costs less than playing on.";
  }

  if (row?.startsWith("pair")) {
    const n = rankValue(cards[0].rank);
    const reason = explainPair(n, up, shown, dealerBusts, play, rules);
    if (reason) return reason;
  }

  const chartPlay = row ? chartRow(rules, row).cells[upcardIndex(upcard)].play : play;
  const wouldDouble = chartPlay === "double" && !legal.double;

  if (soft) {
    if (play === "double") return `One card can't bust you, and ${dealerBusts}. Get more money out.`;
    if (play === "stand") {
      if (value >= 19) return `Soft ${value} wins most hands as it is.`;
      if (wouldDouble) return `With two cards you would double. Otherwise 18 is strong enough to stand against ${shown}.`;
      if (up === 7) return "18 beats the 17 a dealer 7 makes most often.";
      return `18 holds up against ${shown}, and a hit is more likely to hurt it than help.`;
    }
    if (wouldDouble) return "With two cards you would double. Otherwise hit, because one card can't bust you.";
    if (value === 18) return `18 is behind against ${shown}. One card can't bust you, so try to improve.`;
    return `One card can't bust you, and ${value} only wins if the dealer busts.`;
  }

  if (play === "double") {
    if (value === 11) return "Nearly a third of the cards turn 11 into 21. Get more money out.";
    if (value === 10) return "Tens and aces leave you on 20 or 21. Get more money out.";
    return `One good card is enough, and ${dealerBusts}. Get more money out.`;
  }
  if (play === "stand") {
    if (value >= 17) return `A hit would bust you about ${Math.round(((value - 8) / 13) * 100)}% of the time.`;
    return `Let the dealer take the risk: ${dealerBusts}.`;
  }
  if (wouldDouble) return "With two cards you would double. Otherwise hit, because no card can bust you.";
  if (value === 10 || value === 11) return `Not strong enough to double against ${shown}, but no card can bust you.`;
  if (value < 12) return "No card can bust you, so a hit can only help.";
  if (up <= 6) return `Only a ten-value card busts 12, and ${shown} isn't weak enough to wait on.`;
  return `Standing on ${value} only wins if the dealer busts, and ${dealerBusts}.`;
}

function explainPair(
  n: number,
  up: number,
  shown: string,
  dealerBusts: string,
  play: Advice["play"],
  rules: Rules,
): string | null {
  if (play === "split") {
    if (n === 11) return "Each ace starts a new hand at 11. Together they only make a soft 12.";
    if (n === 8) return "16 is the worst total in the game. Two hands starting from 8 do better.";
    if (n === 9 && up === 8) return "18 only ties the 18 a dealer 8 makes most often. Two hands starting from 9 do better.";
    if (n === 9 && up === 9) return "18 loses to the 19 a dealer 9 makes most often. Two hands starting from 9 do better.";
    if (up <= 6) return `Two hands starting from ${n} beat one hand of ${n * 2} here, and ${dealerBusts}.`;
    return `Against ${shown}, two hands starting from ${n} do better than one hand of ${n * 2}.`;
  }
  if (n === 10) return "20 wins most hands as it is. Don't trade it for two unsure ones.";
  if (n === 9) {
    if (up === 7) return "18 already beats the 17 a dealer 7 makes most often.";
    return `Splitting puts more money out against ${shown}, one of the dealer's best cards. Keep the 18.`;
  }
  if (n === 7 && play === "stand") return "Two of the four 7s are already in your hand, so hitting this 14 rarely makes 21.";
  if (n === 5) {
    return play === "double"
      ? "Two 5s make a hard 10, which is worth doubling. Never split them."
      : `Two 5s make a hard 10. Against ${shown} that isn't strong enough to double, so hit.`;
  }
  if (play !== "hit") return null;
  if (n === 4 && up <= 7) return "A total of 8 is a better start than two hands starting from 4.";
  if (up <= 7 && !rules.doubleAfterSplit) {
    return `Without doubling after a split, two hands starting from ${n} aren't worth a second bet here.`;
  }
  return `Against ${shown}, splitting puts a second bet on a weak hand. Take a card instead.`;
}

export function explainInsurance(take: boolean): string {
  return take
    ? "At this count, tens make up more than a third of the cards left, so 2 to 1 is a good price."
    : "Insurance only pays off if the hole card is a ten, and at this count that happens less than a third of the time.";
}
