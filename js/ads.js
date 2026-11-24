// Rewarded ads: a banner that sells it, and a 15-second player. The server checks the timing and pays.
// The ads themselves are house ads (Mimi's own projects) until a real ad network is plugged in here.
import { S, toast, setMe, coin } from './main.js';
import { api } from './api.js';
import { sfx } from './sfx.js';
import { AD_NETWORK } from '../shared/rules.js';

// ---- Google H5 Games Ads (rewarded). Loaded once; if it is blocked or has no ad, the house ad plays instead.
let netReady = null;
function loadNetwork() {
  if (!AD_NETWORK.client) return Promise.resolve(false);
  if (netReady) return netReady;
  netReady = new Promise((res) => {
    window.adsbygoogle = window.adsbygoogle || [];
    window.adBreak = window.adConfig = function (o) { window.adsbygoogle.push(o); };
    const sc = document.createElement('script');
    sc.async = true; sc.crossOrigin = 'anonymous';
    sc.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${AD_NETWORK.client}`;
    sc.dataset.adFrequencyHint = '30s';
    if (/^(127\.|localhost)/.test(location.hostname)) sc.dataset.adbreakTest = 'on';
    sc.onload = () => { window.adConfig({ preloadAdBreaks: 'on', sound: 'on', onReady: () => res(true) }); setTimeout(() => res(true), 3000); };
    sc.onerror = () => res(false);
    document.head.appendChild(sc);
  });
  return netReady;
}
loadNetwork();
// resolves 'viewed' | 'dismissed' | 'none' (no ad available: blocked, capped, not filled…)
function networkAd() {
  return new Promise(async (res) => {
    if (!(await loadNetwork()) || typeof window.adBreak !== 'function') return res('none');
    let out = null; const end = (v) => { if (!out) { out = v; res(v); } };
    window.adBreak({ type: 'reward', name: 'octets',
      beforeReward: (showAdFn) => showAdFn(), adViewed: () => end('viewed'), adDismissed: () => end('dismissed'),
      adBreakDone: () => end('none') });
    // adBreakDone always comes last, even when no ad was shown
  });
}

const HOUSE = [
  { name: 'aquarium.ascii', tag: 'Jeu', url: 'https://aquarium-ascii.netlify.app', line: 'Élève des poissons faits de code.', sub: 'Gratuit, dans ton navigateur.',
    scene: () => `<div class="ad-aqua">${Array.from({ length: 6 }, (_, i) => `<span style="top:${12 + i * 14}%;animation-delay:-${i * 1.7}s;animation-duration:${7 + (i % 3) * 2}s">${['><(((°>', '<°)))><', '><>', '>°)))彡', '><((°>', '<><'][i]}</span>`).join('')}</div>` },
  { name: 'Breaklab', tag: 'Musique', url: 'https://breaklab-studio.netlify.app', line: 'Fais de la jungle dans ton navigateur.', sub: 'Pads, platines, 170 BPM.',
    scene: () => `<div class="ad-eq">${Array.from({ length: 24 }, (_, i) => `<i style="animation-delay:-${(i * 0.137) % 1}s"></i>`).join('')}</div>` },
  { name: 'Booster Kernel', tag: 'asciimaster', url: '', line: 'Une rare garantie dans chaque booster.', sub: 'Et 3× plus de légendaires.',
    scene: () => `<div class="ad-kernel"><span>#!</span><b>KERNEL</b></div>` },
];

// the selling block, used on the home page and in the shop
export function adBanner() {
  const a = S.me.ads, cfg = S.config.ads, n = cfg.rewards.length;
  const done = a.left <= 0;
  return `<section class="adban ${done ? 'off' : ''}">
    <div class="adban-ic">▶</div>
    <div class="adban-txt"><b>${done ? 'Plus de pubs pour aujourd’hui' : 'Regarde une pub, gagne des Octets'}</b>
      <span>${done ? 'Reviens demain : ' + cfg.perDay + ' pubs t’attendent.' : `${n} pubs = 1 booster offert · encore ${a.left} aujourd’hui`}</span>
      <div class="adban-steps">${cfg.rewards.map((r, i) => `<i class="${i < a.step ? 'on' : ''}">+${r}</i>`).join('')}</div></div>
    ${done ? '' : `<button class="btn primary" data-ad>${a.wait > 0 ? `Prochaine dans ${a.wait} s` : `Regarder · +${a.next} ${coin(1)}`}</button>`}
  </section>`;
}
export function bindAdBanner(root, refresh) {
  const b = root.querySelector('[data-ad]'); if (!b) return;
  b.onclick = () => watchAd(refresh);
  if (S.me.ads.wait > 0) {
    b.disabled = true;
    const until = Date.now() + S.me.ads.wait * 1000;
    const t = setInterval(() => {
      const left = Math.ceil((until - Date.now()) / 1000);
      if (!b.isConnected) return clearInterval(t);
      if (left > 0) { b.textContent = `Prochaine dans ${left} s`; return; }
      clearInterval(t); S.me.ads.wait = 0; refresh?.();
    }, 1000);
  }
}

export async function watchAd(after) {
  let start;
  try { start = await api('ad/start', {}); } catch (e) { return toast(e.message, true); }
  if (AD_NETWORK.client) {
    const t0 = Date.now(), r = await networkAd();
    if (r === 'viewed') return claimReward(start, after, t0);
    if (r === 'dismissed') { toast('Pub fermée avant la fin : pas d’Octets cette fois.', true); return after?.(); }
    // 'none': no ad from the network, the house ad takes over
  }
  houseAd(start, after);
}
async function claimReward(start, after, t0) {
  const wait = S.config.ads.minSeconds * 1000 - (Date.now() - t0); if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  for (let k = 0; k < 2; k++) {
    try { const r = await api('ad/claim', { ad: start.ad }); setMe(r.me); sfx.coin(); toast(`+${r.amount} Octets ! ${r.me.ads.step === 0 ? 'Un booster offert de plus.' : ''}`); return after?.(); }
    catch (e) { if (k === 0 && /pas finie/.test(e.message)) { await new Promise((r) => setTimeout(r, 1500)); continue; } toast(e.message, true); return after?.(); }
  }
}
function houseAd(start, after) {
  const ad = HOUSE[Math.floor(Math.random() * HOUSE.length)], secs = S.config.ads.seconds, reward = S.me.ads.next;
  const ov = document.createElement('div'); ov.className = 'adplayer';
  ov.innerHTML = `<div class="ad-box">
      <div class="ad-top"><span class="ad-label">Publicité · ${ad.tag}</span><span class="ad-timer"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15"/><circle class="p" cx="18" cy="18" r="15"/></svg><b>${secs}</b></span><button class="ad-x" aria-label="Fermer">✕</button></div>
      <div class="ad-stage">${ad.scene()}<div class="ad-copy"><small>${ad.name}</small><h3>${ad.line}</h3><p>${ad.sub}</p></div></div>
      <div class="ad-bot"><span class="ad-reward">Récompense : <b>+${reward}</b> ${coin(1)}</span>${ad.url.startsWith('http') ? `<a class="btn sm ghost" href="${ad.url}" target="_blank" rel="noopener">Découvrir</a>` : ''}
        <button class="btn gold" data-claim disabled>Encore ${secs} s</button></div></div>`;
  document.body.appendChild(ov); document.body.style.overflow = 'hidden';
  const t0 = performance.now(), p = ov.querySelector('.p'), num = ov.querySelector('.ad-timer b'), claim = ov.querySelector('[data-claim]');
  let finished = false, raf;
  const tick = () => {
    const left = Math.max(0, secs - (performance.now() - t0) / 1000);
    p.style.strokeDashoffset = (94.25 * (left / secs)).toFixed(2);
    num.textContent = Math.ceil(left);
    if (left > 0) { claim.textContent = `Encore ${Math.ceil(left)} s`; raf = requestAnimationFrame(tick); }
    else if (!finished) { finished = true; claim.disabled = false; claim.innerHTML = `Récupérer +${reward} ${coin(1)}`; ov.querySelector('.ad-timer').classList.add('done'); sfx.tap(); }
  };
  tick();
  const close = () => { cancelAnimationFrame(raf); ov.remove(); document.body.style.overflow = ''; after?.(); };
  ov.querySelector('.ad-x').onclick = () => { if (finished || confirm('Fermer la pub ? Tu ne recevras pas les Octets.')) close(); };
  claim.onclick = async () => {
    claim.disabled = true;
    // the server is a little stricter than the screen: retry once if we are a hair too early
    for (let k = 0; k < 2; k++) {
      try { const r = await api('ad/claim', { ad: start.ad }); setMe(r.me); sfx.coin(); toast(`+${r.amount} Octets ! ${r.me.ads.step === 0 ? 'Un booster offert de plus.' : ''}`); return close(); }
      catch (e) { if (k === 0 && /pas finie/.test(e.message)) { await new Promise((r) => setTimeout(r, 1200)); continue; } toast(e.message, true); return close(); }
    }
  };
}
