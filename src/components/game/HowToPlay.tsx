import { X, ArrowUp, ArrowDown } from 'lucide-react';

type State = 'correct' | 'close' | 'wrong';

const bg = (s: State) =>
  s === 'correct'
    ? 'hsl(var(--tile-correct))'
    : s === 'close'
      ? 'hsl(var(--tile-close))'
      : 'hsl(var(--tile-wrong))';

const fg = (s: State) => (s === 'wrong' ? 'hsl(var(--tile-wrong-fg))' : 'hsl(var(--tile-fg))');

/* Mini version of a real board tile */
function Tile({
  label,
  value,
  state,
  dir,
}: {
  label: string;
  value: string;
  state: State;
  dir?: 'up' | 'down';
}) {
  return (
    <div
      className="chunk flex flex-col items-center justify-center rounded-md px-0.5 py-1.5 min-h-[2.6rem] text-center"
      style={{ background: bg(state), color: fg(state) }}
    >
      <span className="text-[8px] uppercase tracking-widest opacity-70 leading-none mb-0.5">{label}</span>
      <span className="font-mono-dash text-[10px] font-semibold leading-tight flex items-center gap-0.5">
        {value}
        {dir === 'up' && <ArrowUp className="w-2.5 h-2.5 shrink-0" />}
        {dir === 'down' && <ArrowDown className="w-2.5 h-2.5 shrink-0" />}
      </span>
    </div>
  );
}

function Swatch({ state, children }: { state: State; children: React.ReactNode }) {
  return (
    <span
      className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-mono-dash font-bold"
      style={{ background: bg(state), color: fg(state) }}
    >
      {children}
    </span>
  );
}

export default function HowToPlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4" onClick={onClose}>
      <div
        className="w-full sm:max-w-md bg-card border border-border rounded-t-2xl sm:rounded-2xl p-5 safe-bottom max-h-[88dvh] overflow-y-auto scrollbar-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="flex items-center gap-2.5 font-display text-sm uppercase tracking-[0.22em] text-foreground">
            <span className="w-1.5 h-3.5 rounded-[2px] bg-primary halate" aria-hidden="true" />
            How to play
          </h2>
          <button onClick={onClose} aria-label="Close" className="text-muted-foreground p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 text-sm text-foreground/80 leading-relaxed">
          <p>
            One car a day. <span className="font-display text-foreground">Six guesses</span> to name it.
          </p>
          <p>Every guess lights up six tiles. Say the answer is the Honda NSX and you guess a Nissan Silvia:</p>

          <div>
            <div className="font-display text-xs text-foreground/90 px-0.5 mb-1">Nissan Silvia</div>
            <div className="grid grid-cols-6 gap-1">
              <Tile label="Brand" value="Nissan" state="wrong" />
              <Tile label="Country" value="Japan" state="correct" />
              <Tile label="Year" value="1994" state="close" dir="down" />
              <Tile label="Layout" value="FR" state="close" />
              <Tile label="Cyl" value="4" state="close" dir="up" />
              <Tile label="Class" value="Coupe" state="wrong" />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Swatch state="correct">Green</Swatch>
            <span className="text-xs text-muted-foreground">match</span>
            <Swatch state="close">Amber</Swatch>
            <span className="text-xs text-muted-foreground">close</span>
            <Swatch state="wrong">Dark</Swatch>
            <span className="text-xs text-muted-foreground">no</span>
          </div>

          <div>
            <h3 className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground mb-2">Close means</h3>
            <ul className="space-y-1.5 text-xs">
              <li><span className="font-display text-foreground">Year</span> — within 5. The arrow points toward the answer.</li>
              <li><span className="font-display text-foreground">Cylinders</span> — within 2. Arrow works the same way.</li>
              <li><span className="font-display text-foreground">Layout</span> — drives the same wheels (FR vs MR: both rear-wheel drive).</li>
            </ul>
          </div>

          <p className="text-xs text-muted-foreground">
            Sign in to keep your streak across devices and play friends on the leaderboard.
          </p>
        </div>
      </div>
    </div>
  );
}
