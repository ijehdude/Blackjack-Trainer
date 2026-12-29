import type { Decision } from "./game";
import { chartFor, upcardIndex, type RowId, type Rules } from "./strategy";

/** How the player has done on one chart cell. */
export interface CellRecord {
  right: number;
  wrong: number;
  lastRight: boolean;
}

/** Keyed by chart row and dealer column, e.g. "hard-16:8". */
export type Progress = Record<string, CellRecord>;

export const cellKey = (row: RowId, up: number) => `${row}:${up}`;

export function recordDecision(progress: Progress, decision: Decision): Progress {
  if (!decision.row) return progress;
  const key = cellKey(decision.row, upcardIndex(decision.upcard));
  const { right, wrong } = progress[key] ?? { right: 0, wrong: 0 };
  return {
    ...progress,
    [key]: {
      right: right + (decision.right ? 1 : 0),
      wrong: wrong + (decision.right ? 0 : 1),
      lastRight: decision.right,
    },
  };
}

export function summarize(progress: Progress, rules: Rules) {
  const chart = chartFor(rules);
  const records = Object.values(progress);
  return {
    cells: chart.length * 10,
    seen: records.length,
    toReview: records.filter((r) => !r.lastRight).length,
  };
}
