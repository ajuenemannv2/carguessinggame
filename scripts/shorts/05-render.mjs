/**
 * Stage 5: ffmpeg assembly → short.mp4 (1080x1920, h264, burned captions).
 * Approach: uniform time-compression so the round fits the target length
 * (typing at 1.5-2x looks snappy), captions from voiceover lines as styled
 * .ass subtitles, voiceover lines mixed at their (compressed) timestamps,
 * final-seconds blur so the reveal doesn't spoil the daily answer.
 */
import fs from 'node:fs';
import path from 'node:path';
import { workDir, readJson, runFf, mediaDuration } from './lib.mjs';

const TARGET = 65; // seconds; >61 keeps TikTok Creator Rewards eligibility open
const dir = workDir();
const vo = readJson(path.join(dir, 'voiceover.json'));
const video = path.join(dir, 'gameplay.webm');

const rawDur = mediaDuration(video);
const factor = Math.min(Math.max(rawDur / TARGET, 1), 2.5); // 1x..2.5x speedup
const t = (sec) => sec / factor; // map original timeline -> compressed

// --- captions (.ass) ---------------------------------------------------------
const assTime = (s) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return `${h}:${String(m).padStart(2, '0')}:${(s % 60).toFixed(2).padStart(5, '0')}`;
};
const esc = (x) => x.replace(/[{}\\]/g, '');
const assEvents = vo.lines
  .map((l) => `Dialogue: 0,${assTime(t(l.at))},${assTime(t(l.at) + l.duration + 0.3)},Cap,,0,0,0,,${esc(l.line)}`)
  .join('\n');
const ass = `[Script Info]
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, BackColour, Bold, Outline, Shadow, Alignment, MarginL, MarginR, MarginV
Style: Cap,DejaVu Sans,64,&H00FFFFFF,&H00000000,&H80000000,1,4,2,2,60,60,420

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Text
${assEvents}
`;
fs.writeFileSync(path.join(dir, 'captions.ass'), ass);

// --- ffmpeg ------------------------------------------------------------------
const outDur = Math.min(rawDur / factor, TARGET + 8);
const blurFrom = (outDur - 3).toFixed(2); // hide the reveal

const audioInputs = [];
const delayFilters = [];
vo.lines.forEach((l, i) => {
  audioInputs.push('-i', path.join(dir, l.file));
  const ms = Math.max(0, Math.round(t(l.at) * 1000));
  delayFilters.push(`[${i + 1}:a]adelay=${ms}|${ms}[a${i}]`);
});
const amix = `${delayFilters.join(';')};${vo.lines.map((_, i) => `[a${i}]`).join('')}amix=inputs=${vo.lines.length}:normalize=0[aout]`;

const vf = [
  `setpts=PTS/${factor.toFixed(4)}`,
  `scale=1080:1920:force_original_aspect_ratio=decrease`,
  `pad=1080:1920:(ow-iw)/2:(oh-ih)/2:black`,
  `boxblur=enable='gte(t,${blurFrom})':luma_radius=30:luma_power=2`,
  // relative path: ffmpeg's filter parser chokes on spaces/colons in absolute paths
  `ass=${path.relative(process.cwd(), path.join(dir, 'captions.ass')).split(path.sep).join('/')}`,
].join(',');

runFf('ffmpeg', [
  '-y', '-i', video, ...audioInputs,
  '-filter_complex', `[0:v]${vf}[vout];${amix}`,
  '-map', '[vout]', '-map', '[aout]',
  '-t', String(outDur.toFixed(2)),
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '21', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '128k', '-r', '30',
  path.join(dir, 'short.mp4'),
]);

console.log(`short.mp4 rendered: ${outDur.toFixed(1)}s (speedup ${factor.toFixed(2)}x)`);
