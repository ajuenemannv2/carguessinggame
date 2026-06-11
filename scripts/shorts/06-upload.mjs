/**
 * Stage 6: Multi-platform fan-out (MARKETING.md §1.7). YouTube live; other
 * adapters are structured but disabled until their API credentials exist.
 * Title from bandit titleTemplate arm. Description discloses synthetic voice.
 * GUARDRAIL: refuses to upload while bandit-state.json has paused=true.
 * Env: YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN, GAME_URL
 */
import fs from 'node:fs';
import path from 'node:path';
import { google } from 'googleapis';
import { workDir, readJson, writeJson, env, envOpt, todayKey, alertHuman } from './lib.mjs';
import { loadBandit, saveBandit } from './bandit.mjs';

const dir = workDir();
const bandit = loadBandit();
if (bandit.paused) {
  await alertHuman('Upload skipped: bandit-state.json paused=true (clear it manually after review).');
  process.exit(0);
}

const { picked, choices } = readJson(path.join(dir, 'choices.json'));
const events = readJson(path.join(dir, 'events.json'));
const videoFile = path.join(dir, 'short.mp4');
if (!fs.existsSync(videoFile)) throw new Error('short.mp4 missing — render stage did not run?');

const GAME_URL = env('GAME_URL');
const dayN = Math.floor((Date.now() - Date.parse(envOpt('LAUNCH_DATE', '2026-06-15'))) / 86400000) + 1;
const wrongCount = events.events.filter((e) => e.type === 'guess' && !e.correct).length;

const TITLES = {
  ai_fails: `AI takes ${wrongCount + 1} tries to guess this car 😤`,
  day_n: `AI vs the daily mystery car — Day ${dayN}`,
  challenge: `Can you beat an AI at naming this car?`,
  trend_ref: `Today's mystery car had the AI tilted (Day ${dayN})`,
  question: `How fast can YOU name this car?`,
};
const title = TITLES[picked.titleTemplate] ?? TITLES.day_n;

const description = `An AI plays Wheels of Fortune — the daily car guessing game. New mystery car every midnight.

🏁 Play today's puzzle: ${GAME_URL}

Voiceover is AI-generated (synthetic voice). Gameplay is real and recorded fresh daily.

#shorts #cars #carguessinggame #wordle #carcommunity`;

// --- adapters ---------------------------------------------------------------
const adapters = {
  youtube: {
    enabled: true,
    async upload() {
      const auth = new google.auth.OAuth2(env('YT_CLIENT_ID'), env('YT_CLIENT_SECRET'));
      auth.setCredentials({ refresh_token: env('YT_REFRESH_TOKEN') });
      const yt = google.youtube({ version: 'v3', auth });
      // Posting hour comes from the bandit arm: upload now (private) and let
      // YouTube auto-publish at the chosen ET hour. ET approximated as UTC-4.
      const hour = Number(picked.postHourET ?? 8);
      const publishAt = new Date();
      publishAt.setUTCHours(hour + 4, 0, 0, 0);
      const schedule = publishAt.getTime() > Date.now() + 60000;
      const res = await yt.videos.insert({
        part: ['snippet', 'status'],
        requestBody: {
          snippet: { title, description, categoryId: '20', tags: ['cars', 'shorts', 'wordle', 'guessing game'] },
          status: {
            privacyStatus: schedule ? 'private' : 'public',
            ...(schedule ? { publishAt: publishAt.toISOString() } : {}),
            selfDeclaredMadeForKids: false,
            containsSyntheticMedia: true,
          },
        },
        media: { body: fs.createReadStream(videoFile) },
      });
      return res.data.id;
    },
  },
  // Enable these by implementing upload() and flipping enabled — see SETUP.md.
  tiktok: { enabled: false, async upload() { throw new Error('TikTok adapter not configured'); } },
  instagram: { enabled: false, async upload() { throw new Error('Instagram adapter not configured'); } },
  facebook: { enabled: false, async upload() { throw new Error('Facebook adapter not configured'); } },
  x: { enabled: false, async upload() { throw new Error('X adapter not configured'); } },
};

const result = { date: todayKey(), title, platforms: {} };
let anySuccess = false;
for (const [name, adapter] of Object.entries(adapters)) {
  if (!adapter.enabled) continue;
  try {
    const id = await adapter.upload();
    result.platforms[name] = { ok: true, id };
    anySuccess = true;
    console.log(`${name}: uploaded ${id}`);
  } catch (err) {
    result.platforms[name] = { ok: false, error: err.message };
    await alertHuman(`${name} upload failed: ${err.message}`);
  }
}
writeJson(path.join(dir, 'result.json'), result);
if (!anySuccess) {
  console.error('All enabled uploads failed.');
  process.exit(1);
}

// record today's bandit decision for stage 7 to reward later
bandit.history.push({ date: todayKey(), videoId: result.platforms.youtube?.id ?? null, choices, reward: null });
if (bandit.history.length > 90) bandit.history = bandit.history.slice(-90);
saveBandit(bandit);
console.log('result.json + bandit history updated');
