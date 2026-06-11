/**
 * The wordmark: big white tracked caps (the old Cartexto logo energy)
 * with a four-point sparkle living on the corner of the last letter.
 */
export default function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`relative inline-block select-none ${className}`}>
      <span className="font-display font-bold tracking-[0.18em] uppercase">
        <span className="text-foreground halate-white">Wheels</span>
        <span className="text-primary halate mx-1.5">of</span>
        <span className="text-foreground halate-white">Fortune</span>
      </span>
      {/* corner sparkle */}
      <svg
        className="sparkle absolute -top-1.5 -right-3 w-3.5 h-3.5 text-foreground"
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M12 0c.6 7.2 4.8 11.4 12 12-7.2.6-11.4 4.8-12 12-.6-7.2-4.8-11.4-12-12C7.2 11.4 11.4 7.2 12 0z" />
      </svg>
    </span>
  );
}
