'use strict';
// ============ installable app: install button, update notice, shortcuts ============
const PWA = { prompt: null };
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (standalone()) document.documentElement.classList.add('standalone');

// Chrome/Edge/Android give us an install prompt we can show from our own button
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); PWA.prompt = e; installBar(); });
addEventListener('appinstalled', () => { PWA.prompt = null; installBar(); log?.('aquarium.ascii est installé sur ton appareil !'); });

function installBar() {
  const el = $('#install-bar'); if (!el) return;
  let hidden = false; try { hidden = localStorage.getItem('aq.install.hide') === '1'; } catch {}
  el.hidden = standalone() || hidden || !(PWA.prompt || isIOS());
}
async function installApp() {
  if (PWA.prompt) { PWA.prompt.prompt(); const r = await PWA.prompt.userChoice.catch(() => null); if (r && r.outcome === 'accepted') PWA.prompt = null; installBar(); return; }
  const ios = isIOS();
  openModal(`<h3>Installer l’app</h3>
    ${ios ? `<ol class="steps-ios"><li>Touche le bouton <b>Partager</b> <svg class="ico-share" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg> en bas de Safari</li><li>Choisis <b>Sur l’écran d’accueil</b></li><li>Touche <b>Ajouter</b></li></ol>`
      : `<p>Dans le menu de ton navigateur, choisis <b>Installer l’application</b> (ou « Ajouter à l’écran d’accueil »).</p>`}
    <p>Le jeu s’ouvre alors en plein écran, comme une vraie app, et marche même sans internet.</p>
    <div class="acts"><button class="btn pink" id="m-x">Compris</button></div>`);
  $('#m-x').onclick = closeModal;
}
document.addEventListener('click', (ev) => {
  if (ev.target.closest('#install-go, #land-install')) installApp();
  if (ev.target.closest('#install-x')) { try { localStorage.setItem('aq.install.hide', '1'); } catch {} installBar(); }
});

// service worker: register, and say so when a new version has taken over
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('/sw.js').catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!had || $('#update-toast')) return;
    document.body.insertAdjacentHTML('beforeend', `<div class="toast" id="update-toast"><span>Nouvelle version du jeu</span><button class="btn small pink" id="upd-go">Recharger</button></div>`);
    $('#upd-go').onclick = () => { save?.(); location.reload(); };
  });
}

// home-screen shortcuts open a page directly: /?go=aqua
(function shortcut() {
  const v = new URLSearchParams(location.search).get('go');
  if (!v) return;
  history.replaceState(null, '', location.pathname);
  if (BOOTED && ['room', 'aqua', 'fish', 'shop', 'friends', 'codex'].includes(v)) go(v);
})();
installBar();
