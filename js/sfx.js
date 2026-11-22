// Small synthesized sounds (no audio files). Off switch kept in localStorage.
let ctx = null, on = true;
try { on = localStorage.getItem('aa.sound') !== '0'; } catch {}
export const soundOn = () => on;
export function setSound(v) { on = v; try { localStorage.setItem('aa.sound', v ? '1' : '0'); } catch {} }
function ac() { if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); } if (ctx.state === 'suspended') ctx.resume(); return ctx; }
function tone(f, t0, dur, { type = 'sine', vol = 0.12, to = null } = {}) {
  const a = ac(); if (!a) return; const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + t0;
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
}
function noise(t0, dur, vol = 0.15, hp = 1200) {
  const a = ac(); if (!a) return; const n = a.createBuffer(1, a.sampleRate * dur, a.sampleRate), d = n.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = n; f.type = 'highpass'; f.frequency.value = hp; g.gain.value = vol;
  s.connect(f).connect(g).connect(a.destination); s.start(a.currentTime + t0);
}
const NOTES = { C: [523], U: [523, 659], R: [523, 659, 784], E: [523, 659, 784, 1047], L: [523, 659, 784, 1047, 1319], M: [392, 523, 659, 784, 1047, 1319, 1568] };
export const sfx = {
  tap() { if (on) tone(660, 0, 0.06, { type: 'triangle', vol: 0.05 }); },
  tear() { if (on) { noise(0, 0.35, 0.2, 900); tone(200, 0, 0.3, { type: 'sawtooth', vol: 0.04, to: 80 }); } },
  flip() { if (on) noise(0, 0.08, 0.08, 3000); },
  charge(big) { if (on) tone(big ? 220 : 330, 0, big ? 1.1 : 0.6, { type: 'sine', vol: 0.07, to: big ? 880 : 660 }); },
  reveal(r) {
    if (!on) return; const n = NOTES[r] || NOTES.C;
    n.forEach((f, i) => tone(f, i * (r === 'M' ? 0.09 : 0.07), r === 'M' ? 1.4 : 0.6, { type: r === 'C' ? 'triangle' : 'sine', vol: r === 'M' || r === 'L' ? 0.1 : 0.07 }));
    if (r === 'L' || r === 'M') { noise(0, 0.6, 0.05, 6000); n.forEach((f) => tone(f * 2, 0.5, 1.2, { vol: 0.03 })); }
  },
  coin() { if (on) { tone(988, 0, 0.08, { type: 'square', vol: 0.04 }); tone(1319, 0.08, 0.25, { type: 'square', vol: 0.04 }); } },
};
