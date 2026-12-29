import { money, signed } from "@/lib/format";
import { CUT_CARD, decksLeft, trueCount, type Game } from "@/lib/game";
import { actions } from "@/lib/store";

interface TopBarProps {
  game: Game;
  showCount: boolean;
  onOpenCard: () => void;
}

export default function TopBar({ game, showCount, onOpenCard }: TopBarProps) {
  const { profit, right, decisions } = game;
  const left = decksLeft(game);
  const tone = profit > 0 ? "text-stand" : profit < 0 ? "text-surrender" : "text-print/75";

  return (
    <header className="bg-rail">
      <div className="mx-auto flex h-13 max-w-2xl items-center gap-4 px-3 narrow:gap-2">
        <button type="button" onClick={actions.leaveTable} className="btn btn-line h-9 px-3 text-sm">
          Leave
        </button>
        <dl className="flex min-w-0 flex-1 justify-around gap-3 leading-tight">
          <Stat label="Chips" value={money(game.stack)}>
            <span className={tone}>{profit === 0 ? "Even" : signed(profit, money)}</span>
          </Stat>
          <Stat label="Correct" value={decisions ? `${Math.round((right / decisions) * 100)}%` : "\u2013"}>
            <span className="text-print/75">
              {decisions ? `${right} of ${decisions}` : "No plays"}
              <span className="narrow:hidden">{decisions ? " correct" : " yet"}</span>
            </span>
          </Stat>
        </dl>
        <button type="button" onClick={onOpenCard} className="btn btn-paper h-9 px-3 text-sm lg:hidden">
          My card
        </button>
      </div>

      <div className="border-t border-print/10">
        <div className="mx-auto flex h-9 max-w-2xl items-center justify-between gap-3 px-3 text-sm">
          <button
            type="button"
            aria-pressed={showCount}
            onClick={actions.toggleCount}
            className="flex h-9 items-center gap-2.5 font-medium"
          >
            {showCount ? (
              <>
                <span>
                  Running <b className="font-bold">{signed(game.count)}</b>
                </span>
                <span>
                  True <b className="font-bold">{signed(trueCount(game), (n) => Math.abs(n).toFixed(1))}</b>
                </span>
                <span className="text-print/75 underline underline-offset-2">Hide</span>
              </>
            ) : (
              <span className="text-print/75 underline underline-offset-2">Show the count</span>
            )}
          </button>
          <div className="flex items-center gap-2 text-print/75">
            <span className="relative h-1.5 w-16 overflow-hidden rounded-full bg-print/20" aria-hidden>
              <span
                className="absolute inset-y-0 left-0 bg-print transition-[width]"
                style={{ width: `${(left / game.rules.decks) * 100}%` }}
              />
              <span className="absolute inset-y-0 w-0.5 bg-surrender" style={{ left: `${CUT_CARD * 100}%` }} />
            </span>
            {left.toFixed(1)} decks left
          </div>
        </div>
      </div>
    </header>
  );
}

function Stat({ label, value, children }: { label: string; value: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="sr-only">{label}</dt>
      <dd className="flex flex-col">
        <span className="truncate text-lg font-bold leading-tight">{value}</span>
        <span className="truncate text-xs font-medium">{children}</span>
      </dd>
    </div>
  );
}
