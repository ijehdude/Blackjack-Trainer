import type { Rank, Suit } from "@/lib/cards";

// Drawn as paths because iOS turns the text symbols into emoji.
const SUIT_PATH: Record<Suit, string> = {
  spade: "M12 1.500c2.800 4.300 9 7.300 9 12.600a4.700 4.700 0 0 1-7.500 3.800c.2 1.900.9 3.300 2.100 4.600H8.400c1.200-1.300 1.900-2.700 2.100-4.600A4.700 4.700 0 0 1 3 14.100C3 8.800 9.200 5.800 12 1.500z",
  heart: "M12 22C8.500 17.800 2 13.700 2 8.300A5.300 5.300 0 0 1 12 6a5.300 5.300 0 0 1 10 2.300C22 13.700 15.500 17.800 12 22z",
  diamond: "M12 1.500 20 12l-8 10.500L4 12z",
  club: "M12 1.500a4.700 4.700 0 0 1 4.100 7 4.800 4.800 0 1 1-2.700 8.700c.2 2 .8 3.700 2 5.300H8.600c1.200-1.600 1.800-3.300 2-5.300a4.800 4.800 0 1 1-2.700-8.700A4.700 4.700 0 0 1 12 1.500z",
};

export function SuitIcon({ suit, className }: { suit: Suit; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d={SUIT_PATH[suit]} />
    </svg>
  );
}

interface PlayingCardProps {
  rank: Rank;
  suit: Suit;
  faceDown?: boolean;
  /** Milliseconds before the card slides in, or null to appear in place. */
  dealDelay?: number | null;
}

export default function PlayingCard({ rank, suit, faceDown = false, dealDelay = null }: PlayingCardProps) {
  const red = suit === "heart" || suit === "diamond";
  return (
    <div
      role="img"
      aria-label={faceDown ? "Face-down card" : `${rank} of ${suit}s`}
      className={`card ${dealDelay === null ? "" : "animate-deal"}`}
      style={dealDelay ? { animationDelay: `${dealDelay}ms` } : undefined}
    >
      <div data-hidden={faceDown} className={`card-side bg-paper ${red ? "text-wrong" : "text-ink"}`}>
        {!faceDown && (
          <>
            <div className="absolute left-[0.2em] top-[0.12em] flex w-[0.95em] flex-col items-center">
              <span className="text-[1.05em] font-bold leading-none tracking-tighter">{rank}</span>
              <SuitIcon suit={suit} className="mt-[0.08em] w-[0.6em]" />
            </div>
            <SuitIcon suit={suit} className="absolute bottom-[0.25em] right-[0.22em] w-[1.35em]" />
          </>
        )}
      </div>
      <div data-hidden={!faceDown} className="card-side card-back" />
    </div>
  );
}
