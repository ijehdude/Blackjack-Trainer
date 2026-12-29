import { money } from "@/lib/format";
import type { Game } from "@/lib/game";
import { dispatch } from "@/lib/store";
import { Chip, CHIPS, ChipStack } from "./Chip";
import { TablePrint } from "./Table";

export default function Betting({ game }: { game: Game }) {
  const { bet, stack, lastBet } = game;
  const broke = stack < 1;
  const setBet = (amount: number) => dispatch({ type: "bet", amount });

  return (
    <main className="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col px-3">
      <p className="pt-2.5 text-center font-medium">
        {game.dealerName} is dealing
        {game.freshShoe && <span className="block text-print/80">New shoe. The count starts at zero.</span>}
      </p>

      <div className="flex min-h-0 flex-1 flex-col items-center justify-evenly overflow-hidden">
        <TablePrint />
        <div className="flex flex-col items-center gap-2">
          <div className="grid size-28 place-items-center rounded-full border-2 border-print/55 pt-4">
            {bet > 0 ? <ChipStack amount={bet} /> : <span className="pb-4 text-print/80">Your bet</span>}
          </div>
          <p className="h-8 text-2xl font-bold leading-8" aria-live="polite">
            {bet > 0 && money(bet)}
          </p>
        </div>
      </div>

      {broke ? (
        <div className="pb-safe flex flex-col gap-3 pt-2">
          <p className="text-center text-lg font-medium">You&rsquo;re out of chips.</p>
          <button type="button" onClick={() => dispatch({ type: "rebuy" })} className="btn btn-paper h-14 text-lg">
            Buy in again for {money(game.buyIn)}
          </button>
        </div>
      ) : (
        <div className="pb-safe flex flex-col gap-3 pt-2">
          <div className="mx-auto flex w-full max-w-md justify-between gap-1">
            {CHIPS.map((value) => (
              <button
                key={value}
                type="button"
                aria-label={`Add ${money(value)}`}
                disabled={bet + value > stack}
                onClick={() => setBet(bet + value)}
                className="min-w-0 flex-1 transition hover:enabled:-translate-y-0.5 active:enabled:scale-95 disabled:opacity-30"
              >
                <Chip value={value} className="mx-auto w-full max-w-13" />
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" disabled={bet === 0} onClick={() => setBet(0)} className="btn btn-line h-11">
              Clear
            </button>
            <button
              type="button"
              disabled={!lastBet || bet === lastBet || lastBet > stack}
              onClick={() => setBet(lastBet)}
              className="btn btn-line h-11"
            >
              {lastBet ? `Repeat ${money(lastBet)}` : "Repeat last bet"}
            </button>
          </div>
          <button
            type="button"
            disabled={bet < 1}
            onClick={() => dispatch({ type: "deal" })}
            className="btn btn-paper h-14 text-lg"
          >
            Deal
          </button>
        </div>
      )}
    </main>
  );
}
