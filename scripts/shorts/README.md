# Daily Shorts Pipeline

Fully automated daily video: a bot plays today's puzzle → an AI car-nerd persona reacts → rendered 9:16 with burned captions → uploaded. Runs on the $0/month stack (Edge TTS, Gemini free tier, GitHub Actions). Strategy: `MARKETING.md` §1–1.9. Setup: root `SETUP.md`.

## Stages (each writes to `work/<date>/`)

| Stage | Script | Output |
|---|---|---|
| 1. Trends | `01-fetch-trends.mjs` | `context.json` — Google Trends RSS + car-news headlines (no keys) |
| 2. Gameplay | `02-record-gameplay.mjs` | `gameplay.webm` + `events.json` — Playwright plays the live game at 1080×1920, planning 3 adjacent wrong guesses for drama |
| 3. Script | `03-generate-script.mjs` | `voiceover.json` + `choices.json` — Gemini Flash writes timed persona lines; bandit arms picked here |
| 4. TTS | `04-tts.mjs` | per-line mp3s + measured durations — Microsoft Edge neural voices, free, no key |
| 5. Render | `05-render.mjs` | `short.mp4` — uniform time-compression to ~65s (>61s = TikTok Rewards eligible), styled `.ass` captions, reveal blurred (no spoilers) |
| 6. Upload | `06-upload.mjs` | `result.json` — YouTube live; TikTok/IG/FB/X adapters scaffolded, disabled |
| 7. Analytics | `07-analytics.mjs` | updates `bandit-state.json` from YouTube Analytics |

## Self-optimization

`bandit-state.json` holds epsilon-greedy arms: title template, posting hour, hook style, persona intensity. Stage 3/6 choose; stage 7 rewards with `views × avgViewedPercentage` after a 48h grace period. The Action commits state back to the repo — no database.

## Guardrails (implemented)

- Uploads refuse to run while `paused: true` (set automatically after 3 consecutive videos under 20% of trailing average; pages `ALERT_WEBHOOK_URL`).
- Every upload failure pages the webhook; one platform failing doesn't stop the others.
- Synthetic-voice disclosure in every description; persona is family-friendly by prompt contract.
- Reveal frame blurred — the daily answer is never spoiled.

## Local dev

```bash
cd scripts/shorts && npm install && npx playwright install chromium
export GAME_URL=... SUPABASE_URL=... SUPABASE_ANON_KEY=... GEMINI_API_KEY=...
npm run pipeline   # or run stages individually: node 01-fetch-trends.mjs etc.
```
Secrets list: root `SETUP.md`. ffmpeg required (`apt install ffmpeg` / `brew install ffmpeg`).
