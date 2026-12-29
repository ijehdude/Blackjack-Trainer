"use client";

import Link from "next/link";
import { useState } from "react";
import { money } from "@/lib/format";
import { actions, type App } from "@/lib/store";
import { DECK_OPTIONS } from "@/lib/strategy";
import { Legend } from "./CardPanel";
import FeltPrint from "./FeltPrint";
import StrategyCard from "./StrategyCard";

const BUY_INS = [500, 1000, 2500, 5000];
const MIN_BUY_IN = 100;
const MAX_BUY_IN = 1_000_000;

export default function Setup({ app }: { app: App }) {
  const { rules, buyIn, game } = app;
  const [typed, setTyped] = useState(String(buyIn));
  const valid = Number(typed) >= MIN_BUY_IN && Number(typed) <= MAX_BUY_IN;

  function chooseBuyIn(text: string) {
    const digits = text.replace(/\D/g, "").slice(0, 7);
    setTyped(digits);
    if (Number(digits) >= MIN_BUY_IN && Number(digits) <= MAX_BUY_IN) actions.setBuyIn(Number(digits));
  }

  return (
    <div className="screen mx-auto grid max-w-6xl lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-10 lg:px-8">
      <main className="pb-safe mx-auto flex min-h-0 w-full max-w-md flex-col overflow-y-auto px-5 pt-2 lg:justify-center">
        <h1>
          <FeltPrint title="Blackjack trainer" subtitle="Learn the right play for every hand" className="mx-auto w-full short:max-w-72" />
        </h1>

        <div className="mt-3 flex flex-col gap-5 short:mt-1 short:gap-3">
          <fieldset>
            <legend className="mb-1.5 font-semibold">Decks in the shoe</legend>
            <div className="grid grid-cols-5 gap-2">
              {DECK_OPTIONS.map((decks) => (
                <Option key={decks} selected={rules.decks === decks} onClick={() => actions.setRules({ decks })}>
                  {decks}
                </Option>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-1.5 font-semibold">Buy-in</legend>
            <div className="grid grid-cols-4 gap-2">
              {BUY_INS.map((amount) => (
                <Option key={amount} selected={typed === String(amount)} onClick={() => chooseBuyIn(String(amount))}>
                  {money(amount)}
                </Option>
              ))}
            </div>
            <label className="mt-2 flex h-11 items-center gap-2 rounded-lg bg-felt-deep/60 px-3 focus-within:outline-2 focus-within:outline-split">
              <span className="text-print/75">Other amount: $</span>
              <input
                inputMode="numeric"
                value={typed}
                onChange={(e) => chooseBuyIn(e.target.value)}
                aria-invalid={!valid}
                aria-describedby="buy-in-help"
                className="min-w-0 flex-1 bg-transparent text-base font-semibold outline-none"
              />
            </label>
            <p id="buy-in-help" className={`mt-1 text-sm ${valid ? "sr-only" : ""}`}>
              Enter an amount from {money(MIN_BUY_IN)} to {money(MAX_BUY_IN)}.
            </p>
          </fieldset>

          <div className="flex flex-col divide-y divide-print/15 border-y border-print/15">
            <Switch
              label="Late surrender"
              hint="Give up a bad hand for half the bet"
              on={rules.lateSurrender}
              onChange={(lateSurrender) => actions.setRules({ lateSurrender })}
            />
            <Switch
              label="Double after split"
              hint="Double down on hands you have split"
              on={rules.doubleAfterSplit}
              onChange={(doubleAfterSplit) => actions.setRules({ doubleAfterSplit })}
            />
          </div>
        </div>

        <div className="mt-auto grid gap-2.5 pt-5 short:grid-cols-2 short:pt-3 lg:mt-6">
          {game && (
            <button type="button" onClick={actions.resumeTable} className="btn btn-line h-12 short:col-span-2 short:h-11">
              Back to your table with {money(game.stack)}
            </button>
          )}
          <Link href="/guide" className="btn btn-line h-12 short:h-14">
            Strategy guide
          </Link>
          <button type="button" disabled={!valid} onClick={actions.startTable} className="btn btn-paper h-14 text-lg">
            {game ? "Start a new table" : "Deal me in"}
          </button>
        </div>
      </main>

      <aside className="hidden min-h-0 py-6 lg:block">
        <div className="flex h-full flex-col gap-2 rounded-xl bg-paper p-3 text-ink">
          <h2 className="text-lg font-bold leading-none">Basic strategy for these rules</h2>
          <div className="min-h-0 flex-1">
            <StrategyCard rules={rules} />
          </div>
          <Legend />
        </div>
      </aside>
    </div>
  );
}

function Option({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`btn h-11 ${selected ? "btn-paper" : "btn-line"}`}
    >
      {children}
    </button>
  );
}

interface SwitchProps {
  label: string;
  hint: string;
  on: boolean;
  onChange: (on: boolean) => void;
}

function Switch({ label, hint, on, onChange }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="flex items-center justify-between gap-4 py-2.5 text-left"
    >
      <span>
        <span className="block font-semibold leading-tight">{label}</span>
        <span className="block text-sm text-print/75 tiny:hidden">{hint}</span>
      </span>
      <span className={`flex h-7 w-12 shrink-0 rounded-full p-1 transition-colors ${on ? "bg-stand" : "bg-felt-deep"}`}>
        <span className={`size-5 rounded-full bg-paper transition-transform ${on ? "translate-x-5" : ""}`} />
      </span>
    </button>
  );
}
