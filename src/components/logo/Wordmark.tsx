import { useRef } from 'react';

/**
 * CARTEXTO — flat chunky wordmark in the same visual grammar as the board
 * tiles: heavy caps with a hard dark offset (the chunk), no gradients, no
 * filters. The final O is a tachometer with its needle pinned near redline —
 * the one amber accent.
 *
 * Hidden tester shortcut: 6 quick clicks on the C replay today's car once
 * the day's first run is finished (see GameBoard). Stats only ever count
 * that first run.
 */
const PAPER = 'hsl(40 45% 97%)';
const INK = 'hsl(24 12% 7%)';
const AMBER = 'hsl(33 95% 55%)';

export default function Wordmark({ className = '' }: { className?: string }) {
  const clicks = useRef({ count: 0, last: 0 });

  const handleC = () => {
    const now = Date.now();
    clicks.current =
      now - clicks.current.last < 1600
        ? { count: clicks.current.count + 1, last: now }
        : { count: 1, last: now };
    if (clicks.current.count >= 6) {
      clicks.current = { count: 0, last: 0 };
      window.dispatchEvent(new CustomEvent('cartexto-replay'));
    }
  };

  return (
    <span className={`relative inline-block select-none ${className}`}>
      <svg
        role="img"
        aria-label="Cartexto"
        viewBox="0 0 224 52"
        className="block h-7 sm:h-8 w-auto"
      >
        {/* chunk shadow layer */}
        <text
          x="2"
          y="49"
          fontFamily="'Anton', 'Chakra Petch', sans-serif"
          fontSize="47"
          letterSpacing="1"
          textLength="178"
          lengthAdjust="spacing"
          fill={INK}
        >
          CARTEXT
        </text>
        <circle cx="202" cy="32" r="13.5" fill="none" stroke={INK} strokeWidth="7.5" />

        {/* face layer */}
        <text
          x="2"
          y="46"
          fontFamily="'Anton', 'Chakra Petch', sans-serif"
          fontSize="47"
          letterSpacing="1"
          textLength="178"
          lengthAdjust="spacing"
          fill={PAPER}
        >
          CARTEXT
        </text>
        <circle cx="202" cy="29" r="13.5" fill="none" stroke={PAPER} strokeWidth="7.5" />

        {/* tach O: redline segment on the ring, needle pinned high */}
        <path
          d="M 205.5 16.0 A 13.5 13.5 0 0 1 214.2 23.3"
          fill="none"
          stroke={AMBER}
          strokeWidth="7.5"
        />
        <line x1="202" y1="29" x2="210.7" y2="18.7" stroke={AMBER} strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="202" cy="29" r="3.2" fill={AMBER} />
      </svg>

      {/* invisible click target over the C — kept out of the a11y tree */}
      <span
        className="absolute inset-y-0 left-0 w-4 sm:w-5"
        onClick={handleC}
        aria-hidden="true"
      />
    </span>
  );
}
