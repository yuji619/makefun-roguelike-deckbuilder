// WebAudio-synthesised sound: no audio files, created lazily on first input.
let ctx = null;
let muted = false;
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, gain = 0.08, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = c.createBufferSource(); src.buffer = buf;
  const g = c.createGain(); g.gain.value = gain;
  const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1600;
  src.connect(f).connect(g).connect(c.destination);
  src.start(t);
}
export const sfx = {
  click: () => tone(660, 0.07, 'triangle', 0.06),
  card: () => { noise(0.12, 0.05); tone(420, 0.1, 'triangle', 0.05, 700); },
  draw: () => noise(0.09, 0.035),
  hit: () => { noise(0.16, 0.11); tone(160, 0.18, 'sawtooth', 0.07, 60); },
  bigHit: () => { noise(0.3, 0.14); tone(110, 0.34, 'sawtooth', 0.1, 42); },
  block: () => { tone(240, 0.14, 'square', 0.05, 180); noise(0.08, 0.04); },
  hurt: () => tone(300, 0.22, 'sawtooth', 0.09, 120),
  venom: () => tone(880, 0.25, 'sine', 0.06, 320),
  buff: () => { tone(523, 0.12, 'triangle', 0.07); tone(784, 0.16, 'triangle', 0.07, null, 0.09); },
  coin: () => { tone(1320, 0.09, 'square', 0.045); tone(1760, 0.14, 'square', 0.045, null, 0.07); },
  potion: () => tone(520, 0.2, 'sine', 0.08, 980),
  death: () => tone(220, 0.5, 'sawtooth', 0.09, 40),
  victory: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.32, 'triangle', 0.1, null, i * 0.13)),
  defeat: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.1, null, i * 0.18)),
  step: () => noise(0.06, 0.03),
};
