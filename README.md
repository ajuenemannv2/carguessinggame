# 🏁 Wheels of Fortune

**A daily car-guessing game for car people — one mystery car, six guesses, new puzzle at midnight.**

Guess by attributes, Wordle-style: brand, country, year, drivetrain layout, cylinders, and class each light up green (match), yellow (close — e.g. within 5 years, or FR vs MR both being RWD), or grey. A mystery-car card fills in as you learn specs and counts how many cars could still be the answer. Build a streak, climb the leaderboard, share your grid.

> 🎮 **Play it:** _(deployment URL goes here after launch — see `SETUP.md`)_

## Features

- **Daily puzzle** from a hand-curated database of 375 cars, selected by a scheduled job with a no-repeat window
- **Attribute-grid feedback** with directional hints (year/cylinders point up or down) and "close" logic per attribute
- **Accounts, friends & leaderboards** (Supabase auth + RLS) — global and friends-only boards
- **Streaks & stats** with local-first persistence that syncs when signed in
- **Wordle-style share grid** with streak and flavor lines — the viral loop
- **Reward loop** — mystery-car card with a shrinking "cars possible" count, synced sound + haptics, confetti scaled to the win, streaks, 11 badges, live countdown to the next car
- **Clean dark UI** — graphite + signal orange, Archivo display type, built with Tailwind + shadcn/ui, PWA-installable
- **Tasteful, policy-safe ad slots** that activate purely by config (`docs/ADSENSE_SETUP.md`)

## The fun part: a self-optimizing marketing robot 🤖

This repo doesn't just contain the game — it contains its own marketing department (`scripts/shorts/`). Every day, unattended and at $0/month:

1. **Playwright plays the live puzzle** at 1080×1920, deliberately making plausible-but-wrong guesses for drama (it queries the database for cars *adjacent* to the answer)
2. **Gemini writes a voiceover** for a comically overconfident car-nerd persona, optionally riffing on that day's trending car news (Google Trends + RSS ingestion)
3. **Edge neural TTS** voices it; **ffmpeg** assembles the Short with burned styled captions, time-compression, and a blurred reveal (no spoilers)
4. **Uploads to YouTube** (TikTok/IG/FB/X adapters scaffolded) with synthetic-media disclosure
5. **An epsilon-greedy bandit** pulls YouTube Analytics and tunes title style, posting hour, hook, and persona intensity from actual retention data — state committed back to the repo, no database
6. **Guardrails** auto-pause uploads and page a webhook on policy issues or three consecutive flops

Full strategy and the honest market math behind it: [`MARKETING.md`](MARKETING.md) · [`MARKET_EVALUATION.md`](MARKET_EVALUATION.md)

## Architecture

```
src/                      React 18 + TypeScript + Vite
  components/game/        board, guess input, result/stats/leaderboard modals
  components/layout/      header, ad slots, error boundary
  services/               game logic, stats, Supabase client
supabase/ + database/     schema, RLS policies, daily-selection table
scripts/setDailyCar.js    scheduled daily car selection (GitHub Actions cron)
scripts/shorts/           the marketing robot (7-stage pipeline, own package)
.github/workflows/        set-daily-car.yml · daily-short.yml
```

**Stack:** React 18 · TypeScript · Vite · Tailwind + shadcn/ui · Supabase (Postgres, auth, RLS) · Playwright · ffmpeg · Gemini · GitHub Actions · Vercel

## Run it locally

```bash
npm install
cp .env.example .env   # add your Supabase URL + anon key
npm run dev
```

For the full go-live checklist (deploy, free API keys, the daily video bot): **[`SETUP.md`](SETUP.md)**.

## License

MIT — but the daily cars are hand-curated, so credit appreciated if you fork the concept.
