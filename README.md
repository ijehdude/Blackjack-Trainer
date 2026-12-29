# Blackjack Strategy Trainer

Play blackjack and learn the right play for every hand. Every decision is graded as you make it, with the reason and the line of the strategy chart it came from. Built for phones first, and it works on desktop too.

## What it does

- **Grades every decision**, not just the last one of each hand: hit, stand, double, split, surrender and insurance.
- **Your strategy card** fills in as you play, so you can see which of the 290 hands you know and which to review. Progress is saved in the browser.
- **The right chart for your table.** Strategy changes with the number of decks, late surrender and double after split, and so do the grades and the guide.
- **Card counting practice.** Keep the Hi-Lo count in your head, then tap "Show the count" to check yourself.
- **Picks up where you left off** after a refresh or a visit to the guide.

## Table rules

| Rule | |
|---|---|
| Decks | 1, 2, 4, 6 or 8, shuffled with a quarter of the shoe left |
| Dealer | Stands on all 17s, checks for blackjack under an ace or ten |
| Blackjack | Pays 3 to 2 |
| Insurance | Pays 2 to 1 |
| Splitting | Any two cards of equal value, up to four hands. Split aces get one card each |
| Double after split | On or off |
| Late surrender | On or off |

Insurance is graded against the count: worth taking from a true count of +3 (+2.4 with two decks, +1.4 with one).

On a keyboard: `H` hit, `S` stand, `D` double, `P` split, `R` surrender, `Enter` to deal.

## Development

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # rules engine and strategy charts
npm run typecheck
npm run lint
npm run build
```

Needs Node 22.12 or later. Built with Next.js, React, TypeScript and Tailwind CSS. Pushing to `main` deploys to Vercel.

## How it fits together

```
lib/
  cards.ts       Cards, shoe, hand totals, Hi-Lo values
  strategy.ts    Strategy charts and the best play for a hand
  explain.ts     Why a play is right
  game.ts        The rules engine: step(game, action) returns the next game
  progress.ts    Results for each square of the chart
  store.ts       App state, saved to localStorage
components/      The table, betting, setup and strategy card
app/             The game (/) and the guide (/guide)
tests/
  solver.ts      Works out the value of every play from the cards in the shoe
  charts/        Checks every chart square against the solver
```

The charts are checked, not just typed in. `tests/solver.ts` computes the expected value of each play independently, and the tests fail if any square of any chart recommends something worse than the best one.
