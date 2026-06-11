/**
 * Epsilon-greedy bandit over discrete content knobs (see MARKETING.md §1.5).
 * State lives in bandit-state.json, committed back to the repo by the Action.
 */
import path from 'node:path';
import { ROOT, readJson, writeJson } from './lib.mjs';

const STATE_FILE = path.join(ROOT, 'bandit-state.json');

export function loadBandit() {
  return readJson(STATE_FILE);
}

export function saveBandit(state) {
  writeJson(STATE_FILE, state);
}

/** Pick an option index for an arm: exploit best mean reward (1-ε), explore random (ε). */
export function chooseArm(state, armName) {
  const arm = state.arms[armName];
  if (!arm) throw new Error(`Unknown bandit arm: ${armName}`);
  const means = arm.options.map((_, i) => (arm.counts[i] > 0 ? arm.rewards[i] / arm.counts[i] : Infinity)); // untried = try first
  let idx;
  if (Math.random() < state.epsilon) {
    idx = Math.floor(Math.random() * arm.options.length);
  } else {
    idx = means.indexOf(Math.max(...means));
  }
  return { index: idx, value: arm.options[idx] };
}

/** Record reward for the choices made on a given video. */
export function recordReward(state, choices, reward) {
  for (const [armName, idx] of Object.entries(choices)) {
    const arm = state.arms[armName];
    if (!arm || idx == null || idx < 0 || idx >= arm.options.length) continue;
    arm.counts[idx] += 1;
    arm.rewards[idx] += reward;
  }
}
