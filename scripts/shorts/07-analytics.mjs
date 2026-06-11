/**
 * Stage 7: Pull YouTube Analytics for past uploads → reward the bandit.
 * Reward = views x avgViewedPercentage (a video watched fully counts fully).
 * GUARDRAIL: 3 consecutive videos under 20% of the trailing average reward
 * pauses uploads (paused=true) and pages the human.
 * Env: YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN
 */
import { google } from 'googleapis';
import { env, alertHuman } from './lib.mjs';
import { loadBandit, saveBandit, recordReward } from './bandit.mjs';

const bandit = loadBandit();
const MIN_AGE_DAYS = 2; // give a video 48h before judging it

const pending = bandit.history.filter(
  (h) => h.videoId && h.reward == null && (Date.now() - Date.parse(h.date)) / 86400000 >= MIN_AGE_DAYS
);
if (pending.length === 0) {
  console.log('No videos ready to score.');
  process.exit(0);
}

const auth = new google.auth.OAuth2(env('YT_CLIENT_ID'), env('YT_CLIENT_SECRET'));
auth.setCredentials({ refresh_token: env('YT_REFRESH_TOKEN') });
const ytAnalytics = google.youtubeAnalytics({ version: 'v2', auth });

const res = await ytAnalytics.reports.query({
  ids: 'channel==MINE',
  startDate: pending.at(0).date,
  endDate: new Date().toISOString().slice(0, 10),
  metrics: 'views,averageViewedPercentage',
  dimensions: 'video',
  filters: `video==${pending.map((h) => h.videoId).join(',')}`,
});

const byVideo = new Map((res.data.rows ?? []).map((r) => [r[0], { views: r[1], avgPct: r[2] }]));
for (const h of pending) {
  const m = byVideo.get(h.videoId) ?? { views: 0, avgPct: 0 };
  h.reward = m.views * (m.avgPct / 100);
  h.metrics = m;
  recordReward(bandit, h.choices, h.reward);
  console.log(`${h.date} (${h.videoId}): views=${m.views} avg%=${m.avgPct} reward=${h.reward.toFixed(1)}`);
}

// guardrail: 3 consecutive flops vs trailing average
const scored = bandit.history.filter((h) => h.reward != null);
if (scored.length >= 6) {
  const trailing = scored.slice(-14, -3);
  const avg = trailing.reduce((s, h) => s + h.reward, 0) / trailing.length;
  const last3 = scored.slice(-3);
  if (avg > 0 && last3.every((h) => h.reward < 0.2 * avg)) {
    bandit.paused = true;
    await alertHuman(
      `3 consecutive videos under 20% of trailing avg reward (${avg.toFixed(1)}). Uploads PAUSED — investigate format/strikes, then set paused=false.`
    );
  }
}

saveBandit(bandit);
console.log(`bandit updated: ${scored.length} scored videos, paused=${bandit.paused}`);
