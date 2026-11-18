'use strict';
// ============ sound: an original cosy lounge tune made live with Web Audio, plus little sound effects ============
// nothing is downloaded: every note is synthesised in the browser
const AUD = { ctx: null, master: null, music: null, fx: null, noise: null, timer: null, step: 0, next: 0, lastFx: {} };
const AUD_DEFAULT = { music: true, sfx: true, mv: 0.45, sv: 0.7 };
let AUDS = (() => { try { return { ...AUD_DEFAULT, ...JSON.parse(localStorage.getItem('aq.audio') || '{}') }; } catch { return { ...AUD_DEFAULT }; } })();
const saveAuds = () => { try { localStorage.setItem('aq.audio', JSON.stringify(AUDS)); } catch {} };
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

function audioInit() {
  if (AUD.ctx) return AUD.ctx;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  const c = new AC();
  AUD.ctx = c; AUD.master = c.createGain(); AUD.master.connect(c.destination);
  // a soft room reverb shared by everything
  const verb = c.createConvolver(), len = c.sampleRate * 1.6, ir = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
  verb.buffer = ir; const wet = c.createGain(); wet.gain.value = 0.22; verb.connect(wet); wet.connect(AUD.master);
  AUD.music = c.createGain(); AUD.fx = c.createGain();
  for (const g of [AUD.music, AUD.fx]) { g.connect(AUD.master); g.connect(verb); }
  const nb = c.createBuffer(1, c.sampleRate, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; AUD.noise = nb;
  audioApply();
  return c;
}
function audioApply() {
  if (!AUD.ctx) return;
  const t = AUD.ctx.currentTime;
  AUD.music.gain.setTargetAtTime(AUDS.music ? AUDS.mv * 0.5 : 0, t, 0.3);
  AUD.fx.gain.setTargetAtTime(AUDS.sfx ? AUDS.sv * 0.6 : 0, t, 0.05);
  if (AUDS.music && !AUD.timer) musicStart(); else if (!AUDS.music && AUD.timer) musicStop();
}

// ---------------------------------------------------------------- voices
function tone(dest, f, t, dur, { type = 'sine', vol = 0.2, a = 0.005, harm = 0, hv = 0.25, slide = 0, lp = 0 } = {}) {
  const c = AUD.ctx, g = c.createGain(); let out = g;
  if (lp) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; g.connect(fl); out = fl; }
  out.connect(dest);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const oscs = [[f, 1]]; if (harm) oscs.push([f * harm, hv]);
  for (const [fr, v] of oscs) {
    const o = c.createOscillator(), og = c.createGain(); o.type = type; o.frequency.setValueAtTime(fr, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, fr * slide), t + dur);
    og.gain.value = v; o.connect(og); og.connect(g); o.start(t); o.stop(t + dur + 0.05);
  }
}
function noise(dest, t, dur, { vol = 0.1, hp = 6000, lp = 0 } = {}) {
  const c = AUD.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = AUD.noise; f.type = 'highpass'; f.frequency.value = hp; s.connect(f); let o = f;
  if (lp) { const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = lp; f.connect(l); o = l; }
  o.connect(g); g.connect(dest);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}
const marimba = (m, t, v = 0.16) => tone(AUD.music, hz(m), t, 0.55, { vol: v, harm: 4, hv: 0.18, a: 0.003 });
const epiano = (m, t, v = 0.05) => tone(AUD.music, hz(m), t, 0.7, { vol: v, harm: 2, hv: 0.12, a: 0.01, lp: 2400 });
const bass = (m, t) => tone(AUD.music, hz(m), t, 0.5, { type: 'triangle', vol: 0.22, a: 0.01, lp: 700 });

// ---------------------------------------------------------------- the tune: 8 bars of jazzy chords, a marimba melody that loops
const BPM = 100, STEP = 60 / BPM / 4;
const CHORDS = [[48, 52, 55, 59], [45, 48, 52, 55], [50, 53, 57, 60], [43, 47, 50, 53], [52, 55, 59, 62], [45, 49, 52, 55], [50, 53, 57, 60], [43, 47, 50, 53]]; // Cmaj7 Am7 Dm7 G7 Em7 A7 Dm7 G7
const COMP = [3, 6, 10, 12]; // bossa-ish chord hits
// melody: [step, semitone offset from the chord root + 12], written by hand, repeated with a small change on the second pass
const MEL = [
  [[0, 19], [3, 16], [6, 14], [8, 12], [12, 14]], [[0, 15], [4, 19], [6, 20], [10, 19], [14, 15]],
  [[0, 15], [3, 17], [6, 19], [8, 22], [11, 19]], [[0, 21], [4, 17], [8, 19], [12, 16]],
  [[0, 19], [3, 22], [6, 19], [8, 17], [12, 15]], [[0, 19], [2, 16], [4, 15], [8, 16], [12, 19]],
  [[0, 22], [3, 19], [6, 17], [8, 15], [10, 17]], [[0, 21], [6, 19], [8, 17], [12, 12]],
];
function musicTick() {
  const c = AUD.ctx; if (!c) return;
  while (AUD.next < c.currentTime + 0.15) {
    const s = AUD.step % 16, bar = Math.floor(AUD.step / 16) % 8, pass = Math.floor(AUD.step / 128) % 2, ch = CHORDS[bar];
    const t = AUD.next + (s % 2 ? STEP * 0.3 : 0); // swing the off-beats
    if (s === 0) bass(ch[0] - 12, t);
    if (s === 8) bass(ch[2] - 12, t);
    if (s === 14 && bar % 2) bass(ch[0] - 13, t);
    if (COMP.includes(s)) ch.forEach((m, i) => epiano(m + 12, t + i * 0.008));
    for (const [st, off] of MEL[bar]) if (st === s) marimba(ch[0] + off + (pass && bar === 7 && st === 12 ? 7 : 0), t, pass ? 0.14 : 0.16);
    if (s % 4 === 2) noise(AUD.music, t, 0.05, { vol: 0.035, hp: 7000 });
    if (s % 2 === 1) noise(AUD.music, t, 0.03, { vol: 0.012, hp: 9000 });
    if (s === 0 && bar === 0 && pass) [84, 88, 91, 95].forEach((m, i) => tone(AUD.music, hz(m), t + i * 0.09, 1.2, { vol: 0.03, harm: 3, hv: 0.1 })); // a little sparkle
    AUD.next += STEP; AUD.step++;
  }
}
function musicStart() { const c = AUD.ctx; if (!c || AUD.timer) return; AUD.next = c.currentTime + 0.1; AUD.timer = setInterval(musicTick, 30); }
function musicStop() { clearInterval(AUD.timer); AUD.timer = null; }

// ---------------------------------------------------------------- sound effects
function sfx(name) {
  if (!AUDS.sfx || !AUD.ctx || AUD.ctx.state !== 'running') return;
  const t = AUD.ctx.currentTime, F = AUD.fx, now2 = performance.now();
  if (now2 - (AUD.lastFx[name] || 0) < 60) return; AUD.lastFx[name] = now2;
  if (name === 'click') tone(F, 1400, t, 0.04, { vol: 0.05, slide: 0.6 });
  else if (name === 'plop') { tone(F, 700, t, 0.14, { vol: 0.25, slide: 0.35 }); tone(F, 1100, t + 0.06, 0.08, { vol: 0.08, slide: 0.5 }); }
  else if (name === 'bubbles') for (let i = 0; i < 9; i++) tone(F, 300 + Math.random() * 500, t + i * 0.05 + Math.random() * 0.03, 0.09, { vol: 0.12, slide: 2.2 });
  else if (name === 'coin') { tone(F, 988, t, 0.09, { type: 'square', vol: 0.05, lp: 4000 }); tone(F, 1319, t + 0.08, 0.3, { type: 'square', vol: 0.05, lp: 4000 }); }
  else if (name === 'spend') tone(F, 660, t, 0.12, { type: 'triangle', vol: 0.12, slide: 0.7 });
  else if (name === 'sell') [76, 80, 83, 88].forEach((m, i) => tone(F, hz(m), t + i * 0.07, 0.35, { type: 'square', vol: 0.045, lp: 3500 }));
  else if (name === 'hatch') { noise(F, t, 0.08, { vol: 0.15, hp: 2000 }); [72, 76, 79, 84, 88].forEach((m, i) => tone(F, hz(m), t + 0.1 + i * 0.08, 0.6, { vol: 0.12, harm: 4, hv: 0.15 })); }
  else if (name === 'photo') { noise(F, t, 0.06, { vol: 0.3, hp: 1500 }); tone(F, 2200, t, 0.03, { vol: 0.08 }); noise(F, t + 0.09, 0.05, { vol: 0.15, hp: 2500 }); }
  else if (name === 'chime') { tone(F, hz(76), t, 0.8, { vol: 0.12, harm: 3, hv: 0.15 }); tone(F, hz(83), t + 0.14, 1, { vol: 0.12, harm: 3, hv: 0.15 }); }
  else if (name === 'page') noise(F, t, 0.22, { vol: 0.08, hp: 800, lp: 5000 });
  else if (name === 'error') tone(F, 220, t, 0.2, { type: 'square', vol: 0.04, slide: 0.7, lp: 1200 });
}

// ---------------------------------------------------------------- start on the first touch (browsers want a gesture), pause when hidden
addEventListener('pointerdown', () => { const c = audioInit(); if (c && c.state === 'suspended') c.resume(); if (c && AUDS.music) musicStart(); }, { capture: true });
document.addEventListener('visibilitychange', () => { if (!AUD.ctx) return; document.hidden ? AUD.ctx.suspend() : AUD.ctx.resume(); });
document.addEventListener('click', (ev) => { if (ev.target.closest('button, .pill, [data-v]')) sfx('click'); }, { capture: true });

// hook the sounds onto what already happens in the game
(function hooks() {
  const wrap = (name, before) => { const orig = window[name]; if (typeof orig !== 'function') return; window[name] = function (...a) { try { before(...a); } catch {} return orig.apply(this, a); }; };
  wrap('takePhoto', () => sfx('photo'));
  wrap('hatch', () => sfx('hatch'));
  wrap('bookGo', () => sfx('page'));
  let lastOct = null;
  wrap('hud', () => { if (!G) return; if (lastOct != null && G.octets > lastOct) sfx('coin'); else if (lastOct != null && G.octets < lastOct) sfx('spend'); lastOct = G.octets; });
  $('#b-feed')?.addEventListener('click', () => sfx('plop'));
  $('#b-water')?.addEventListener('click', () => sfx('bubbles'));
  const cg = window.claimGift; if (cg) window.claimGift = async function (...a) { const r = await cg.apply(this, a); sfx('chime'); return r; };
})();

// ---------------------------------------------------------------- settings
function settingsBox() {
  openModal(`<h3>Paramètres</h3>
    <div class="setrow"><div><b>Musique</b><small>Une petite mélodie douce en fond</small></div><label class="sw-t"><input type="checkbox" id="s-music" ${AUDS.music ? 'checked' : ''}><span></span></label></div>
    <input type="range" id="s-mv" min="0" max="1" step="0.05" value="${AUDS.mv}" aria-label="Volume de la musique">
    <div class="setrow"><div><b>Bruitages</b><small>Clics, bulles, pièces, éclosions…</small></div><label class="sw-t"><input type="checkbox" id="s-sfx" ${AUDS.sfx ? 'checked' : ''}><span></span></label></div>
    <input type="range" id="s-sv" min="0" max="1" step="0.05" value="${AUDS.sv}" aria-label="Volume des bruitages">
    <p class="sub">Réglages gardés sur cet appareil.</p>
    <div class="acts"><button class="btn pink" id="m-x">OK</button></div>`);
  const upd = () => { AUDS = { music: $('#s-music').checked, sfx: $('#s-sfx').checked, mv: +$('#s-mv').value, sv: +$('#s-sv').value }; saveAuds(); audioInit(); AUD.ctx?.resume(); audioApply(); };
  ['#s-music', '#s-sfx', '#s-mv', '#s-sv'].forEach((id) => ($(id).oninput = upd));
  $('#s-sv').onchange = () => sfx('coin');
  $('#m-x').onclick = closeModal;
}
$('#set-chip')?.addEventListener('click', settingsBox);
