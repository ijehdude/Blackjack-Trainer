"use client";

import Link from "next/link";
import { useState } from "react";
import { Legend } from "@/components/CardPanel";
import PlayingCard from "@/components/PlayingCard";
import StrategyCard, { PLAY_BG } from "@/components/StrategyCard";
import { isPair, type Card } from "@/lib/cards";
import { explainPlay } from "@/lib/explain";
import { PLAY_LABEL, PLAYS } from "@/lib/format";
import { insuranceIndex } from "@/lib/game";
import { BET_SPREAD, COUNT_VALUES, GUIDE, type Example } from "@/lib/guide";
import { useApp } from "@/lib/store";
import { bestPlay, DEFAULT_RULES, type Play, type Rules } from "@/lib/strategy";

type Tab = "chart" | Play | "count";
const TABS: { id: Tab; label: string }[] = [
  { id: "chart", label: "Chart" },
  ...PLAYS.map((id) => ({ id, label: PLAY_LABEL[id] })),
  { id: "count", label: "Count" },
];

export default function GuidePage() {
  const [tab, setTab] = useState<Tab>("chart");
  const app = useApp();
  const rules = (app?.seated && app.game?.rules) || app?.rules || DEFAULT_RULES;
  const play = tab === "chart" || tab === "count" ? null : tab;

  return (
    <div className="screen flex flex-col">
      <header className="bg-rail">
        <div className="mx-auto flex h-13 max-w-5xl items-center gap-4 px-3">
          <Link href="/" className="btn btn-line h-9 px-3 text-sm">
            Back
          </Link>
          <h1 className="text-lg font-bold">Strategy guide</h1>
        </div>
        <nav aria-label="Guide sections" className="mx-auto flex max-w-5xl justify-between px-2 lg:justify-start lg:gap-2">
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={tab === id}
              onClick={() => setTab(id)}
              className={`h-10 border-b-3 px-1 text-sm font-semibold lg:px-3 ${
                tab === id ? "border-print" : "border-transparent text-print/75"
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>

      <main className="pb-safe mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col gap-3 overflow-y-auto px-3 pt-3 lg:grid lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-10 lg:pt-8">
        {tab === "count" ? (
          <Counting rules={rules} />
        ) : (
          <>
            <section className="flex flex-col gap-3">
              {play ? <PlayNotes play={play} rules={rules} /> : <ChartNotes rules={rules} />}
            </section>
            <div className="flex min-h-[32.5rem] flex-1 flex-col gap-2 rounded-xl bg-paper p-2.5 text-ink lg:max-h-[46rem]">
              <div className="min-h-0 flex-1">
                <StrategyCard rules={rules} only={play} />
              </div>
              {!play && <Legend />}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

function ChartNotes({ rules }: { rules: Rules }) {
  return (
    <>
      <p className="leading-snug lg:text-lg">
        Find your hand on the left and the dealer&rsquo;s card along the top. If you can&rsquo;t double, hit instead, but
        stand on soft 18 or more.
      </p>
      <p className="text-sm text-print/80">
        This chart is for {rules.decks} {rules.decks === 1 ? "deck" : "decks"},{" "}
        {rules.lateSurrender ? "late surrender" : "no surrender"} and{" "}
        {rules.doubleAfterSplit ? "doubling" : "no doubling"} after a split. The dealer stands on all 17s.
      </p>
    </>
  );
}

function PlayNotes({ play, rules }: { play: Play; rules: Rules }) {
  const { summary, examples } = GUIDE[play];
  if (play === "surrender" && !rules.lateSurrender) {
    return <p className="leading-snug lg:text-lg">Surrender is turned off at this table. You can turn it on in the table setup.</p>;
  }
  return (
    <>
      <p className="leading-snug lg:text-lg">{summary}</p>
      <ul className="flex flex-col gap-2">
        {examples.map((example) => (
          <ExampleHand key={example.cards.join()} example={example} rules={rules} />
        ))}
      </ul>
    </>
  );
}

function ExampleHand({ example: { cards, upcard }, rules }: { example: Example; rules: Rules }) {
  const hand = cards.map((rank, id): Card => ({ id, rank, suit: id ? "heart" : "spade" }));
  const legal = { hit: true, stand: true, double: true, split: isPair(hand), surrender: rules.lateSurrender };
  const advice = bestPlay(hand, upcard, rules, legal);
  return (
    <li className="flex items-center gap-3" style={{ "--card": "2.1rem" } as React.CSSProperties}>
      <div className="flex shrink-0 items-center gap-1">
        {hand.map((card) => (
          <PlayingCard key={card.id} rank={card.rank} suit={card.suit} />
        ))}
        <span className="px-1 text-sm text-print/80">vs</span>
        <PlayingCard rank={upcard} suit="club" />
      </div>
      <p className="text-sm leading-snug">
        <b className={`mr-1.5 rounded px-1.5 py-0.5 text-ink ${PLAY_BG[advice.play]}`}>{PLAY_LABEL[advice.play]}</b>
        {explainPlay(hand, upcard, rules, legal, advice)}
      </p>
    </li>
  );
}

function Counting({ rules }: { rules: Rules }) {
  return (
    <>
      <section className="flex flex-col gap-3">
        <p className="leading-snug lg:text-lg">
          Start at zero after each shuffle and add the value of every card you see. That is your running count.
        </p>
        <ul className="flex flex-col gap-2.5" style={{ "--card": "2.1rem" } as React.CSSProperties}>
          {COUNT_VALUES.map(({ value, ranks, why }) => (
            <li key={value} className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-x-2">
              <span className="text-2xl font-bold">{value}</span>
              <div>
                <div className="flex gap-1">
                  {ranks.map((rank) => (
                    <PlayingCard key={rank} rank={rank} suit="spade" />
                  ))}
                </div>
                <p className="mt-1 text-sm text-print/80">{why}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section className="flex flex-col gap-3">
        <p className="leading-snug lg:text-lg">
          Divide by the decks left to get the true count. A running count of +6 with 3 decks left is a true count of +2.
        </p>
        <table className="w-full rounded-xl bg-paper text-left text-ink">
          <thead className="text-sm text-ink/65">
            <tr>
              <th scope="col" className="px-4 pb-1 pt-2.5 font-semibold">True count</th>
              <th scope="col" className="px-4 pb-1 pt-2.5 font-semibold">Your bet</th>
            </tr>
          </thead>
          <tbody className="font-semibold">
            {BET_SPREAD.map(({ count, bet }) => (
              <tr key={count}>
                <td className="border-t border-ink/10 px-4 py-1.5">{count}</td>
                <td className="border-t border-ink/10 px-4 py-1.5">{bet}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-sm leading-snug text-print/80">
          With {rules.decks} {rules.decks === 1 ? "deck" : "decks"}, insurance is worth taking from a true count of +
          {insuranceIndex(rules.decks)}. Below that, always turn it down.
        </p>
      </section>
    </>
  );
}
