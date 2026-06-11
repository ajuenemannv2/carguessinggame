/**
 * Stage 4: Free TTS via Microsoft Edge neural voices (msedge-tts, no API key).
 * Synthesizes each voiceover line to its own mp3 + records measured durations,
 * so stage 5 can place them precisely. Voice is the "character" — keep consistent.
 */
import fs from 'node:fs';
import path from 'node:path';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { workDir, readJson, writeJson, mediaDuration } from './lib.mjs';

const VOICE = process.env.TTS_VOICE || 'en-US-GuyNeural'; // upbeat male; swap freely
const dir = workDir();
const vo = readJson(path.join(dir, 'voiceover.json'));

const tts = new MsEdgeTTS();
await tts.setMetadata(VOICE, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);

for (const [i, l] of vo.lines.entries()) {
  const out = path.join(dir, `line-${String(i).padStart(2, '0')}.mp3`);
  // msedge-tts writes <dir>/<basename>.mp3; normalize whatever it returns
  const result = await tts.toFile(out.replace(/\.mp3$/, ''), l.line);
  const produced = typeof result === 'string' ? result : result?.audioFilePath || out;
  if (produced !== out) fs.renameSync(produced, out);
  l.file = path.basename(out);
  l.duration = mediaDuration(out);
}

// push lines later if the previous one would overlap
for (let i = 1; i < vo.lines.length; i++) {
  const prevEnd = vo.lines[i - 1].at + vo.lines[i - 1].duration + 0.25;
  if (vo.lines[i].at < prevEnd) vo.lines[i].at = prevEnd;
}

writeJson(path.join(dir, 'voiceover.json'), vo);
console.log(`TTS done: ${vo.lines.length} lines, voice=${VOICE}`);
