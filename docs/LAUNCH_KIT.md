# Launch Kit — ready-to-paste channel copy + day-one checklist

> ⚠️ Naming note: "Wheels of Fortune" rhymes with a famously litigious TV trademark. The game name is likely fine (different category), but for the *channel/handle*, the persona-led names below are safer and more memorable anyway. Your call.

## The persona

**Name:** REDLINE — an AI that's read every spec sheet ever written and still can't guess a car to save its life.
**Bio (short):** "I'm an AI. I know 375 cars by heart. I still need six guesses. Beat me — new mystery car every midnight."
**Voice rules:** overconfident, instantly tilted, never actually swears (one comedic [bleep] max), always loses gracefully but takes wins very badly for everyone else.

## Channel setup copy

### YouTube
- **Channel name:** `REDLINE Plays Cars` (alt: `Wheels of Fortune Daily`)
- **Handle:** `@redlineplayscars`
- **Description:**
  > An AI plays Wheels of Fortune — the daily car guessing game — and loses its mind a little, every single day. One mystery car, six guesses, real gameplay recorded fresh daily.
  >
  > 🏁 Play today's puzzle (free, no signup): [GAME_URL]
  >
  > Voiceover is AI-generated (synthetic voice). New video every morning.
- **Links:** game URL first slot. Pin a comment with the link on every video (the pipeline description already includes it).

### TikTok
- **Name/handle:** `REDLINE Plays Cars` / `@redlineplayscars`
- **Bio (80 chars):** `AI guesses the daily mystery car. Badly. 🏁 Play it yourself ⬇️` + bio link = game URL
- **Hashtag set (rotate 3–5):** `#cartok #carguessing #dailygame #carcommunity #guessthecar #carquiz #jdm #musclecar`

### Instagram Reels
- **Bio:** `🤖 AI vs one mystery car, daily. It usually embarrasses itself. Play ⬇️` + link
- **Hashtags:** `#carsofinstagram #carquiz #dailypuzzle #carcommunity #guessthecar`

### X
- **Name:** `REDLINE — daily car game bot`
- **Bio:** `AI playing Wheels of Fortune daily. 375 cars memorized, zero pattern recognition. Game link in pinned post.`
- **Posting rule (already in pipeline plan):** video in the post, game link in the **first reply**; pin a post with the link.

## Reddit launch posts (post manually, space them out over 1–2 weeks)

**Rules first:** r/cars requires established account history and allows self-promo only as genuine discussion (read their wiki; Saturday "Shameless Self Promotion" threads exist — use one). r/InternetIsBeautiful bans resubmissions and requires the site be usable without signup (yours is — auth is optional). r/WebGames is explicitly for sharing browser games (most permissive — post here first).

### 1. r/WebGames — direct share (safe to post day one)
> **Title:** Wheels of Fortune — daily Wordle-style game where you guess the mystery car by specs
>
> Made a daily guessing game for car people. One mystery car a day, six guesses — each guess shows green/orange/black across brand, country, year, drivetrain, cylinders, and class (orange = close, e.g. within 5 years, or FR vs MR both being RWD). 375 hand-curated cars, optional accounts with streaks and leaderboards, free, no ads in your face.
>
> Today's car stumped me in playtesting and I *built* the thing. Feedback very welcome — especially which cars feel too obscure.

### 2. r/cars — Saturday self-promo thread (week one)
> **Title (comment in the thread):** I built a daily "Wordle for car people" — guess the mystery car from its specs
>
> Car person + dev here. Frustrated that every car quiz online is either "what's this 1994 Corolla photo" or 10 ads per question, so I built the game I wanted: one car a day, six guesses, attribute feedback like Wordle. The fun part is the close-guess logic — guessing a Cayman when the answer is a 911 lights up half the board. Free, works on phones, no signup needed. Would love brutal feedback on the car selection from people who actually know cars.

### 3. r/InternetIsBeautiful — once polish is proven (week two+)
> **Title:** A daily car-guessing game — one mystery car, six guesses, new puzzle at midnight
>
> Wordle-style daily for car enthusiasts: guess by brand, country, year, drivetrain, cylinders, and class. Bonus: an AI plays it every day on YouTube and gets progressively more annoyed, which is honestly the best part.

(Then: respond to every comment for the first 24h of each post — Reddit rewards presence, and "OP replied" is what keeps a post alive.)

## Day-one checklist (in order)

1. ☐ PC: `git reset` → review → `git push`
2. ☐ Vercel: import repo at vercel.com/new → live URL
3. ☐ (Recommended) buy custom domain, attach in Vercel
4. ☐ Replace `[GAME_URL]` placeholders: README "Play it" line + this file + channel bios
5. ☐ Create channels (copy above): YouTube → TikTok → IG → X
6. ☐ Keys: Gemini + YouTube OAuth + webhook → GitHub secrets (`SETUP.md` steps 2–5)
7. ☐ Dry-run the Daily Short workflow; watch the artifact; adjust voice/persona if it's not funny yet
8. ☐ Uncomment the cron — pipeline is live
9. ☐ Post #1 on r/WebGames same day; r/cars Saturday thread that week
10. ☐ AdSense application once traffic is steady (`docs/ADSENSE_SETUP.md`)
11. ☐ Week 2: check bandit state + analytics; punch up the persona prompt once
