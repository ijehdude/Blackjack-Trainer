"use client";

import { useState } from "react";
import { PLAY_LABEL, PLAY_LETTER, PLAYS } from "@/lib/format";
import { summarize, type Progress } from "@/lib/progress";
import { actions } from "@/lib/store";
import type { Rules } from "@/lib/strategy";
import StrategyCard, { PLAY_BG } from "./StrategyCard";

interface CardPanelProps {
  rules: Rules;
  progress: Progress;
  onClose?: () => void;
}

/** The player's own strategy card: how they have done so far, or the answers. */
export default function CardPanel({ rules, progress, onClose }: CardPanelProps) {
  const [view, setView] = useState<"progress" | "plays">("progress");
  const [confirming, setConfirming] = useState(false);
  const { cells, seen, toReview } = summarize(progress, rules);

  return (
    <div className="flex h-full min-h-0 flex-col gap-2 rounded-xl bg-paper p-3 text-ink">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold leading-none">Your strategy card</h2>
        {onClose && (
          <button type="button" onClick={onClose} className="btn h-9 bg-ink/10 px-4 text-sm">
            Close
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 rounded-lg bg-ink/10 p-0.5 text-sm font-semibold">
        {(["progress", "plays"] as const).map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={view === v}
            onClick={() => setView(v)}
            className={`h-8 rounded-md ${view === v ? "bg-paper shadow-sm" : "text-ink/65"}`}
          >
            {v === "progress" ? "My progress" : "Show answers"}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <StrategyCard rules={rules} progress={view === "progress" ? progress : undefined} />
      </div>

      <div className="flex min-h-6 items-center justify-between gap-3 text-xs">
        {view === "plays" ? (
          <Legend />
        ) : (
          <>
            <p className="font-medium text-ink/75">
              {seen === 0
                ? "Each hand you play fills in a square."
                : `${seen} of ${cells} seen${toReview ? `, ${toReview} to review` : ", none to review"}`}
            </p>
            {seen > 0 && (
              <button
                type="button"
                className="shrink-0 font-semibold underline underline-offset-2"
                onBlur={() => setConfirming(false)}
                onClick={() => {
                  if (confirming) actions.clearProgress();
                  setConfirming(!confirming);
                }}
              >
                {confirming ? "Tap again to clear" : "Clear progress"}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export function Legend() {
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold">
      {PLAYS.map((play) => (
        <li key={play} className="flex items-center gap-1">
          <span className={`grid size-4 place-items-center rounded-[3px] text-[0.65rem] ${PLAY_BG[play]}`}>
            {PLAY_LETTER[play]}
          </span>
          {PLAY_LABEL[play]}
        </li>
      ))}
    </ul>
  );
}
