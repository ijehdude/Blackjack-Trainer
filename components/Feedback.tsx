import { rankValue } from "@/lib/cards";
import { PLAY_LABEL } from "@/lib/format";
import type { Choice, Decision } from "@/lib/game";
import { chartRow, upcardIndex, type Rules } from "@/lib/strategy";
import { ChartStrip } from "./StrategyCard";

const DO: Record<Choice, string> = {
  hit: "hit", stand: "stand", double: "double", split: "split", surrender: "surrender",
  insure: "take insurance", decline: "no insurance",
};

/** The verdict on the last decision, with the line of the chart it came from. */
export default function Feedback({ decision, rules, split }: { decision: Decision; rules: Rules; split: boolean }) {
  const { right, chosen, correct, row, upcard, total, why, hand } = decision;
  const verdict = right
    ? `Correct: ${DO[chosen]}`
    : correct in PLAY_LABEL
      ? `Wrong: ${DO[correct]}, don\u2019t ${DO[chosen]}`
      : `Wrong: ${DO[correct]}`;

  return (
    <div role="status" className="flex h-full animate-rise flex-col gap-1 rounded-xl bg-paper px-3 py-2 text-ink">
      <div className="flex items-baseline justify-between gap-2">
        <p className={`font-bold leading-tight ${right ? "text-felt" : "text-wrong"}`}>
          <span aria-hidden>{right ? "✓ " : "✗ "}</span>
          {verdict}
        </p>
        <p className="shrink-0 text-xs font-medium text-ink/65 narrow:hidden">
          {split && `Hand ${hand + 1}: `}
          {total} vs {upcard === "A" ? "ace" : rankValue(upcard)}
        </p>
      </div>
      <p className="text-[0.84rem] leading-[1.15rem] narrow:text-xs">{why}</p>
      {row && (
        <div className="mt-auto">
          <ChartStrip row={chartRow(rules, row)} up={upcardIndex(upcard)} />
        </div>
      )}
    </div>
  );
}
