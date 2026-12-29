import { useId } from "react";

interface FeltPrintProps {
  title: string;
  subtitle?: string;
  className?: string;
}

/** Lettering curved around the dealer, the way it is printed on a real table. */
export default function FeltPrint({ title, subtitle, className }: FeltPrintProps) {
  const id = useId();
  return (
    <svg viewBox="0 0 400 104" className={className} role="img" aria-label={subtitle ? `${title}. ${subtitle}` : title}>
      <path id={`${id}a`} d="M12 26 Q200 86 388 26" fill="none" />
      <path id={`${id}b`} d="M12 56 Q200 116 388 56" fill="none" />
      <text fill="currentColor" fontSize="27" fontWeight="800" textAnchor="middle">
        <textPath href={`#${id}a`} startOffset="50%" textLength="350" lengthAdjust="spacing">
          {title.toUpperCase()}
        </textPath>
      </text>
      {subtitle && (
        <text fill="currentColor" fontSize="13.500" fontWeight="500" textAnchor="middle">
          <textPath href={`#${id}b`} startOffset="50%" textLength="330" lengthAdjust="spacing">
            {subtitle}
          </textPath>
        </text>
      )}
    </svg>
  );
}
