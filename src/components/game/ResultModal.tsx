import { useState } from 'react';
import type { CarRow, GuessFeedback } from '@/types/car';
import { MAX_GUESSES, buildShareText, puzzleNumber } from '@/services/game';
import { loadStats } from '@/services/stats';
import { useCountdown } from '@/hooks/use-countdown';
import { useCountUp } from '@/hooks/use-count-up';
import { Share2, Check, BarChart3, Flame, X } from 'lucide-react';
import AdSlot from '@/components/layout/AdSlot';
import BadgeIcon from './BadgeIcon';
import type { RoundSummary } from './GameBoard';

interface Props {
  open: boolean;
  won: boolean;
  car: CarRow;
  feedbacks: GuessFeedback[];
  summary: RoundSummary | null;
  onClose: () => void;
  onShowStats: () => void;
}

const hits = (f: GuessFeedback) =>
  [f.brand, f.country, f.year, f.drivetrain, f.cylinders, f.carClass].filter((i) => i.state === 'correct').length;

function MiniStat({ label, value, from, delay }: { label: string; value: number; from: number; delay: number }) {
  const shown = useCountUp(value, from, 800, delay);
  const bumped = value > from;
  return (
    <div className="flex flex-col items-center gap-0.5">
      <span className={`font-mono-dash text-xl font-bold ${bumped ? 'text-primary' : 'text-foreground'}`}>{shown}</span>
      <span className="text-[11px] font-semibold text-muted-foreground text-center">{label}</span>
    </div>
  );
}

export default function ResultModal({ open, won, car, feedbacks, summary, onClose, onShowStats }: Props) {
  const [copied, setCopied] = useState(false);
  const countdown = useCountdown();
  if (!open) return null;

  const share = async () => {
    const text = buildShareText(feedbacks, won, loadStats().currentStreak);
    if (navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch {
        /* fall back to clipboard */
      }
    }
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const after = summary?.after ?? loadStats();
  const before = summary?.before ?? after;
  const winPct = (s: typeof after) => (s.played ? Math.round((s.wins / s.played) * 100) : 0);
  const maxDist = Math.max(1, ...after.guessDistribution);
  const best = feedbacks.length ? Math.max(...feedbacks.map(hits)) : 0;
  const streakLost = !won && before.currentStreak > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4" onClick={onClose}>
      <div
        className="modal-rise relative w-full sm:max-w-md bg-card border border-border rounded-t-2xl sm:rounded-2xl overflow-hidden safe-bottom max-h-[92dvh] overflow-y-auto scrollbar-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Verdict strip */}
        <div
          className="relative px-5 py-4"
          style={{
            background: won ? 'hsl(var(--tile-correct) / 0.15)' : 'hsl(0 72% 55% / 0.12)',
            color: won ? 'hsl(var(--tile-correct))' : 'hsl(0 72% 65%)',
          }}
        >
          <div className="text-xs font-semibold opacity-80">No. {puzzleNumber()}</div>
          <div className="font-display font-extrabold text-2xl leading-tight mt-0.5">
            {won ? `Solved in ${feedbacks.length}/${MAX_GUESSES}` : 'Not solved'}
          </div>
          {!won && best > 0 && (
            <div className="text-sm opacity-90 mt-1">Your closest guess matched {best} of 6 specs.</div>
          )}
        </div>

        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 rounded-full p-2 text-muted-foreground hover:text-foreground"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-5 space-y-4">
          {/* Streak callout */}
          {won && after.currentStreak > 0 && (
            <div
              className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 ${
                summary?.milestone ? 'border-primary/70 bg-primary/10 milestone-glow' : 'border-primary/30 bg-primary/5'
              }`}
            >
              <Flame className="w-6 h-6 text-primary streak-ember shrink-0" />
              <div className="min-w-0">
                <div className="font-display font-bold text-sm text-foreground">
                  {after.currentStreak}-day streak
                </div>
                <div className="text-[11px] text-muted-foreground">
                  {after.currentStreak > before.maxStreak && after.currentStreak > 1
                    ? 'Your longest streak so far.'
                    : 'Play tomorrow to keep it going.'}
                </div>
              </div>
            </div>
          )}
          {streakLost && (
            <div className="flex items-center gap-3 rounded-lg border border-border px-3 py-2.5">
              <Flame className="w-6 h-6 text-muted-foreground shrink-0" />
              <div className="text-[11px] text-muted-foreground">
                Your {before.currentStreak}-day streak ended.
              </div>
            </div>
          )}

          {/* New badges */}
          {summary && summary.badges.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-muted-foreground">Badge unlocked</div>
              <div className="flex flex-wrap gap-2">
                {summary.badges.map((b, i) => (
                  <div
                    key={b.id}
                    className="badge-pop flex items-center gap-2 rounded-lg border border-primary/50 bg-primary/10 px-2.5 py-1.5"
                    style={{ animationDelay: `${400 + i * 150}ms` }}
                  >
                    <BadgeIcon icon={b.icon} className="w-4 h-4 text-primary" />
                    <div>
                      <div className="font-display font-bold text-xs text-foreground leading-tight">{b.name}</div>
                      <div className="text-[10px] text-muted-foreground leading-tight">{b.hint}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {car.image_url && (
            <img
              src={car.image_url}
              alt={`${car.brand} ${car.model}`}
              className="w-full aspect-video object-cover rounded-lg border border-border"
              loading="lazy"
            />
          )}

          <div>
            <h2 className="font-display font-extrabold text-xl text-foreground">
              {car.brand} {car.model}
              {car.generation && <span className="text-muted-foreground font-bold ml-2 text-base">{car.generation}</span>}
            </h2>
            <p className="font-mono-dash text-xs text-muted-foreground mt-1">
              {car.country} · {car.from_year}
              {car.to_year ? `–${car.to_year}` : ''} · {car.drivetrain} · {car.cylinders} cyl
              {car.zero_to_sixty ? ` · 0-60 in ${car.zero_to_sixty}s` : ''}
            </p>
          </div>

          {car.description && (
            <p className="text-sm text-foreground/70 leading-relaxed line-clamp-6">{car.description}</p>
          )}

          {/* Stats at a glance, ticking up from before this game */}
          <div className="grid grid-cols-4 gap-2 rounded-lg bg-secondary/40 py-3">
            <MiniStat label="Played" value={after.played} from={before.played} delay={200} />
            <MiniStat label="Win %" value={winPct(after)} from={winPct(before)} delay={300} />
            <MiniStat label="Streak" value={after.currentStreak} from={before.currentStreak} delay={400} />
            <MiniStat label="Best" value={after.maxStreak} from={before.maxStreak} delay={500} />
          </div>

          {/* Distribution with today highlighted */}
          <div className="space-y-1">
            {after.guessDistribution.map((n, i) => {
              const today = won && i === feedbacks.length - 1;
              return (
                <div key={i} className="flex items-center gap-2">
                  <span className="font-mono-dash text-[10px] text-muted-foreground w-3">{i + 1}</span>
                  <div className="flex-1 h-4 rounded-sm bg-secondary/60 overflow-hidden">
                    <div
                      className="bar-grow h-full rounded-sm flex items-center justify-end px-1.5"
                      style={{
                        width: `${Math.max(7, (n / maxDist) * 100)}%`,
                        background: today
                          ? 'hsl(var(--tile-correct))'
                          : n > 0
                            ? 'hsl(var(--muted-foreground) / 0.45)'
                            : 'transparent',
                        animationDelay: `${300 + i * 60}ms`,
                      }}
                    >
                      {n > 0 && <span className="font-mono-dash text-[9px] font-bold text-background">{n}</span>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex gap-2 pt-1">
            <button
              onClick={share}
              className="share-shine flex-1 flex items-center justify-center gap-2 rounded-lg bg-primary text-primary-foreground font-display font-bold py-3.5 active:scale-[0.98] transition-transform"
            >
              {copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
              {copied ? 'Copied' : 'Share result'}
            </button>
            <button
              onClick={onShowStats}
              className="flex items-center justify-center gap-2 rounded-lg bg-secondary text-foreground font-display font-bold px-4 py-3.5 text-sm active:scale-[0.98] transition-transform"
            >
              <BarChart3 className="w-4 h-4" />
              Stats
            </button>
          </div>

          <div className="text-center pt-1">
            <div className="text-xs font-semibold text-muted-foreground">Next car in</div>
            <div className="font-mono-dash text-2xl font-bold text-foreground">{countdown.label}</div>
          </div>

          {/* Post-round ad: highest-attention moment, kept at the very bottom,
              clearly separated from action buttons (AdSense accidental-click policy). */}
          {(import.meta.env.DEV ||
            (import.meta.env.VITE_ADSENSE_CLIENT && import.meta.env.VITE_AD_SLOT_RESULT)) && (
            <div className="pt-2 border-t border-border/40">
              <p className="text-[9px] uppercase tracking-widest text-muted-foreground/40 mb-1">Sponsored</p>
              <AdSlot variant="rect" slot={import.meta.env.VITE_AD_SLOT_RESULT} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
