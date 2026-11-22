// Local dev: serves the site and the API on http://127.0.0.1:5280 with PGlite (real Postgres in WebAssembly).
// node dev/server.js            data kept in .localdb/
// node dev/server.js --memory   fresh empty database each time
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const PORT = +process.env.PORT || 5280;
globalThis.__localPg = new PGlite(process.argv.includes('--memory') ? undefined : join(ROOT, '.localdb'));
const { default: api } = await import('../netlify/functions/api.mjs');

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    if (url.pathname.startsWith('/api/')) {
      const chunks = []; for await (const c of req) chunks.push(c);
      const r = await api(new Request(url, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks) }));
      res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer())); return;
    }
    let p = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
    if (p.endsWith('/')) p += 'index.html';
    const file = join(ROOT, p);
    if (!file.startsWith(ROOT) || /\/(\.|node_modules|netlify|dev)/.test(p)) throw new Error('forbidden');
    if (!(await stat(file)).isFile()) throw new Error('nf');
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(await readFile(file));
  } catch (e) {
    if (!url.pathname.startsWith('/api/')) { res.writeHead(404); res.end('404'); return; }
    console.error(e); res.writeHead(500); res.end('{"error":"dev server"}');
  }
}).listen(PORT, '127.0.0.1', () => console.log(`aquarium.ascii · http://127.0.0.1:${PORT}`));
