// Talking to the server. The token is the only thing kept in the browser.
const KEY = 'aa.cards.token';
let token = null;
try { token = localStorage.getItem(KEY); } catch {}

export const hasToken = () => !!token;
export function setToken(t) { token = t; try { t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY); } catch {} }

export async function api(path, body) {
  const opt = { method: body ? 'POST' : 'GET', headers: {} };
  if (body) { opt.headers['content-type'] = 'application/json'; opt.body = JSON.stringify(body); }
  if (token) opt.headers.authorization = 'Bearer ' + token;
  let r;
  try { r = await fetch('/api/' + path, opt); } catch { throw Object.assign(new Error('Pas de connexion. Vérifie ton réseau.'), { status: 0 }); }
  let data = {};
  try { data = await r.json(); } catch {}
  if (!r.ok) { if (r.status === 401 && path !== 'login') setToken(null); throw Object.assign(new Error(data.error || 'Erreur ' + r.status), { status: r.status }); }
  return data;
}
