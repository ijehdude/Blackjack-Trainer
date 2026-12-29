import type { Play } from "./strategy";

/** "$1,037.50", dropping the cents when there are none. */
export function money(amount: number): string {
  const cents = Number.isInteger(amount) ? 0 : 2;
  return `$${Math.abs(amount).toLocaleString("en-US", { minimumFractionDigits: cents, maximumFractionDigits: cents })}`;
}

export function signed(n: number, format: (n: number) => string = (v) => String(Math.abs(v))): string {
  return `${n > 0 ? "+" : n < 0 ? "\u2212" : ""}${format(n)}`;
}

export const PLAY_LABEL: Record<Play, string> = {
  hit: "Hit",
  stand: "Stand",
  double: "Double",
  split: "Split",
  surrender: "Surrender",
};

/** The single letters printed on strategy cards. */
export const PLAY_LETTER: Record<Play, string> = { hit: "H", stand: "S", double: "D", split: "P", surrender: "R" };

export const PLAYS: Play[] = ["hit", "stand", "double", "split", "surrender"];
