// Tiny WebAudio synth: gentle music loop + sound effects, no audio files.
let ctx = null, master = null, musicTimer = 0, step = 0;
const SCALE = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3];
const MELODY = [0, 2, 4, 5, 4, 2, 1, 2, 0, 2, 4, 7, 5, 4, 2, 1];

export function initAudio() {
  if (ctx) { ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
  } catch { ctx = null; }
}
function tone(freq, dur, type = 'sine', vol = 0.16, slide = 0) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
export const sfx = {
  coin: () => { tone(988, .09, 'square', .05); setTimeout(() => tone(1319, .14, 'square', .05), 60); },
  shard: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, .3, 'sine', .12), i * 90)),
  swing: () => tone(700, .12, 'sawtooth', .04, -480),
  hit: () => tone(160, .16, 'square', .1, -70),
  hurt: () => tone(220, .22, 'sawtooth', .1, -120),
  heal: () => [392, 523, 659].forEach((f, i) => setTimeout(() => tone(f, .25, 'sine', .1), i * 80)),
  beacon: () => [262, 392, 523, 784].forEach((f, i) => setTimeout(() => tone(f, .6, 'triangle', .14), i * 140)),
  quest: () => [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, .35, 'triangle', .13), i * 110)),
  talk: () => tone(520 + Math.random() * 160, .07, 'sine', .06),
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, .5, 'triangle', .15), i * 170)),
};
export function updateMusic(dt, night) {
  if (!ctx) return;
  musicTimer -= dt;
  if (musicTimer <= 0) {
    musicTimer = night ? 0.62 : 0.46;
    const note = SCALE[MELODY[step % MELODY.length]];
    tone(note, 0.9, 'triangle', night ? 0.045 : 0.06);
    if (step % 4 === 0) tone(note / 2, 1.8, 'sine', 0.05);
    step++;
  }
}
