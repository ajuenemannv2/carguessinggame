import { useState } from 'react';
import type { CarRow, GuessFeedback } from '@/types/car';
import { buildShareText } from '@/services/game';
import { loadStats } from '@/services/stats';
import { Share2, Check, BarChart3 } from 'lucide-react';
import AdSlot from '@/components/layout/AdSlot';

interface Props {
  open: boolean;
  won: boolean;
  car: CarRow;
  feedbacks: GuessFeedback[];
  onClose: () => void;
  onShowStats: () => void;
}

export default function ResultModal({ open, won, car, feedbacks, onClose, onShowStats }: Props) {
  const [copied, setCopied] = useState(false);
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

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4" onClick={onClose}>
      <div
        className="w-full sm:max-w-md bg-card border border-border rounded-t-2xl sm:rounded-2xl overflow-hidden safe-bottom max-h-[92dvh] overflow-y-auto scrollbar-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Verdict strip */}
        <div
          className="px-5 py-4 font-display text-lg tracking-wide"
          style={{
            background: won ? 'hsl(var(--tile-correct) / 0.15)' : 'hsl(0 72% 55% / 0.12)',
            color: won ? 'hsl(var(--tile-correct))' : 'hsl(0 72% 65%)',
          }}
        >
          {won ? `Nailed it in ${feedbacks.length}` : 'Out of guesses'}
        </div>

        <div className="p-5 space-y-4">
          {car.image_url && (
            <img
              src={car.image_url}
              alt={`${car.brand} ${car.model}`}
              className="w-full aspect-video object-cover rounded-lg border border-border"
              loading="lazy"
            />
          )}

          <div>
            <h2 className="font-display text-xl text-foreground">
              {car.brand} {car.model}
              {car.generation && <span className="text-primary ml-2 text-base">{car.generation}</span>}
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

          <div className="flex gap-2 pt-1">
            <button
              onClick={share}
              className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-primary text-primary-foreground font-display py-3 text-sm active:scale-[0.98] transition-transform"
            >
              {copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
              {copied ? 'Copied' : 'Share result'}
            </button>
            <button
              onClick={onShowStats}
              className="flex items-center justify-center gap-2 rounded-lg bg-secondary text-foreground font-display px-4 py-3 text-sm active:scale-[0.98] transition-transform"
            >
              <BarChart3 className="w-4 h-4" />
              Stats
            </button>
          </div>

          <p className="text-center text-[11px] text-muted-foreground pt-1">New car at midnight. Come back tomorrow.</p>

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
