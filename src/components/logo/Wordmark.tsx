import { useRef } from 'react';

/**
 * CARTEXTO — 80s arcade-racer marquee. Italic heavy caps filled with flat
 * sunset bands (cream → amber → orange → redline red) split by the classic
 * speed-slit, over a hard dark chunk shadow. The final O stays upright: a
 * tachometer with its needle pinned at the redline the bands sweep into.
 * Hard stops only — bands, not shimmer.
 *
 * Hidden tester shortcut: 6 quick clicks on the C replay today's car once
 * the day's first run is finished (see GameBoard). Stats only ever count
 * that first run.
 */
const PAPER = 'hsl(40 45% 97%)';
const INK = 'hsl(24 12% 7%)';
const AMBER = 'hsl(33 95% 55%)';
const RED = 'hsl(10 85% 52%)';
const SLIT = 'hsl(28 8% 16%)'; /* header surface — reads as a gap, not a stripe */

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
        <defs>
          {/* flat sunset bands with hard stops — rev range ending in redline */}
          <linearGradient id="cartexto-bands" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={PAPER} />
            <stop offset="0.4" stopColor={PAPER} />
            <stop offset="0.4" stopColor="hsl(38 95% 64%)" />
            <stop offset="0.54" stopColor="hsl(38 95% 64%)" />
            <stop offset="0.54" stopColor={SLIT} />
            <stop offset="0.6" stopColor={SLIT} />
            <stop offset="0.6" stopColor={AMBER} />
            <stop offset="0.75" stopColor={AMBER} />
            <stop offset="0.75" stopColor="hsl(26 95% 52%)" />
            <stop offset="0.88" stopColor="hsl(26 95% 52%)" />
            <stop offset="0.88" stopColor={RED} />
            <stop offset="1" stopColor={RED} />
          </linearGradient>
        </defs>

        {/* lettering leans forward; the gauge stays upright like an instrument */}
        <g transform="translate(7 0) skewX(-8)">
          {/* chunk shadow layer */}
          <text
            x="2"
            y="49"
            fontFamily="'Anton', 'Chakra Petch', sans-serif"
            fontSize="47"
            letterSpacing="1"
            textLength="172"
            lengthAdjust="spacing"
            fill={INK}
          >
            CARTEXT
          </text>
          {/* banded face */}
          <text
            x="2"
            y="46"
            fontFamily="'Anton', 'Chakra Petch', sans-serif"
            fontSize="47"
            letterSpacing="1"
            textLength="172"
            lengthAdjust="spacing"
            fill="url(#cartexto-bands)"
          >
            CARTEXT
          </text>
        </g>

        {/* tach O: cream ring, red redline segment, amber needle pinned high */}
        <circle cx="202" cy="32" r="13.5" fill="none" stroke={INK} strokeWidth="7.5" />
        <circle cx="202" cy="29" r="13.5" fill="none" stroke={PAPER} strokeWidth="7.5" />
        <path
          d="M 205.5 16.0 A 13.5 13.5 0 0 1 214.2 23.3"
          fill="none"
          stroke={RED}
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
