// 42 sign-in, step 2. 42 sits behind Cloudflare, which turns away Netlify's regular function servers
// but lets the edge network through. So the edge swaps the 42 code for the player's login, signs it,
// and hands it to /api/42/finish where the normal server does the account work.
// the 42 app id is public (it shows in the 42 sign-in address); FT_UID in the env overrides it
const ftUid = () => Netlify.env.get('FT_UID') || 'u-s4t2ud-ccacd66d0ab83f321470aa66b6ad75d923971186a9d1c1f8afe3b466b1000c45';
const HEAD = { 'user-agent': 'asciimaster/1.0 (+https://asciimaster.netlify.app)', accept: 'application/json' };

const back = (url, frag) => Response.redirect(url.origin + '/#' + new URLSearchParams(frag), 302);
async function sign(key, msg) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(msg)))].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export default async (req) => {
  const url = new URL(req.url), st = url.searchParams.get('state') || '', code = url.searchParams.get('code');
  if (url.searchParams.get('error')) return back(url, { e42: 'Connexion 42 annulée.' });
  if (!code || !/^[A-Za-z0-9_-]{10,}$/.test(st)) return back(url, { e42: 'Le lien 42 a expiré, réessaie.' });
  const secret = Netlify.env.get('FT_SECRET');
  if (!secret) return back(url, { e42: 'La connexion 42 n’est pas encore activée.' });
  const redirect = Netlify.env.get('FT_REDIRECT') || url.origin + '/api/42/callback';
  const tr = await fetch('https://api.intra.42.fr/oauth/token', { method: 'POST', headers: { ...HEAD, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'authorization_code', client_id: ftUid(), client_secret: secret, code, redirect_uri: redirect, state: st }) });
  if (!tr.ok) { let d = String(tr.status); try { const e = await tr.json(); d = e.error_description || e.error || d; } catch {} return back(url, { e42: `42 a refusé la connexion (${d}), réessaie.` }); }
  const { access_token } = await tr.json();
  const mr = await fetch('https://api.intra.42.fr/v2/me', { headers: { ...HEAD, authorization: 'Bearer ' + access_token } });
  if (!mr.ok) return back(url, { e42: `Impossible de lire ton profil 42 (${mr.status}).` });
  const login = String((await mr.json()).login || '').toLowerCase(), ts = String(Date.now());
  const sig = await sign(secret, `${login}.${st}.${ts}`);
  return Response.redirect(`${url.origin}/api/42/finish?${new URLSearchParams({ login, state: st, ts, sig })}`, 302);
};
export const config = { path: '/api/42/callback' };
