import { Fragment } from "react";
import { PLAY_LABEL, PLAY_LETTER } from "@/lib/format";
import { cellKey, type Progress } from "@/lib/progress";
import { chartFor, UPCARDS, type ChartRow, type Group, type Play, type Rules } from "@/lib/strategy";

/** Written out in full so Tailwind can find them. */
export const PLAY_BG: Record<Play, string> = {
  hit: "bg-hit",
  stand: "bg-stand",
  double: "bg-double",
  split: "bg-split",
  surrender: "bg-surrender",
};

const GROUP_LABEL: Record<Group, string> = { hard: "Hard totals", soft: "Soft totals", pair: "Pairs" };

interface StrategyCardProps {
  rules: Rules;
  /** Dim every play but this one. */
  only?: Play | null;
  /** Show how the player has done on each hand instead of the answers. */
  progress?: Progress;
}

/** The whole chart. It stretches to fill its container, like a printed card. */
export default function StrategyCard({ rules, only = null, progress }: StrategyCardProps) {
  const chart = chartFor(rules);
  return (
    <table className="h-full w-full table-fixed border-separate border-spacing-[1.5px] text-center text-[0.72rem] font-semibold leading-none text-ink">
      <caption className="sr-only">
        {progress ? "Your results for each hand" : "Basic strategy"}, by your hand and the dealer&rsquo;s upcard
      </caption>
      <thead className="sticky top-0 bg-paper">
        <tr>
          <th scope="col" className="w-[12%] text-left text-[0.62rem] font-medium">
            <span className="sr-only">Your hand</span>
          </th>
          {UPCARDS.map((up) => (
            <th key={up} scope="col" className="h-4 font-bold">
              {up}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {chart.map((row, i) => (
          <Fragment key={row.id}>
            {row.group !== chart[i - 1]?.group && (
              <tr>
                <th scope="colgroup" colSpan={11} className="h-4 pt-0.5 text-left text-[0.68rem] font-bold text-ink/65">
                  {GROUP_LABEL[row.group]}
                </th>
              </tr>
            )}
            <tr>
              <th scope="row" className="h-[0.82rem] text-left font-semibold tabular-nums">
                {row.label}
              </th>
              {row.cells.map((cell, up) =>
                progress ? (
                  <ProgressCell key={up} record={progress[cellKey(row.id, up)]} />
                ) : (
                  <PlayCell key={up} play={cell.play} dim={only !== null && cell.play !== only} />
                ),
              )}
            </tr>
          </Fragment>
        ))}
      </tbody>
    </table>
  );
}

function PlayCell({ play, dim, here }: { play: Play; dim?: boolean; here?: boolean }) {
  return (
    <td
      className={`rounded-[3px] ${dim ? "bg-ink/5 text-ink/25" : PLAY_BG[play]} ${here ? "outline-2 outline-ink" : ""}`}
    >
      <span aria-hidden>{PLAY_LETTER[play]}</span>
      <span className="sr-only">{PLAY_LABEL[play]}</span>
    </td>
  );
}

function ProgressCell({ record }: { record?: Progress[string] }) {
  if (!record) return <td className="rounded-[3px] bg-ink/7"><span className="sr-only">Not seen</span></td>;
  return record.lastRight ? (
    <td className="rounded-[3px] bg-felt text-paper">
      <span aria-hidden>✓</span>
      <span className="sr-only">Right last time</span>
    </td>
  ) : (
    <td className="rounded-[3px] bg-wrong text-paper">
      <span aria-hidden>✗</span>
      <span className="sr-only">Wrong last time</span>
    </td>
  );
}

/** One line of the chart with the dealer's card marked. */
export function ChartStrip({ row, up }: { row: ChartRow; up: number }) {
  return (
    <table className="w-full table-fixed border-separate border-spacing-x-[2px] border-spacing-y-0 text-center text-xs font-bold leading-none text-ink">
      <caption className="sr-only">The chart row for this hand</caption>
      <thead>
        <tr className="text-[0.62rem] font-semibold text-ink/65">
          <th scope="col" className="w-[13%]">
            <span className="sr-only">Your hand</span>
          </th>
          {UPCARDS.map((label, i) => (
            <th key={label} scope="col" className={`h-3 ${i === up ? "font-bold text-ink" : "font-medium"}`}>
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        <tr className="h-[1.15rem]">
          <th scope="row" className="text-left">
            {row.label}
          </th>
          {row.cells.map((cell, i) => (
            <PlayCell key={i} play={cell.play} here={i === up} />
          ))}
        </tr>
      </tbody>
    </table>
  );
}
