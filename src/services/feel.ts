/**
 * Game feel: sound, haptics and confetti. Everything here is optional polish —
 * each call fails silently and respects the mute toggle / reduced-motion.
 */
import confetti from 'canvas-confetti';
import type { TileState } from '@/types/car';

const SOUND_KEY = 'wof_sound';

let ctx: AudioContext | null = null;
let muted = (() => {
  try {
    return localStorage.getItem(SOUND_KEY) === 'off';
  } catch {
    return false;
  }
})();

export const isMuted = () => muted;

export function setMuted(m: boolean) {
  muted = m;
  try {
    localStorage.setItem(SOUND_KEY, m ? 'off' : 'on');
  } catch {
    /* ignore */
  }
}

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function audio(): AudioContext | null {
  if (muted || typeof window === 'undefined') return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** One short synth note. `at` is seconds from now. */
function note(freq: number, at = 0, dur = 0.12, type: OscillatorType = 'sine', gain = 0.08) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + at;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

// C major pentatonic — any run of hits sounds musical
const SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];

/**
 * Plays the tile-flip sequence for one guess, timed to the CSS stagger.
 * Correct tiles climb the scale, so more greens = a longer rising run.
 */
export function playReveal(states: TileState[], staggerMs = 120) {
  let hits = 0;
  states.forEach((s, i) => {
    const at = (i * staggerMs + 180) / 1000;
    if (s === 'correct') {
      note(SCALE[Math.min(hits, SCALE.length - 1)], at, 0.22, 'triangle', 0.09);
      hits++;
    } else if (s === 'close') {
      note(392, at, 0.14, 'triangle', 0.05);
    } else {
      note(110, at, 0.06, 'square', 0.02);
    }
  });
}

export function playWin(delay = 0) {
  [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
    note(f, delay + i * 0.09, i === 4 ? 0.6 : 0.18, 'triangle', 0.1)
  );
}

export function playLoss(delay = 0) {
  [392, 349.23, 311.13, 261.63].forEach((f, i) => note(f, delay + i * 0.14, 0.28, 'sine', 0.07));
}

export function playTick() {
  note(1400, 0, 0.03, 'square', 0.015);
}

export function haptic(pattern: number | number[]) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* unsupported */
  }
}

const COLORS = ['#f5a524', '#22c55e', '#ffffff', '#ec4899'];

/** Confetti scaled to how impressive the win was (1 guess = fireworks). */
export function celebrate(guessCount: number, streakMilestone = false) {
  if (reducedMotion()) return;
  const power = Math.max(1, 7 - guessCount); // 6 for a hole-in-one, 1 for a clutch save
  const base = { colors: COLORS, disableForReducedMotion: true, zIndex: 60 };

  confetti({ ...base, particleCount: 40 + power * 25, spread: 60 + power * 8, origin: { y: 0.7 }, startVelocity: 35 + power * 3 });

  if (power >= 4 || streakMilestone) {
    setTimeout(() => {
      confetti({ ...base, particleCount: 60, angle: 60, spread: 55, origin: { x: 0, y: 0.75 } });
      confetti({ ...base, particleCount: 60, angle: 120, spread: 55, origin: { x: 1, y: 0.75 } });
    }, 250);
  }
  if (power >= 6) {
    setTimeout(() => confetti({ ...base, particleCount: 150, spread: 160, origin: { y: 0.4 }, scalar: 1.2 }), 600);
  }
}
