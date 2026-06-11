/**
 * Stage 1: Trend ingestion → work/<date>/context.json
 * Free sources only: Google Trends daily RSS + car-news RSS feeds. No keys.
 * Output is a small prompt-context pack — headlines and rising queries, ~2KB max.
 */
import path from 'node:path';
import { workDir, writeJson, fetchWithRetry, todayKey } from './lib.mjs';

const TRENDS_RSS = 'https://trends.google.com/trending/rss?geo=US';
const CAR_FEEDS = [
  'https://www.thedrive.com/feed',
  'https://www.roadandtrack.com/rss/all.xml/',
  'https://www.motortrend.com/feed/',
];
const CAR_WORDS = /\b(car|cars|auto|automotive|ev|truck|suv|sedan|coupe|v8|v6|turbo|hp|horsepower|f1|nascar|tesla|ford|chevy|chevrolet|toyota|honda|bmw|mercedes|porsche|ferrari|lamborghini|nissan|mazda|subaru|dodge|jeep|hyundai|kia|corvette|mustang|supra|miata)\b/i;

/** Minimal RSS <item><title> extractor — avoids an XML dependency. */
function extractTitles(xml, limit = 30) {
  const titles = [];
  const re = /<item>[\s\S]*?<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/g;
  let m;
  while ((m = re.exec(xml)) && titles.length < limit) {
    const t = m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    if (t) titles.push(t);
  }
  return titles;
}

async function feedTitles(url) {
  try {
    const res = await fetchWithRetry(url, { headers: { 'User-Agent': 'wof-shorts/1.0' } }, { retries: 2 });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return extractTitles(await res.text());
  } catch (err) {
    console.warn(`feed ${url} skipped: ${err.message}`);
    return []; // a dead feed must not kill the pipeline
  }
}

const [trendTitles, ...carFeedTitles] = await Promise.all([feedTitles(TRENDS_RSS), ...CAR_FEEDS.map(feedTitles)]);

const context = {
  date: todayKey(),
  risingQueries: trendTitles.filter((t) => CAR_WORDS.test(t)).slice(0, 5),
  headlines: carFeedTitles.flat().slice(0, 12),
};

writeJson(path.join(workDir(), 'context.json'), context);
console.log(`context.json: ${context.risingQueries.length} car trends, ${context.headlines.length} headlines`);
