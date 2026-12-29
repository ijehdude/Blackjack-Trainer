import { money } from "@/lib/format";
import { describeTotal, type Hand, type Outcome } from "@/lib/game";
import PlayingCard from "./PlayingCard";

const OUTCOME: Record<Outcome, string> = {
  blackjack: "Blackjack",
  win: "Win",
  push: "Push",
  lose: "Lose",
  bust: "Bust",
  surrender: "Surrendered",
};

const OUTCOME_BG: Record<Outcome, string> = {
  blackjack: "bg-split",
  win: "bg-stand",
  push: "bg-print",
  lose: "bg-surrender",
  bust: "bg-surrender",
  surrender: "bg-surrender",
};

interface HandViewProps {
  hand: Hand;
  index: number;
  /** The player split, so there are several hands to tell apart. */
  split: boolean;
  active: boolean;
  onSelect?: () => void;
}

export default function HandView({ hand, index, split, active, onSelect }: HandViewProps) {
  const body = (
    <>
      <div className="fan">
        {hand.cards.map((card, i) => (
          <div key={card.id}>
            <PlayingCard
              rank={card.rank}
              suit={card.suit}
              // The first deal alternates with the dealer. A split hand's first card is already on the table.
              dealDelay={split && i === 0 ? null : i < 2 ? i * (split ? 120 : 240) : 0}
            />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex min-h-6 flex-wrap items-center justify-center gap-x-2 leading-tight">
        <span className={`font-bold ${split ? "text-base" : "text-xl"}`}>{describeTotal(hand.cards)}</span>
        {hand.outcome ? (
          <span className={`rounded-md px-2 py-0.5 text-sm font-bold text-ink ${OUTCOME_BG[hand.outcome]}`}>
            {OUTCOME[hand.outcome]}
          </span>
        ) : (
          <span className="text-sm font-medium text-print/80">
            {money(hand.bet)}
            {hand.doubled && " doubled"}
          </span>
        )}
      </div>
    </>
  );

  if (!split) return <div className="w-full">{body}</div>;

  const frame = `split-hand min-w-0 flex-1 rounded-xl px-1.5 pb-1 pt-1.5 ${
    active ? "bg-felt-deep/70 outline-2 outline-split" : hand.done && !hand.outcome ? "opacity-60" : ""
  }`;
  return onSelect ? (
    <button type="button" onClick={onSelect} aria-label={`Play hand ${index + 1}`} className={frame}>
      {body}
    </button>
  ) : (
    <div className={frame} aria-current={active || undefined}>
      {body}
    </div>
  );
}
