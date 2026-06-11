/**
 * Ad placement container. Renders a real AdSense unit when
 * VITE_ADSENSE_CLIENT is configured; otherwise renders nothing in production
 * and a labelled placeholder in dev so layout can be checked.
 *
 * To activate: set VITE_ADSENSE_CLIENT (ca-pub-…) and per-slot ids,
 * and add the AdSense loader <script> to index.html.
 */
import { useEffect, useRef } from 'react';

const CLIENT = import.meta.env.VITE_ADSENSE_CLIENT as string | undefined;

interface Props {
  slot?: string;
  /** banner = 320x50-ish strip, rect = 300x250 box */
  variant: 'banner' | 'rect';
  className?: string;
}

export default function AdSlot({ slot, variant, className = '' }: Props) {
  const ref = useRef<HTMLModElement>(null);

  useEffect(() => {
    if (!CLIENT || !slot) return;
    try {
      // @ts-expect-error adsbygoogle injected by loader script
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      /* loader not present yet */
    }
  }, [slot]);

  const minH = variant === 'banner' ? 'min-h-[50px]' : 'min-h-[250px]';

  if (CLIENT && slot) {
    return (
      <ins
        ref={ref}
        className={`adsbygoogle block w-full ${minH} ${className}`}
        data-ad-client={CLIENT}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    );
  }

  if (import.meta.env.DEV) {
    return (
      <div
        className={`w-full ${minH} ${className} rounded-md border border-dashed border-border/60 flex items-center justify-center`}
      >
        <span className="text-[10px] uppercase tracking-widest text-muted-foreground/50">
          ad · {variant}
        </span>
      </div>
    );
  }

  return null;
}
