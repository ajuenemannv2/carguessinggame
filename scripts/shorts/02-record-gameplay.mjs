/**
 * Stage 2: Play today's puzzle with Playwright, record 9:16 video.
 * Strategy: fetch the answer + car list from Supabase, plan 3 plausible-but-wrong
 * "adjacent" guesses for drama, then solve. Emits events.json for caption/audio sync.
 * Env: GAME_URL, SUPABASE_URL, SUPABASE_ANON_KEY
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { createClient } from '@supabase/supabase-js';
import { workDir, writeJson, env, todayKey } from './lib.mjs';

const GAME_URL = env('GAME_URL');
const supabase = createClient(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY'));
const dir = workDir();

// --- fetch answer + plan guesses -------------------------------------------
const { data: dailyData, error: dailyErr } = await supabase.rpc('get_daily_car', { d: todayKey() });
if (dailyErr) throw new Error(`get_daily_car: ${dailyErr.message}`);
const answer = Array.isArray(dailyData) ? dailyData[0] : dailyData;
if (!answer) throw new Error('No daily car set for today');

const { data: cars, error: carsErr } = await supabase.from('cars').select('*');
if (carsErr) throw new Error(`cars: ${carsErr.message}`);

const label = (c) => {
  const hasGen = c.generation && c.model.toLowerCase().includes(c.generation.toLowerCase());
  return `${c.brand} ${c.model}${c.generation && !hasGen ? ` (${c.generation})` : ''}`;
};

/** Adjacency score: shares attributes with the answer but is NOT the answer. */
function adjacency(c) {
  if (c.id === answer.id) return -1;
  let s = 0;
  if (c.brand === answer.brand) s += 3;
  if (c.country === answer.country) s += 2;
  if (c.car_class === answer.car_class) s += 2;
  if (c.from_year && answer.from_year && Math.abs(c.from_year - answer.from_year) <= 5) s += 2;
  if (c.cylinders === answer.cylinders) s += 1;
  return s;
}
const ranked = [...cars].sort((a, b) => adjacency(b) - adjacency(a));
// take 3 wrong guesses from the top-10 adjacent (randomized so videos differ even on reruns)
const wrong = ranked.slice(0, 10).sort(() => Math.random() - 0.5).slice(0, 3);
const plan = [...wrong, answer];

// --- record -----------------------------------------------------------------
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1080, height: 1920 },
  recordVideo: { dir, size: { width: 1080, height: 1920 } },
});
const page = await context.newPage();
// skip the first-visit help modal
await page.addInitScript(() => localStorage.setItem('wof_help_seen', '1'));

const events = [];
const t0 = Date.now();
const at = () => (Date.now() - t0) / 1000;

try {
  // 'domcontentloaded' not 'networkidle': analytics beacons keep the network busy forever
  await page.goto(GAME_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  const input = page.getByPlaceholder('Name that car…');
  await input.waitFor({ timeout: 30000 });
  await page.waitForTimeout(2500); // let the board settle for the intro shot

  for (const [i, car] of plan.entries()) {
    const guessLabel = label(car);
    await input.click();
    await input.pressSequentially(guessLabel, { delay: 70 }); // visible typing = content
    await page.waitForTimeout(900); // suggestion list visible
    events.push({ type: 'guess', index: i, t: at(), label: guessLabel, correct: car.id === answer.id });
    await input.press('Enter');
    await page.waitForTimeout(3500); // tile reveal animation
  }
  events.push({ type: 'end', t: at() });
  await page.waitForTimeout(4000); // win screen beat
} catch (err) {
  await page.screenshot({ path: path.join(dir, 'failure.png') }).catch(() => {});
  await context.close();
  await browser.close();
  throw new Error(`gameplay recording failed (see failure.png): ${err.message}`);
}

await context.close(); // flushes the video file
await browser.close();

const video = fs.readdirSync(dir).find((f) => f.endsWith('.webm'));
if (!video) throw new Error('Playwright produced no video file');
fs.renameSync(path.join(dir, video), path.join(dir, 'gameplay.webm'));

writeJson(path.join(dir, 'events.json'), {
  date: todayKey(),
  answer: { label: label(answer), brand: answer.brand, model: answer.model },
  guesses: plan.map(label),
  events,
});
console.log(`recorded ${events.length} events → gameplay.webm`);
