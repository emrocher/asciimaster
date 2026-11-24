// Copies only the public files into dist/ (so the local database, tests and sources stay out of the site).
import { cp, rm, mkdir } from 'node:fs/promises';
const OUT = 'dist', FILES = ['index.html', 'favicon.ico', 'manifest.webmanifest', 'sw.js', 'css', 'js', 'shared', 'icons'];
await rm(OUT, { recursive: true, force: true }); await mkdir(OUT);
for (const f of FILES) await cp(f, `${OUT}/${f}`, { recursive: true });
// AdSense asks for an ads.txt at the root naming the publisher
const { AD_NETWORK } = await import('../shared/rules.js');
if (AD_NETWORK.client) { const { writeFile } = await import('node:fs/promises'); await writeFile(`${OUT}/ads.txt`, `google.com, ${AD_NETWORK.client.replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0\n`); }
console.log('dist ready' + (AD_NETWORK.client ? ' (+ ads.txt)' : ''));
