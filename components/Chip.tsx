export const CHIPS = [1, 5, 25, 50, 100, 500, 1000] as const;

const COLOR: Record<number, string> = {
  1: "#8b9299",
  5: "#c2313b",
  25: "#1f8a4c",
  50: "#2f66cf",
  100: "#26282c",
  500: "#6d3fc4",
  1000: "#d9641c",
};

export function Chip({ value, className }: { value: number; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <circle cx="24" cy="25.500" r="22" fill="rgb(0 0 0 / 0.35)" />
      <circle cx="24" cy="24" r="22" fill={COLOR[value]} />
      <circle cx="24" cy="24" r="19" fill="none" stroke="#fbfaf5" strokeWidth="6" strokeDasharray="7.900 12" strokeDashoffset="4" />
      <circle cx="24" cy="24" r="14" fill={COLOR[value]} stroke="#fbfaf5" strokeWidth="1.200" strokeOpacity="0.7" />
      <text x="24" y="28.800" textAnchor="middle" fontSize="13.500" fontWeight="700" fill="#fbfaf5">
        {value >= 1000 ? `${value / 1000}K` : value}
      </text>
    </svg>
  );
}

const MAX_VISIBLE = 6;

/** A bet as a stack of chips, largest at the bottom. */
export function ChipStack({ amount }: { amount: number }) {
  const chips: number[] = [];
  let rest = amount;
  for (const value of [...CHIPS].reverse()) {
    while (rest >= value && chips.length < MAX_VISIBLE) {
      chips.push(value);
      rest -= value;
    }
  }
  return (
    <div className="relative size-14">
      {chips.map((value, i) => (
        <div key={`${i}-${value}`} className="absolute inset-0" style={{ bottom: `${i * 5}px`, top: `${-i * 5}px` }}>
          <Chip value={value} className="size-14 animate-rise" />
        </div>
      ))}
    </div>
  );
}
