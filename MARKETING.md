# Wheels of Fortune — Marketing Plan

Goal: build a daily-habit player base for a Wordle-style car guessing game, with near-zero marginal effort per day. Centerpiece is an automated short-form video pipeline; everything else feeds off it.

## 1. Centerpiece: Daily "AI Plays Wheels of Fortune" Shorts

**Concept.** Every day, a bot plays that day's puzzle on camera. An AI voiceover — a slightly overconfident car nerd who gets increasingly (mildly) frustrated with each wrong guess — reacts in real time. Wrong guess: "A *Miata*? It has SIX cylinders, why did I say Miata." Win/lose ending is a natural cliffhanger + CTA: "Think you can beat me? Link in bio — new car at midnight."

It works because the format is inherently daily (fresh content forever), the game UI is visually distinctive (Midnight Garage theme reads well on a phone), and frustration + niche expertise is proven Shorts material.

**Pipeline (realistic, ~all scriptable):**

1. **Gameplay capture — Playwright.** Headless Chromium at 1080×1920 (9:16), navigates to the live site, plays the daily puzzle with a scripted guess strategy (deliberately make 3–4 plausible-but-wrong guesses for drama, using the cars dataset to pick "close" cars). Record with Playwright's built-in video capture. ~150 lines of code.
2. **Script generation — LLM call.** Feed the guess sequence + feedback (which attributes were green/yellow) to Claude/GPT with a fixed persona prompt; get back timed voiceover lines per guess. Cache the persona, vary the gags.
3. **TTS — ElevenLabs** (or OpenAI TTS to save money). One consistent voice = the "character." ~60–90 seconds of audio/day.
4. **Assembly — ffmpeg.** Overlay audio on the screen recording, auto-cut dead time between guesses (timestamps are known from the Playwright script), burn in captions (use `ass` subtitles styled to match the game's Orbitron font), 0.5s zoom-punch on each reveal.
5. **Upload — multi-platform fan-out.** One master 9:16 render, pushed natively to all five platforms with per-platform tweaks (see §1.7). Title template: "AI tries to guess today's mystery car (Day N)". Schedule via the existing GitHub Actions cron (same pattern as `set-daily-car.yml`).

**Costs:** see §1.8 — runs from **$0/month** (free TTS + free LLM tier + Actions free tier) to ~$25/month for the quality stack.

**Cadence:** 1/day, posted ~8am ET (commute scroll). Batch-render is impossible (puzzle is daily), so the cron runs shortly after midnight against the live puzzle — **mind the spoiler**: blur or skip the final reveal frame, or post at end of day instead.

**Language note — keep it clean.** Heavy cussing gets Shorts age-restricted or demonetized and suppresses recommendations; TikTok similarly down-ranks. The character should be *mildly* exasperated — "are you KIDDING me", groans, dramatic sighs, the occasional bleep played for comedy. Bleeps read as funnier than actual swearing anyway and keep full monetization/reach.

## 1.5 Adaptive Optimization Layer (zero-touch tuning)

The pipeline shouldn't just run daily — it should steer itself. Three loops, all scriptable (scaffolded in `scripts/shorts/`):

**Trend ingestion (input side).** A nightly job pulls: Google Trends rising car queries (via the unofficial `google-trends-api` or SerpApi, ~$0–50/mo), 3–4 car-news RSS feeds (Jalopnik, Road & Track, The Drive — free), and YouTube trending in Autos/Gaming via the Data API. Output: a small JSON "context pack" fed into the script-generation prompt so the voiceover can reference what's hot ("everyone's arguing about the new 4-cylinder Supra this week, so OBVIOUSLY I guessed Toyota"). Where the daily car is choosable in advance, bias `setDailyCar.js` toward cars adjacent to trending topics — riding news cycles is the cheapest reach multiplier available.

**Performance feedback (output side).** A nightly job pulls YouTube Analytics API metrics for the last 14 videos: views, average-view-percentage (retention), impressions CTR, and swipe-away rate in the first 3 seconds. These feed a simple epsilon-greedy bandit over a small set of discrete knobs: title template (5 variants), posting hour (3 slots), hook length (cold-open vs 2s title card), persona intensity (calm→exasperated ramp speed). Each knob: exploit the best-performing arm 80% of the time, explore 20%. State is a JSON file in the repo (committed by the Action) — no database needed. This is deliberately dumb; with n=1 video/day, anything fancier than a bandit is statistical theater. Expect the loop to need ~6–8 weeks of data before its choices beat random.

**Guardrails — what still needs a human.** Automate everything except judgment: the job must page you (email/Discord webhook) and pause uploads on: any YouTube policy warning or strike, monetization status change, a video flagged for limited ads, comment spam waves, or 3 consecutive videos under 20% of trailing average views (something broke or the format died). Comment replies stay manual or off — auto-replying LLM comments is exactly the "inauthentic engagement" pattern that gets channels flagged. Review the bandit's state file monthly; it can converge on a local maximum (e.g. clickbaitier titles that quietly erode retention).

## 1.6 Realism check (read this before building)

Candidly: the *mechanics* above are all feasible — every API exists, the costs are as stated, and one person can build the MVP in a weekend or two. The risks are not technical:

- **YouTube's 2025 "inauthentic content" policy.** YouTube renamed and tightened its repetitious-content rules specifically targeting mass-produced, faceless AI-voice channels. Low-effort AI narration over recycled footage gets demonetized or removed from recommendations. **Mitigation:** this format has a real edge — the gameplay footage is genuinely new every day (unique daily puzzle), which is transformative content, not recycled. The AI voice must be a *consistent character with actual jokes*, not generic narration. Disclose AI voice in the description (YouTube requires synthetic-content disclosure).
- **Algorithm opacity.** Nobody can promise Shorts distribution; identical channels see 100× different outcomes. The bandit tunes what's tunable, but the dominant variable is whether the first 3 seconds are funny — and that's a writing problem, not an optimization problem.
- **Most automated channels stall.** The honest base rate: the median fully-automated channel plateaus under 500 views/video. The ones that break out have a voice people quote. Budget for *comedy quality*: spend the saved automation hours punching up the persona prompt weekly, and inject occasional manual spice — a hand-edited video for milestone days (Day 100, a legendary car), reacting to comments in the next day's script ("@CarGuy69 says I'm bad at this. Watch this."). That last trick also builds community signal, which the algorithm rewards.
- **Platform dependency.** TikTok's API access and US status remain volatile; treat TikTok as bonus reach, YouTube as the base.

Verdict: worth building — costs are trivial and downside is bounded — but treat it as a *distribution channel for jokes*, not a money printer. If after 8 weeks nothing cracks 1k views, the format needs a human rewrite, not more automation.

## 1.7 Multi-platform fan-out

Same video everywhere, adapted per platform in the upload stage (stage 6). Native uploads only — platforms down-rank videos with other platforms' watermarks. Thresholds/rates as of mid-2026; they shift, re-check quarterly.

| Platform | Per-platform tweak | Monetization eligibility | Realistic payout | Drives game traffic? |
|---|---|---|---|---|
| **YouTube Shorts** | Game link in description + pinned comment; `#shorts` | 1k subs + 10M Shorts views/90d (ad share); 500 subs tier for fan funding | $0.03–0.10 RPM (tiny) | **Best** — clickable links, search/suggested long-tail |
| **TikTok** | Must be **>1 min** for Creator Rewards; trending sounds under VO; 3–5 niche hashtags | 10k followers + 100k views/30d | $0.40–1.00 per 1k qualified views (**highest**) | Poor — bio link only, weak clickthrough |
| **Instagram Reels** | Via Meta Graph API (business account); bio link only; post 11am–1pm | Follower/view thresholds; 55% ad rev share, $25 min payout | Modest, volume-dependent | Poor — bio link only |
| **Facebook Reels** | Same Meta API; **car demo skews older = good fit**; link allowed in post text | Compliance + follower checks; in-stream ad share | Modest–decent | Decent — links clickable in posts |
| **X** | Free API tier suffices for 1 post/day; put link in **first reply** (links in posts are down-ranked); car Twitter is big | Premium ($8/mo) + 500 verified followers + 5M impressions/3mo | ~$8.50 per 1M impressions | Good — strong car community, link in reply works |

**Priority by goal:** for *driving players to the game* (ad revenue): YouTube > X > Facebook > TikTok ≈ Instagram. For *creator payout*: TikTok > Facebook/Instagram > YouTube > X. Since game traffic is the primary goal and YouTube also has the best automation API, **YouTube remains the base; TikTok is the payout lottery ticket (make the video 61+ seconds to qualify); X costs nothing extra to post and reaches the exact audience.** Marginal cost of each extra platform ≈ one adapter function in stage 6.

## 1.8 Cost tiers

**(a) True $0/month stack** — everything below has a $0 tier that covers 1 video/day:

- TTS: **Edge TTS** (free Microsoft neural voices, no key needed) or **Kokoro/Piper** run locally in the Actions job. Tradeoff: solid but flatter delivery — you lose ElevenLabs' comic timing/exasperation, which *is* the product. Mitigate with SSML-style pacing and written gags that don't need vocal acting.
- LLM: **Gemini Flash free tier** (ample for one script/day) or a small local model in Actions (slow, worse jokes).
- Compute/cron: **GitHub Actions** — unlimited free minutes on public repos (the repo is public); ffmpeg render fits easily in the job.
- Uploads: YouTube Data, TikTok Content Posting, Meta Graph, X free tier — **all $0** at this volume.
- Total: **$0/mo.** Honest tradeoff: ~80% of the quality, 100% of the distribution.

**(b) Bang-for-buck stack (~$10–25/mo)** — pay only for the thing viewers actually hear:

- **ElevenLabs Starter $5/mo** (~30 min audio — covers ~45–60s/day) or **Creator $22/mo** if videos run longer. This is the single highest-leverage dollar: voice character ≈ retention ≈ everything.
- Claude/GPT API for scripts: ~$1–3/mo. Better jokes than free tiers, marginal cost trivial.
- Everything else stays on the free tier ($0).
- Optional: custom domain ~$1/mo (helps AdSense approval anyway, see `docs/ADSENSE_SETUP.md`).

Recommended path: **start at $0, upgrade TTS first** the moment the format shows a pulse (any video >1k views). Never pay for scheduling/editing SaaS — ffmpeg + Actions already do it.

## 1.9 Spend ladder above $10/mo — what the data actually supports

Ordered by expected ROI per dollar. Overriding finding first: the strongest published growth lever is **free**. vidIQ's analysis of 5M channels found channels posting 12+ times/month grow views ~8× and subscribers ~3× faster than infrequent posters; per-Short data shows 1/day averaging meaningful subscriber growth where sporadic posting stalls. The pipeline already buys daily cadence at $0 — every paid upgrade below should be judged against "would this dollar instead make the daily video funnier or more reliable?"

**One-time spends (do these first):**

- **Custom domain, ~$12/yr.** Claimed: AdSense approval reliability + link trust on social posts. Evidence: AdSense approval data is anecdotal but consistently favors custom domains over `*.vercel.app`; cost is trivial. **Verdict: yes — cheapest real upgrade on the list.**
- **Motion-graphics polish, ~$30–60 one-time** (intro stinger, caption style preset, end-card template — bought once, used forever in the ffmpeg pipeline). Evidence: caption data is strong — captioned video shows ~40% longer view duration and ~80% higher watch-to-completion in published studies, and most short-form viewing is muted. But note the pipeline already burns free `.ass` captions; this buys *style*, not captions. **Verdict: modest yes, once — the captions themselves were the ROI and they're already free.**

**~$25/mo tier:** ElevenLabs Creator ($22) for longer/better voice + Claude/GPT scripts ($1–3). Claimed: voice character drives retention, retention drives distribution. Evidence: **no published A/B exists for TTS quality → retention** — be clear this is inference, not data. The indirect support: retention/swipe-rate is the dominant ranking input on every platform, and in this format the voice *is* the content. Also unlocks 61+s videos comfortably (TikTok Creator Rewards eligibility). **Verdict: plausible-unproven; the best $15 increment available, but validate with your own bandit data (§1.5), not faith.**

**~$50–100/mo tier — mostly skip:**

- **Caption/editing SaaS (Submagic, Captions.ai, ~$20–30/mo).** The retention data above is about *having* captions, which ffmpeg does free. Paying monthly rent for a styled version of a solved problem. **Verdict: no.**
- **Analytics tooling (vidIQ/TubeBuddy Pro, ~$10–50/mo).** No published evidence these improve outcomes at sub-10k views; YouTube Studio + the Analytics API (already in stage 7) expose every metric the bandit needs. **Verdict: no until you have a portfolio of videos to mine for patterns.**

**$100–300/mo tier — paid promotion: the data says don't.**

- **TikTok Promote.** Creator-reported outcomes cluster around low-quality followers that depress subsequent engagement ratios; TikTok's own guidance concedes Promote can't fix weak hooks/watch time, and boosted engagement doesn't build organic authority. **Verdict: no. Known exception: a small one-off burst toward the 10k-follower Creator Rewards threshold, eyes open.**
- **Google Ads for Shorts / boosting.** The impressive numbers in circulation (≈30% conversion lift, ~$5 CPMs vs $10–12 on Reels/TikTok) are *advertiser* data — brands selling products — not channel-growth data; ad-served views don't feed organic recommendation. And the arithmetic against your own revenue is brutal: pay ~$5 per 1k impressions to drive traffic worth $1–4 RPM per 1k *pageviews* at single-digit CTR — a ~50–100× loss per dollar at AdSense economics. **Verdict: no at this scale. Only defensible later as a one-week paid *test* of a new format's hook, never as a growth engine.**

**Bottom line:** above ~$25/mo there is nothing with data behind it for a sub-1k-view channel. The evidence consistently points at cadence (free), captions (free), and hook quality (writing time, not money). Bank the savings until your own analytics — not benchmarks — identify a bottleneck money can fix.

## 2. Secondary channels

- **Reddit (car communities).** Weekly, not daily — Reddit punishes spam. Post genuinely interesting artifacts: "yesterday's car stumped 92% of players", hardest-cars leaderboards, or a poll. Targets: r/cars, r/whatisthiscar, r/carporn (check each sub's self-promo rules; build karma first). One good "I made a daily Wordle for car people" launch post in r/cars and r/InternetIsBeautiful can seed the initial base.
- **Share mechanic (already built — lean on it).** The emoji-grid share text is the single best organic loop (it's what made Wordle). Add streak count and a "1 of 4.2% who got it in 2" rarity line to the share text to make it braggier. Make sure the shared link unfurls nicely (OG image showing the day's grid, not the answer).
- **TikTok native extras.** Occasionally have the AI voice "duet" popular car-spotting videos guessing the car. Low effort, rides existing traffic.
- **Discord/newsletter later.** Once DAU justifies it: a Discord with a daily results thread converts casuals into streak-keepers.

## 3. Measure

Vercel Analytics is already integrated. Watch: D1/D7 retention, share-button clicks per completed game, and referral source. The Shorts pipeline is working if direct+social traffic spikes within 2h of posting. Kill or retool any channel that doesn't move DAU within 4 weeks.

## 4. Sequence

1. Deploy to production domain (prereq for everything, including AdSense — see `docs/ADSENSE_SETUP.md`).
2. Juice the share text (rarity/streak lines) — cheapest win.
3. Build the video pipeline MVP (Playwright capture + TTS + ffmpeg; manual upload for the first week to validate the format).
4. Automate upload; launch posts on Reddit the same week.
5. Apply for AdSense once there's steady daily traffic.
