import { describe, expect, it } from "vitest";
import { chartFor, UPCARDS, type Cell, type Rules } from "@/lib/strategy";
import { createSolver, type Values } from "../solver";

/** Fails for any chart cell where another play is worth more. */
export function checkCharts(decks: number) {
  const solver = createSolver(decks);
  const worth = (v: Values, play: Cell["play"]) => (play === "surrender" ? -0.5 : (v[play] ?? -Infinity));

  for (const doubleAfterSplit of [true, false]) {
    for (const lateSurrender of [true, false]) {
      const rules: Rules = { decks, doubleAfterSplit, lateSurrender };
      describe(`${decks} deck, DAS ${doubleAfterSplit}, surrender ${lateSurrender}`, () => {
        it("recommends the most valuable play in every cell", () => {
          const mistakes: string[] = [];
          let checked = 0;
          for (const row of chartFor(rules)) {
            const n = Number(row.id.split("-")[1]);
            row.cells.forEach((cell, i) => {
              const up = i === 9 ? 1 : i + 2;
              const rank = n === 11 ? 1 : n;
              const v =
                row.group === "pair"
                  ? solver.hand([rank, rank], up, doubleAfterSplit)
                  : solver.row(n, row.group === "soft", up);
              const allowed: Cell["play"][] = ["hit", "stand", "double"];
              if (row.group === "pair") allowed.push("split");
              if (lateSurrender) allowed.push("surrender");
              const best = Math.max(...allowed.map((p) => worth(v, p)));
              const where = `${row.label} vs ${UPCARDS[i]}`;
              if (worth(v, cell.play) < best - 1e-9) mistakes.push(`${where}: ${cell.play}`);
              if (cell.otherwise && worth(v, cell.otherwise) < Math.max(v.hit, v.stand) - 1e-9) {
                mistakes.push(`${where}: otherwise ${cell.otherwise}`);
              }
              checked++;
            });
          }
          expect(mistakes).toEqual([]);
          expect(checked).toBe(290);
        });
      });
    }
  }
}
