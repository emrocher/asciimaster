// Copies only the public files into dist/ (so the local database, tests and sources stay out of the site).
import { cp, rm, mkdir } from 'node:fs/promises';
const OUT = 'dist', FILES = ['index.html', 'favicon.ico', 'manifest.webmanifest', 'sw.js', 'css', 'js', 'shared', 'icons'];
await rm(OUT, { recursive: true, force: true }); await mkdir(OUT);
for (const f of FILES) await cp(f, `${OUT}/${f}`, { recursive: true });
console.log('dist ready');
