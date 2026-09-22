/** The wordmark: heavy wide caps, with "of" set in the brand orange. */
export default function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-baseline select-none font-display font-black uppercase tracking-tight ${className}`}>
      <span className="text-foreground">Wheels</span>
      <span className="text-primary mx-[0.3em] text-[0.8em]">of</span>
      <span className="text-foreground">Fortune</span>
    </span>
  );
}
