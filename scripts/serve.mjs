// Tiny static server for dist/ (no dependencies). Mirrors the Vercel setup closely enough for local
// testing: gzip/brotli compression, trailing-slash URLs, cache headers and the custom 404 page.
// Usage: node scripts/serve.mjs [port]
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, gzipSync } from 'node:zlib';

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const port = Number(process.argv[2]) || 4321;
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json', '.zip': 'application/zip', '.md': 'text/markdown',
};
const compressible = /^(text\/|application\/(json|xml|manifest)|image\/svg)/;

async function resolve(urlPath) {
  const p = normalize(join(dist, decodeURIComponent(urlPath)));
  if (!p.startsWith(dist)) return null;
  try {
    const s = await stat(p);
    if (s.isDirectory()) return (await stat(join(p, 'index.html')).catch(() => null)) ? join(p, 'index.html') : null;
    return p;
  } catch { return null; }
}

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  let file = await resolve(url.pathname);
  if (!file && !extname(url.pathname) && !url.pathname.endsWith('/') && (await resolve(url.pathname + '/'))) {
    res.writeHead(308, { Location: url.pathname + '/' + url.search }).end();
    return;
  }
  let status = 200;
  if (!file) { file = join(dist, '404.html'); status = 404; }
  let body = await readFile(file);
  const type = types[extname(file)] || 'application/octet-stream';
  const headers = {
    'Content-Type': type,
    'Cache-Control': file.includes(`${'_astro'}`) || file.includes('fonts') ? 'public, max-age=31536000, immutable' : 'public, max-age=0, must-revalidate',
    'X-Content-Type-Options': 'nosniff',
  };
  const ae = req.headers['accept-encoding'] || '';
  if (compressible.test(type) && body.length > 1024) {
    if (ae.includes('br')) { body = brotliCompressSync(body); headers['Content-Encoding'] = 'br'; }
    else if (ae.includes('gzip')) { body = gzipSync(body); headers['Content-Encoding'] = 'gzip'; }
    headers.Vary = 'Accept-Encoding';
  }
  res.writeHead(status, headers).end(body);
}).listen(port, () => console.log(`Serving dist/ at http://localhost:${port}/`));
