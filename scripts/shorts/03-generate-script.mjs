/**
 * Stage 3: Voiceover script via Gemini Flash (free tier) → voiceover.json
 * Also picks ALL bandit arms for today and saves them to choices.json
 * (stage 6 reads titleTemplate/postHour from there — one decision record per video).
 * Env: GEMINI_API_KEY
 */
import path from 'node:path';
import { workDir, readJson, writeJson, env, fetchWithRetry } from './lib.mjs';
import { loadBandit, chooseArm } from './bandit.mjs';

const dir = workDir();
const events = readJson(path.join(dir, 'events.json'));
const context = readJson(path.join(dir, 'context.json'), { risingQueries: [], headlines: [] });

const bandit = loadBandit();
const choices = {};
const picked = {};
for (const armName of Object.keys(bandit.arms)) {
  const { index, value } = chooseArm(bandit, armName);
  choices[armName] = index;
  picked[armName] = value;
}
writeJson(path.join(dir, 'choices.json'), { choices, picked });

const guessLines = events.events
  .filter((e) => e.type === 'guess')
  .map((e, i) => `Guess ${i + 1} at t=${e.t.toFixed(1)}s: "${e.label}" — ${e.correct ? 'CORRECT (the answer!)' : 'wrong'}`)
  .join('\n');

const prompt = `You write the voiceover for a daily YouTube Short where an AI plays "Wheels of Fortune", a Wordle-style car guessing game. The AI persona is an overconfident car nerd who gets ${picked.personaIntensity === 'instant_tilt' ? 'comically frustrated almost immediately' : 'gradually more exasperated with each wrong guess'}.

RULES:
- Family friendly. No profanity. Use "[bleep]" at most once, only if genuinely funny.
- Hook style: ${picked.hookStyle === 'cold_open' ? 'start mid-thought, no greeting, first line must create curiosity in under 2 seconds' : 'first line announces the challenge like a title card'}.
- One line per moment below, plus one "intro" line before everything and one "outro" line at the end.
- Each line MAX 110 characters (it must fit the time gap when spoken).
- The outro must invite viewers to play today's puzzle themselves (link in description) WITHOUT saying the answer aloud.
- If relevant, you may reference ONE of these current car topics for a topical joke: ${[...context.risingQueries, ...context.headlines].slice(0, 5).join(' | ') || '(none today)'}

TODAY'S GAME:
${guessLines}

Reply with ONLY a JSON array, no markdown fences:
[{"slot":"intro","line":"..."},{"slot":0,"line":"..."},{"slot":1,"line":"..."},...,{"slot":"outro","line":"..."}]
where numeric slots correspond to guess indices above.`;

const res = await fetchWithRetry(
  `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${env('GEMINI_API_KEY')}`,
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 1.0, maxOutputTokens: 800 },
    }),
  }
);
if (!res.ok) throw new Error(`Gemini HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
const body = await res.json();
const raw = body.candidates?.[0]?.content?.parts?.[0]?.text;
if (!raw) throw new Error(`Gemini returned no text: ${JSON.stringify(body).slice(0, 300)}`);

let lines;
try {
  lines = JSON.parse(raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, ''));
} catch {
  throw new Error(`Could not parse Gemini output as JSON:\n${raw.slice(0, 500)}`);
}
if (!Array.isArray(lines) || lines.length < 3) throw new Error('Script too short / malformed');

// attach target times: intro at 0.5s, each guess line right after its reveal, outro after end
const guessEvents = events.events.filter((e) => e.type === 'guess');
const endT = events.events.find((e) => e.type === 'end')?.t ?? guessEvents.at(-1).t + 4;
const timed = lines
  .filter((l) => l && typeof l.line === 'string' && l.line.trim())
  .map((l) => ({
    line: l.line.trim().slice(0, 140),
    at: l.slot === 'intro' ? 0.5 : l.slot === 'outro' ? endT + 0.5 : (guessEvents[l.slot]?.t ?? endT) + 0.8,
  }))
  .sort((a, b) => a.at - b.at);

writeJson(path.join(dir, 'voiceover.json'), { lines: timed });
console.log(`voiceover.json: ${timed.length} lines; arms: ${JSON.stringify(picked)}`);
