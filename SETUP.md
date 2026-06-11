# Go-Live Checklist (everything is free)

Each step once; total ~1–2 hours. After this the pipeline posts a video every day with zero input.

## 1. Deploy the game

- [ ] Push this repo to GitHub (`git push`).
- [ ] Import the repo at [vercel.com/new](https://vercel.com/new) (Vite is auto-detected) → note your live URL.
- [ ] Optional but recommended: attach a custom domain (~$12/yr — helps AdSense approval; see `docs/ADSENSE_SETUP.md`).

## 2. Gemini API key (script generation — free tier)

- [ ] Go to [aistudio.google.com/apikey](https://aistudio.google.com/apikey) → Create API key.
- [ ] Free tier limits comfortably cover 1 request/day.

## 3. YouTube upload credentials (free)

- [ ] Create a project at [console.cloud.google.com](https://console.cloud.google.com) → enable **YouTube Data API v3** and **YouTube Analytics API**.
- [ ] OAuth consent screen: External, add yourself as test user (stays in "testing" mode fine for a single channel).
- [ ] Credentials → Create OAuth client ID → Desktop app → note client ID + secret.
- [ ] One-time refresh-token dance (manual, ~5 min):
  ```bash
  # 1. open this URL in a browser (replace YOUR_CLIENT_ID):
  # https://accounts.google.com/o/oauth2/v2/auth?client_id=YOUR_CLIENT_ID&redirect_uri=http://localhost:8080&response_type=code&scope=https://www.googleapis.com/auth/youtube.upload%20https://www.googleapis.com/auth/yt-analytics.readonly&access_type=offline&prompt=consent
  # 2. approve, copy ?code=... from the redirect URL (the localhost page erroring is fine)
  # 3. exchange it:
  curl -s -X POST https://oauth2.googleapis.com/token \
    -d client_id=YOUR_CLIENT_ID -d client_secret=YOUR_SECRET \
    -d code=PASTED_CODE -d grant_type=authorization_code \
    -d redirect_uri=http://localhost:8080
  # 4. save the "refresh_token" from the response
  ```

## 4. Alert webhook (free)

- [ ] Discord: Server Settings → Integrations → Webhooks → New → copy URL. (Slack works too.)
- [ ] This is how the pipeline pages you on strikes/failures — don't skip it.

## 5. GitHub Actions secrets

Repo → Settings → Secrets and variables → Actions → New repository secret:

| Secret | Value |
|---|---|
| `GAME_URL` | your live game URL |
| `SUPABASE_URL` | same as `VITE_SUPABASE_URL` in `.env` |
| `SUPABASE_ANON_KEY` | same as `VITE_SUPABASE_ANON_KEY` in `.env` |
| `GEMINI_API_KEY` | from step 2 |
| `YT_CLIENT_ID` / `YT_CLIENT_SECRET` / `YT_REFRESH_TOKEN` | from step 3 |
| `ALERT_WEBHOOK_URL` | from step 4 |

Also add a repository **variable** `LAUNCH_DATE` (e.g. `2026-06-15`) for "Day N" titles.

## 6. First run + go daily

- [ ] Actions tab → "Daily Short" → Run workflow. Download the `short-*` artifact and watch it before it ever goes public-by-default. (First run: consider editing `06-upload.mjs` `privacyStatus` to `unlisted` for a dry run.)
- [ ] Note: uploads are scheduled — the video goes up `private` and auto-publishes at the bandit-chosen hour (ET), so don't panic if it isn't immediately visible.
- [ ] Happy? Uncomment the `schedule:` block in `.github/workflows/daily-short.yml`. Done — it now runs daily.

## 7. Later (each optional, still free)

- [ ] AdSense: follow `docs/ADSENSE_SETUP.md` once the site has steady traffic.
- [ ] Extra platforms: implement the disabled adapters in `scripts/shorts/06-upload.mjs` (TikTok Content Posting API, Meta Graph, X free tier) — structure is ready.
- [ ] Better voice: set repo secret `TTS_VOICE` or upgrade to ElevenLabs (MARKETING.md §1.8–1.9 for when it's worth it).
- [ ] Channel setup copy, persona bio, Reddit launch posts: `docs/LAUNCH_KIT.md`.
