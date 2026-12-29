"use client";

import { useEffect } from "react";
import { withArticle } from "@/lib/explain";
import { money, PLAY_LABEL, signed } from "@/lib/format";
import { insurancePrice, legalPlays, visibleDealerTotal, describeTotal, type Action, type Game } from "@/lib/game";
import { handTotal, isNatural } from "@/lib/cards";
import { dispatch } from "@/lib/store";
import type { Play } from "@/lib/strategy";
import Betting from "./Betting";
import Feedback from "./Feedback";
import FeltPrint from "./FeltPrint";
import HandView from "./HandView";
import PlayingCard from "./PlayingCard";
import { PLAY_BG } from "./StrategyCard";

/** How long each automatic step stays on screen before the next one. */
const DEAL_MS = 800;
const DEALER_CARD_MS = 650;

const KEYS: Record<string, Play> = { h: "hit", s: "stand", d: "double", p: "split", r: "surrender" };

export default function Table({ game }: { game: Game }) {
  const { phase, holeHidden } = game;
  const dealerCards = game.dealer.length;

  useEffect(() => {
    if (phase !== "dealing" && phase !== "dealer") return;
    const timer = setTimeout(() => dispatch({ type: "tick" }), phase === "dealing" ? DEAL_MS : DEALER_CARD_MS);
    return () => clearTimeout(timer);
  }, [phase, holeHidden, dealerCards]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const play = KEYS[e.key.toLowerCase()];
      if (play) dispatch({ type: "play", play });
      // Enter on a focused button already clicks it.
      else if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) {
        const next: Partial<Record<Game["phase"], Action>> = { betting: { type: "deal" }, result: { type: "next" } };
        const action = next[phase];
        if (action) dispatch(action);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase]);

  if (phase === "betting") return <Betting game={game} />;

  const split = game.hands.length > 1;
  return (
    <main className="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col px-3">
      <section aria-label="Dealer" className="pt-2.5 short:pt-1.5">
        <p className="mb-1.5 text-center font-medium short:mb-1">{dealerLine(game)}</p>
        <div className="fan">
          {game.dealer.map((card, i) => (
            <div key={card.id}>
              <PlayingCard
                rank={card.rank}
                suit={card.suit}
                faceDown={i === 1 && holeHidden}
                dealDelay={i < 2 ? 120 + i * 240 : 0}
              />
            </div>
          ))}
        </div>
      </section>

      <div className="table-middle flex min-h-0 flex-1 items-center justify-center overflow-hidden">
        {phase === "result" ? <RoundResult game={game} className="tiny:hidden" /> : <TablePrint />}
      </div>

      <section aria-label="Your cards" className="flex justify-center gap-1.5 pt-2">
        {game.hands.map((hand, i) => (
          <HandView
            key={i}
            hand={hand}
            index={i}
            split={split}
            active={phase === "player" && i === game.active}
            onSelect={
              phase === "player" && i !== game.active && !hand.done
                ? () => dispatch({ type: "select", hand: i })
                : undefined
            }
          />
        ))}
      </section>

      {/* Fixed heights below, so the buttons never move under a thumb. */}
      <div className="mt-2 h-[7.1rem] narrow:h-[7.6rem]">
        {game.decision ? (
          <Feedback key={game.decisions} decision={game.decision} rules={game.rules} split={split} />
        ) : (
          phase === "player" && (
            <p className="grid h-full animate-rise place-items-center text-center text-lg font-medium">
              You have {describeTotal(game.hands[0].cards)} against {withArticle(game.dealer[0].rank)}. What&rsquo;s the play?
            </p>
          )
        )}
      </div>
      <div className="pb-safe mt-2">
        <div className="h-[clamp(5.8rem,14dvh,7rem)]">
          <Controls game={game} />
        </div>
      </div>
    </main>
  );
}

export function TablePrint() {
  return (
    <FeltPrint
      title="Blackjack pays 3 to 2"
      subtitle="Dealer stands on all 17s, insurance pays 2 to 1"
      className="max-h-full w-full max-w-sm text-print/55"
    />
  );
}

function dealerLine(game: Game): string {
  const { dealer, dealerName, holeHidden } = game;
  if (holeHidden) return `${dealerName} shows ${withArticle(dealer[0].rank)}`;
  if (isNatural(dealer)) return `${dealerName} has blackjack`;
  const total = visibleDealerTotal(game);
  return handTotal(dealer).value > 21 ? `${dealerName} busts with ${total}` : `${dealerName} has ${total}`;
}

function RoundResult({ game, className }: { game: Game; className: string }) {
  const { roundNet, insurance, dealer } = game;
  return (
    <div role="status" className={`animate-rise text-center ${className}`}>
      <p className="text-3xl font-extrabold leading-tight tiny:text-xl">
        {roundNet === 0 ? "You break even" : `${roundNet > 0 ? "You win" : "You lose"} ${money(roundNet)}`}
      </p>
      {insurance > 0 && (
        <p className="text-sm font-medium text-print/80 tiny:leading-none">
          Insurance {signed(isNatural(dealer) ? insurance * 2 : -insurance, money)}
        </p>
      )}
    </div>
  );
}

function Controls({ game }: { game: Game }) {
  if (game.phase === "result") {
    return (
      <div className="flex h-full flex-col">
        {/* The smallest phones have no room for this between the hands. */}
        <RoundResult
          game={game}
          className="hidden tiny:flex tiny:flex-1 tiny:items-center tiny:justify-center tiny:gap-3"
        />
        <button
          type="button"
          onClick={() => dispatch({ type: "next" })}
          className="btn btn-paper h-14 w-full shrink-0 text-lg"
        >
          Next hand
        </button>
      </div>
    );
  }

  if (game.phase === "insurance") {
    return (
      <div className="flex h-full flex-col gap-2">
        <p className="text-center font-medium">Insure against a dealer blackjack?</p>
        <div className="grid flex-1 grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => dispatch({ type: "insurance", take: false })}
            className="btn btn-paper text-lg narrow:text-base"
          >
            No insurance
          </button>
          <button type="button" onClick={() => dispatch({ type: "insurance", take: true })} className="btn btn-line text-lg narrow:text-base">
            Insure for {money(insurancePrice(game))}
          </button>
        </div>
      </div>
    );
  }

  const legal = legalPlays(game);
  const shortcut = (play: Play) => Object.keys(KEYS).find((key) => KEYS[key] === play);
  const button = (play: Play) => (
    <button
      key={play}
      type="button"
      disabled={!legal[play]}
      aria-keyshortcuts={shortcut(play)}
      aria-label={PLAY_LABEL[play]}
      onClick={() => dispatch({ type: "play", play })}
      className={`btn flex-1 text-lg narrow:text-base ${PLAY_BG[play]}`}
    >
      {PLAY_LABEL[play]}
      <kbd className="hidden font-sans text-sm font-medium uppercase opacity-60 lg:inline">{shortcut(play)}</kbd>
    </button>
  );
  return (
    <div className="flex h-full flex-col gap-2">
      <div className="flex flex-[7] gap-2">{(["hit", "stand"] as const).map(button)}</div>
      <div className="flex flex-[6] gap-2">
        {(["double", "split", ...(game.rules.lateSurrender ? (["surrender"] as const) : [])] as const).map(button)}
      </div>
    </div>
  );
}
