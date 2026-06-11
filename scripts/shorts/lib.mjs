/** Shared helpers for the shorts pipeline. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

export const ROOT = path.dirname(fileURLToPath(import.meta.url));

export function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Per-day scratch directory: scripts/shorts/work/<date>/ */
export function workDir() {
  const dir = path.join(ROOT, 'work', todayKey());
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function readJson(file, fallback = undefined) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    if (fallback !== undefined) return fallback;
    throw new Error(`Failed to read ${file}: ${err.message}`);
  }
}

export function writeJson(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

/** Required env var or exit with a clear message. */
export function env(name) {
  const v = process.env[name];
  if (!v) {
    console.error(`Missing required env var: ${name} (see SETUP.md)`);
    process.exit(1);
  }
  return v;
}

export function envOpt(name, dflt = undefined) {
  return process.env[name] || dflt;
}

/** fetch with timeout + retries; throws on persistent failure. */
export async function fetchWithRetry(url, options = {}, { retries = 3, timeoutMs = 20000 } = {}) {
  let lastErr;
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url, { ...options, signal: AbortSignal.timeout(timeoutMs) });
      if (res.status >= 500) throw new Error(`HTTP ${res.status}`);
      return res;
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
    }
  }
  throw new Error(`fetch ${url} failed after ${retries} tries: ${lastErr.message}`);
}

/** Page a human via Discord/Slack webhook. Never throws (alerts must not kill the job). */
export async function alertHuman(message) {
  const url = process.env.ALERT_WEBHOOK_URL;
  console.error(`ALERT: ${message}`);
  if (!url) return;
  try {
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // `content` works for Discord; `text` for Slack. Send both.
      body: JSON.stringify({ content: `🚨 WoF shorts pipeline: ${message}`, text: `🚨 WoF shorts pipeline: ${message}` }),
    });
  } catch (err) {
    console.error(`(webhook alert also failed: ${err.message})`);
  }
}

/** Run ffmpeg/ffprobe synchronously, surfacing stderr on failure. */
export function runFf(bin, args) {
  try {
    return execFileSync(bin, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (err) {
    throw new Error(`${bin} ${args.slice(0, 4).join(' ')}… failed:\n${err.stderr?.slice(-2000) || err.message}`);
  }
}

/** Duration of a media file in seconds (ffprobe). */
export function mediaDuration(file) {
  const out = runFf('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]);
  const d = parseFloat(out.trim());
  if (!Number.isFinite(d)) throw new Error(`ffprobe could not read duration of ${file}`);
  return d;
}
