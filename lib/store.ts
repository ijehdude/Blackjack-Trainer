import { useSyncExternalStore } from "react";
import { newGame, step, type Action, type Game } from "./game";
import { recordDecision, type Progress } from "./progress";
import { DEFAULT_RULES, type Rules } from "./strategy";

export interface App {
  version: 1;
  rules: Rules;
  buyIn: number;
  game: Game | null;
  /** False while on the setup screen, even if a table is waiting. */
  seated: boolean;
  showCount: boolean;
  progress: Progress;
}

const KEY = "blackjack-trainer";
const INITIAL: App = {
  version: 1,
  rules: DEFAULT_RULES,
  buyIn: 1000,
  game: null,
  seated: false,
  showCount: false,
  progress: {},
};

let app: App | undefined;
const listeners = new Set<() => void>();

function load(): App {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as App | null;
    if (saved?.version === 1) return { ...INITIAL, ...saved };
  } catch {
    // Unreadable or blocked storage: start fresh.
  }
  return INITIAL;
}

const getSnapshot = () => (app ??= load());

function update(change: Partial<App>) {
  app = { ...getSnapshot(), ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(app));
  } catch {
    // Private browsing or a full disk: the game still works, it just won't be remembered.
  }
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

/** The whole app state, or undefined on the server and during hydration. */
export function useApp(): App | undefined {
  return useSyncExternalStore(subscribe, getSnapshot, () => undefined);
}

export function dispatch(action: Action) {
  const { game, progress } = getSnapshot();
  if (!game) return;
  const next = step(game, action);
  if (next === game) return;
  const graded = next.decision && next.decision !== game.decision ? next.decision : null;
  update({ game: next, progress: graded ? recordDecision(progress, graded) : progress });
}

export const actions = {
  setRules: (rules: Partial<Rules>) => update({ rules: { ...getSnapshot().rules, ...rules } }),
  setBuyIn: (buyIn: number) => update({ buyIn }),
  startTable: () => {
    const { rules, buyIn } = getSnapshot();
    update({ game: newGame(rules, buyIn), seated: true });
  },
  leaveTable: () => update({ seated: false }),
  // The table keeps the rules it was opened with, so show those again.
  resumeTable: () => update({ seated: true, rules: getSnapshot().game?.rules ?? getSnapshot().rules }),
  toggleCount: () => update({ showCount: !getSnapshot().showCount }),
  clearProgress: () => update({ progress: {} }),
};
