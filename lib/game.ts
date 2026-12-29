import { buildShoe, handTotal, hiLo, isNatural, isPair, type Card, type Random, type Rank } from "./cards";
import { explainInsurance, explainPlay } from "./explain";
import { bestPlay, type Legal, type Play, type RowId, type Rules } from "./strategy";

/**
 * "dealing" and "dealer" advance on their own: the UI sends a "tick" whenever
 * it is ready for the next card. Every other phase waits for the player.
 */
export type Phase = "betting" | "dealing" | "insurance" | "player" | "dealer" | "result";
export type Outcome = "blackjack" | "win" | "push" | "lose" | "bust" | "surrender";
export type Choice = Play | "insure" | "decline";

export interface Hand {
  cards: Card[];
  bet: number;
  doubled: boolean;
  surrendered: boolean;
  /** No more decisions on this hand. */
  done: boolean;
  outcome?: Outcome;
  /** Profit or loss once settled. */
  net?: number;
}

/** A graded decision, judged on the hand as it stood when the choice was made. */
export interface Decision {
  hand: number;
  total: string;
  upcard: Rank;
  row: RowId | null;
  chosen: Choice;
  correct: Choice;
  right: boolean;
  why: string;
}

export interface Game {
  rules: Rules;
  buyIn: number;
  phase: Phase;
  dealerName: string;
  shoe: Card[];
  /** True until the first deal from a fresh shoe. */
  freshShoe: boolean;
  dealer: Card[];
  holeHidden: boolean;
  hands: Hand[];
  active: number;
  stack: number;
  /** The wager being placed; carries over from hand to hand. */
  bet: number;
  lastBet: number;
  insurance: number;
  /** Hi-Lo running count of every card seen since the shuffle. */
  count: number;
  decision: Decision | null;
  right: number;
  decisions: number;
  /** Lifetime profit or loss at this table, not counting rebuys. */
  profit: number;
  /** Profit or loss on the hand just settled, insurance included. */
  roundNet: number;
}

export type Action =
  | { type: "bet"; amount: number }
  | { type: "deal" }
  | { type: "tick" }
  | { type: "insurance"; take: boolean }
  | { type: "play"; play: Play }
  | { type: "select"; hand: number }
  | { type: "next" }
  | { type: "rebuy" };

export const MAX_HANDS = 4;
/** The cut card: shuffle before the next hand once this share of the shoe is left. */
export const CUT_CARD = 0.25;

const DEALER_NAMES = [
  "Marcus", "Diana", "Chen", "Sofia", "Andre", "Priya", "Luca", "Zara",
  "Omar", "Elena", "Kai", "Nadia", "Remi", "Yuki", "Darius", "Isla",
];

const pickDealer = (random: Random) => DEALER_NAMES[Math.floor(random() * DEALER_NAMES.length)];

export function newGame(rules: Rules, buyIn: number, random: Random = Math.random): Game {
  return {
    rules,
    buyIn,
    phase: "betting",
    dealerName: pickDealer(random),
    shoe: buildShoe(rules.decks, [], random),
    freshShoe: true,
    dealer: [],
    holeHidden: false,
    hands: [],
    active: 0,
    stack: buyIn,
    bet: Math.min(25, buyIn),
    lastBet: 0,
    insurance: 0,
    count: 0,
    decision: null,
    right: 0,
    decisions: 0,
    profit: 0,
    roundNet: 0,
  };
}

export function legalPlays(game: Game, index = game.active): Legal {
  const hand = game.hands[index];
  const open = game.phase === "player" && !!hand && !hand.done;
  const firstTwo = open && hand.cards.length === 2;
  const canMatchBet = open && game.stack >= hand.bet;
  const isSplit = game.hands.length > 1;
  return {
    hit: open,
    stand: open,
    double: firstTwo && canMatchBet && (!isSplit || game.rules.doubleAfterSplit),
    split: firstTwo && canMatchBet && isPair(hand.cards) && game.hands.length < MAX_HANDS,
    surrender: firstTwo && !isSplit && game.rules.lateSurrender,
  };
}

export function insurancePrice(game: Game): number {
  return game.hands.length ? game.hands[0].bet / 2 : 0;
}

/** Decks not yet seen, counting the hole card while it is face down. */
export function decksLeft(game: Game): number {
  return (game.shoe.length + (game.holeHidden ? 1 : 0)) / 52;
}

export function trueCount(game: Game): number {
  return game.count / Math.max(decksLeft(game), 0.25);
}

/** The Hi-Lo true count from which insurance is worth taking. */
export function insuranceIndex(decks: number): number {
  return decks === 1 ? 1.4 : decks === 2 ? 2.4 : 3;
}

export function describeTotal(cards: readonly Card[]): string {
  const { value, soft } = handTotal(cards);
  return soft && value < 21 ? `soft ${value}` : String(value);
}

/** Advance the game. Actions that make no sense in the current phase change nothing. */
export function step(game: Game, action: Action, random: Random = Math.random): Game {
  // Work on a copy, so callers can treat every Game as immutable.
  const g: Game = {
    ...game,
    shoe: [...game.shoe],
    dealer: [...game.dealer],
    hands: game.hands.map((h) => ({ ...h, cards: [...h.cards] })),
  };

  switch (action.type) {
    case "bet":
      if (g.phase !== "betting") return game;
      g.bet = clampBet(action.amount, g.stack);
      return g;

    case "deal":
      if (g.phase !== "betting" || g.bet < 1 || g.bet > g.stack) return game;
      deal(g, random);
      return g;

    case "tick":
      if (g.phase === "dealing") afterDeal(g);
      else if (g.phase === "dealer") dealerStep(g, random);
      else return game;
      return g;

    case "insurance":
      if (g.phase !== "insurance") return game;
      decideInsurance(g, action.take);
      return g;

    case "play":
      if (!legalPlays(g)[action.play]) return game;
      decidePlay(g, action.play, random);
      return g;

    case "select":
      if (g.phase !== "player" || !g.hands[action.hand] || g.hands[action.hand].done) return game;
      g.active = action.hand;
      return g;

    case "next":
      if (g.phase !== "result") return game;
      clearTable(g, random);
      return g;

    case "rebuy":
      if (g.phase !== "betting" || g.stack >= 1) return game;
      g.stack += g.buyIn;
      g.bet = clampBet(g.lastBet || 25, g.stack);
      return g;
  }
}

const clampBet = (amount: number, stack: number) => Math.max(0, Math.min(Math.floor(amount), Math.floor(stack)));

function draw(g: Game, random: Random): Card {
  if (g.shoe.length === 0) {
    // Only reachable late in a one-deck shoe: shuffle the discards back in.
    const onTable = [...g.dealer, ...g.hands.flatMap((h) => h.cards)];
    g.shoe = buildShoe(g.rules.decks, onTable, random);
    g.count = onTable.reduce((sum, c) => sum + hiLo(c.rank), 0);
    if (g.holeHidden && g.dealer[1]) g.count -= hiLo(g.dealer[1].rank);
  }
  return g.shoe.pop()!;
}

function drawFaceUp(g: Game, random: Random): Card {
  const card = draw(g, random);
  g.count += hiLo(card.rank);
  return card;
}

function deal(g: Game, random: Random) {
  const first = drawFaceUp(g, random);
  const upcard = drawFaceUp(g, random);
  const second = drawFaceUp(g, random);
  const hole = draw(g, random);
  g.phase = "dealing";
  g.freshShoe = false;
  g.dealer = [upcard, hole];
  g.holeHidden = true;
  g.hands = [newHand([first, second], g.bet)];
  g.active = 0;
  g.stack -= g.bet;
  g.lastBet = g.bet;
  g.insurance = 0;
  g.decision = null;
  g.roundNet = 0;
}

const newHand = (cards: Card[], bet: number): Hand => ({ cards, bet, doubled: false, surrendered: false, done: false });

function afterDeal(g: Game) {
  if (g.dealer[0].rank === "A" && g.stack >= insurancePrice(g)) g.phase = "insurance";
  else peek(g);
}

/** The dealer checks for blackjack before anyone can put more money at risk. */
function peek(g: Game) {
  if (isNatural(g.dealer) || isNatural(g.hands[0].cards)) {
    revealHole(g);
    settle(g);
  } else {
    g.phase = "player";
  }
}

function revealHole(g: Game) {
  if (!g.holeHidden) return;
  g.holeHidden = false;
  g.count += hiLo(g.dealer[1].rank);
}

function grade(g: Game, decision: Omit<Decision, "right" | "upcard" | "hand" | "total">) {
  const right = decision.chosen === decision.correct;
  g.decision = {
    ...decision,
    right,
    hand: g.active,
    total: describeTotal(g.hands[g.active].cards),
    upcard: g.dealer[0].rank,
  };
  g.decisions++;
  if (right) g.right++;
}

function decideInsurance(g: Game, take: boolean) {
  const worthIt = trueCount(g) >= insuranceIndex(g.rules.decks);
  grade(g, {
    row: null,
    chosen: take ? "insure" : "decline",
    correct: worthIt ? "insure" : "decline",
    why: explainInsurance(worthIt),
  });
  if (take) {
    g.insurance = insurancePrice(g);
    g.stack -= g.insurance;
  }
  peek(g);
}

function decidePlay(g: Game, play: Play, random: Random) {
  const hand = g.hands[g.active];
  const upcard = g.dealer[0].rank;
  const legal = legalPlays(g);
  const advice = bestPlay(hand.cards, upcard, g.rules, legal);
  grade(g, {
    row: advice.row,
    chosen: play,
    correct: advice.play,
    why: explainPlay(hand.cards, upcard, g.rules, legal, advice),
  });

  switch (play) {
    case "stand":
      hand.done = true;
      break;
    case "surrender":
      hand.surrendered = true;
      hand.done = true;
      break;
    case "hit":
      hand.cards.push(drawFaceUp(g, random));
      hand.done = handTotal(hand.cards).value >= 21;
      break;
    case "double":
      g.stack -= hand.bet;
      hand.bet *= 2;
      hand.doubled = true;
      hand.cards.push(drawFaceUp(g, random));
      hand.done = true;
      break;
    case "split": {
      g.stack -= hand.bet;
      const [a, b] = hand.cards;
      const pair = [newHand([a], hand.bet), newHand([b], hand.bet)];
      g.hands.splice(g.active, 1, ...pair);
      for (const h of pair) {
        h.cards.push(drawFaceUp(g, random));
        // Split aces get one card each; any other 21 has nothing left to decide.
        h.done = a.rank === "A" || handTotal(h.cards).value === 21;
      }
      break;
    }
  }

  if (g.hands[g.active].done) {
    const next = g.hands.findIndex((h) => !h.done);
    if (next >= 0) g.active = next;
    else g.phase = "dealer";
  }
}

const isBust = (hand: Hand) => handTotal(hand.cards).value > 21;

function dealerStep(g: Game, random: Random) {
  const contested = g.hands.some((h) => !h.surrendered && !isBust(h));
  if (g.holeHidden) {
    revealHole(g);
    if (!contested) settle(g);
  } else if (handTotal(g.dealer).value < 17) {
    // Stands on every 17, soft ones included.
    g.dealer.push(drawFaceUp(g, random));
  } else {
    settle(g);
  }
}

function settle(g: Game) {
  const dealerNatural = isNatural(g.dealer);
  const dealer = handTotal(g.dealer).value;
  let net = 0;

  for (const hand of g.hands) {
    const { value } = handTotal(hand.cards);
    const natural = g.hands.length === 1 && isNatural(hand.cards);
    if (hand.surrendered) hand.outcome = "surrender";
    else if (value > 21) hand.outcome = "bust";
    else if (natural) hand.outcome = dealerNatural ? "push" : "blackjack";
    else if (dealerNatural) hand.outcome = "lose";
    else if (dealer > 21 || value > dealer) hand.outcome = "win";
    else hand.outcome = value === dealer ? "push" : "lose";

    hand.net = hand.bet * PAYS[hand.outcome];
    hand.done = true;
    g.stack += hand.bet + hand.net;
    net += hand.net;
  }

  if (g.insurance > 0) {
    if (dealerNatural) {
      g.stack += g.insurance * 3;
      net += g.insurance * 2;
    } else {
      net -= g.insurance;
    }
  }

  g.roundNet = net;
  g.profit += net;
  g.phase = "result";
}

const PAYS: Record<Outcome, number> = { blackjack: 1.5, win: 1, push: 0, surrender: -0.5, lose: -1, bust: -1 };

function clearTable(g: Game, random: Random) {
  g.phase = "betting";
  g.dealer = [];
  g.holeHidden = false;
  g.hands = [];
  g.active = 0;
  g.insurance = 0;
  g.decision = null;
  g.dealerName = pickDealer(random);
  g.bet = clampBet(g.lastBet, g.stack);
  // Shuffle here rather than on the deal, so the count is right when betting.
  if (g.shoe.length <= g.rules.decks * 52 * CUT_CARD) {
    g.shoe = buildShoe(g.rules.decks, [], random);
    g.freshShoe = true;
    g.count = 0;
  }
}

/** The card value the dealer's hand is worth as far as the player can see. */
export function visibleDealerTotal(game: Game): string {
  return describeTotal(game.holeHidden ? game.dealer.slice(0, 1) : game.dealer);
}

