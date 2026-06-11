# AdSense Setup — How to Start Earning

Ads are fully wired into the code but **inactive** until you configure real IDs.
Nothing renders in production builds until then (dev builds show dashed placeholder boxes so you can check layout).

## Ad placements in the app

| Placement | Component | Variant | Env var | Why |
|---|---|---|---|---|
| Top of page, above game | `src/pages/Index.tsx` | banner (~50px) | `VITE_AD_SLOT_TOP` | Always visible, doesn't push gameplay below the fold |
| Below game board | `src/pages/Index.tsx` | rect (300×250) | `VITE_AD_SLOT_BOTTOM` | Seen while scrolling/reviewing guesses |
| Result screen (win/lose) | `src/components/game/ResultModal.tsx` | rect (300×250) | `VITE_AD_SLOT_RESULT` | **Highest value** — peak attention, end of round, user is idle |

Policy-safe by design: no ads overlap gameplay, the result-screen ad sits below a divider and a "Sponsored" label, far from the Share/Stats buttons (avoids accidental-click violations), and the loader script only loads in production when configured.

## One-time setup (≈30 min + Google review wait)

1. **Create an AdSense account** at <https://adsense.google.com> with your Google account. Enter payment details (bank account for payout; payout threshold is $100).
2. **Add your site** (the deployed domain, e.g. `wheels-of-fortune.vercel.app` or your custom domain — custom domains are approved more reliably than `*.vercel.app`; consider buying one first).
3. **Verify the site**: AdSense gives you a `ca-pub-…` publisher ID. Set it in your deployment env (see below) and redeploy — the injected loader script doubles as the verification snippet. Then click "Verify" in AdSense.
4. **Create `public/ads.txt`** containing exactly one line (replace with your real ID):
   ```
   google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0
   ```
   (Required by AdSense; the `f08c…` value is Google's fixed ID, keep it as-is.)
5. **Wait for approval** (typically a few days to 2 weeks). Sites need real content and traffic — deploy first, get some daily players, then apply.
6. **Create 3 ad units** in AdSense (Ads → By ad unit → Display ads), one per placement above. Copy each unit's `data-ad-slot` number.
7. **Set the env vars** in Vercel (Project → Settings → Environment Variables) — these are Vite vars, so they're baked in at build time; redeploy after setting:
   ```
   VITE_ADSENSE_CLIENT=ca-pub-XXXXXXXXXXXXXXXX
   VITE_AD_SLOT_TOP=1111111111
   VITE_AD_SLOT_BOTTOM=2222222222
   VITE_AD_SLOT_RESULT=3333333333
   ```
8. Redeploy. Ads serve, money accrues in AdSense, payout monthly once you cross $100.

> `ca-pub-XXXXXXXXXXXXXXXX` and the slot numbers above are **placeholders** — never commit your real IDs to a public repo via `.env`; set them in the deploy platform instead (they're not secrets, but keeping them out of git avoids ads.txt mismatch confusion).

## Expectations

Game-style sites typically earn roughly $1–4 RPM (per 1,000 pageviews) with this layout. The result-screen unit usually outperforms the others 2–3×. Don't add more units than this — more ads past three tends to lower per-unit rates and hurts retention for a daily-habit game.
