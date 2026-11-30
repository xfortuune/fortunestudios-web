// Generates placeholder art (game covers/screenshots, OG images, favicons, logo) and copies the
// self-hosted font files. Existing files are NOT overwritten unless you pass --force,
// so your real images are safe.   Usage:  npm run placeholders   (or: node scripts/generate-placeholders.mjs --force)
import sharp from 'sharp';
import { mkdir, writeFile, copyFile, access, readFile } from 'node:fs/promises';
import { existsSync, mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const force = process.argv.includes('--force');
const games = JSON.parse(await readFile(join(root, 'data/games.json'), 'utf8')).games;

const C = { lunar: '#edeff2', graphite: '#20232b', dust: '#4d525e', mist: '#c9ced6', orange: '#ff4f00' };
const FONT = "Archivo, Arial, sans-serif";

const exists = async (p) => access(p).then(() => true, () => false);
async function out(rel, buf) {
  const p = join(root, rel);
  if (!force && (await exists(p))) return console.log('skip  ', rel);
  await mkdir(dirname(p), { recursive: true });
  await writeFile(p, buf);
  console.log('write ', rel);
}
const png = (svg, w, h) => sharp(Buffer.from(svg)).resize(w, h).png({ compressionLevel: 9 }).toBuffer();
const escXml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

// Images with text are rendered by headless Chrome/Edge so they use the real Archivo font.
// (Set CHROME_PATH if your browser is somewhere else.) Without a browser, text is skipped.
const browser = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((p) => p && existsSync(p));
const fontUrl = pathToFileURL(join(root, 'node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2')).href;
const tmp = mkdtempSync(join(tmpdir(), 'fs-ph-'));
async function render(svg, w, h) {
  if (!browser) return png(svg, w, h);
  const page = join(tmp, 'page.html');
  const shot = join(tmp, 'shot.png');
  writeFileSync(page, `<!doctype html><meta charset="utf-8"><style>@font-face{font-family:Archivo;src:url(${fontUrl}) format('woff2');font-weight:100 900;font-stretch:62% 125%}html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden}svg{display:block}</style>${svg}`);
  execFileSync(browser, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', `--window-size=${w},${h}`, '--virtual-time-budget=3000', `--screenshot=${shot}`, pathToFileURL(page).href], { stdio: 'ignore' });
  return sharp(readFileSync(shot)).resize(w, h).png({ compressionLevel: 9 }).toBuffer();
}

/* ---------- logo mark ---------- */
const mark = (fg = C.graphite, bg = 'none', pad = 0) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${32 + pad * 2} ${32 + pad * 2}">
  ${bg !== 'none' ? `<rect x="${-pad}" y="${-pad}" width="${32 + pad * 2}" height="${32 + pad * 2}" fill="${bg}"/>` : ''}
  <circle cx="16" cy="16" r="8.5" fill="none" stroke="${fg}" stroke-width="2.2"/>
  <ellipse cx="16" cy="16" rx="15" ry="5.2" fill="none" stroke="${C.orange}" stroke-width="1.6" transform="rotate(-20 16 16)"/>
  <circle cx="3.6" cy="21.2" r="2.6" fill="${C.orange}"/>
</svg>`;

/* ---------- game art motifs ---------- */
function motif(slug, variant) {
  const r = (n) => ((Math.sin(n * 9301 + variant * 49297) + 1) / 2);
  switch (slug) {
    case 'poker-tycoon':
      return Array.from({ length: 14 }, (_, i) => {
        const x = 900 + r(i) * 650, y = 120 + r(i + 30) * 660, rad = 40 + r(i + 60) * 90;
        return `<circle cx="${x}" cy="${y}" r="${rad}" fill="none" stroke="${i % 4 === 0 ? C.orange : C.mist}" stroke-width="${i % 4 === 0 ? 10 : 4}" stroke-dasharray="${i % 3 === 0 ? '24 14' : 'none'}"/>`;
      }).join('');
    case 'oido-cocina':
      return Array.from({ length: 7 }, (_, i) => {
        const x = 880 + i * 95 + r(i) * 30, y = 140 + r(i + 9) * 260;
        return `<g transform="rotate(${(r(i + 3) - 0.5) * 16} ${x} ${y})"><rect x="${x}" y="${y}" width="170" height="360" rx="6" fill="${C.lunar}" stroke="${C.graphite}" stroke-width="4"/>${[0, 1, 2, 3, 4].map((k) => `<rect x="${x + 22}" y="${y + 40 + k * 56}" width="${80 + r(i * 7 + k) * 60}" height="14" fill="${k === 0 ? C.orange : C.mist}"/>`).join('')}</g>`;
      }).join('');
    case 'nordic-defense':
      return Array.from({ length: 9 }, (_, i) => {
        const x = 760 + i * 110, h = 220 + r(i) * 420;
        return `<polygon points="${x},900 ${x + 160},${900 - h} ${x + 320},900" fill="${i % 3 === 1 ? C.orange : i % 2 ? C.dust : C.mist}" opacity="${0.55 + r(i + 4) * 0.45}"/>`;
      }).join('') + `<rect x="700" y="760" width="900" height="140" fill="${C.graphite}"/>`;
    default:
      return `<ellipse cx="1200" cy="450" rx="420" ry="120" fill="none" stroke="${C.orange}" stroke-width="5" stroke-dasharray="18 16" transform="rotate(-12 1200 450)"/><circle cx="1200" cy="450" r="90" fill="none" stroke="${C.mist}" stroke-width="4"/>`;
  }
}
function gameArt(game, variant, label) {
  const dark = variant % 2 === 0;
  const bg = dark ? C.graphite : C.lunar;
  const fg = dark ? C.lunar : C.graphite;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900">
  <rect width="1600" height="900" fill="${bg}"/>
  ${motif(game.slug, variant)}
  <text x="90" y="430" font-family="${FONT}" font-size="104" font-weight="800" font-stretch="125%" style="font-stretch:125%" fill="${fg}" letter-spacing="-2">${escXml(game.name)}</text>
  <text x="94" y="500" font-family="Archivo, Arial, sans-serif" font-size="34" fill="${dark ? C.mist : C.dust}">${escXml(label)}</text>
  <text x="94" y="820" font-family="Archivo, Arial, sans-serif" font-size="26" fill="${C.orange}">TODO: placeholder art</text>
</svg>`;
}

/* ---------- OG image ---------- */
const og = (title, sub) => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="${C.lunar}"/>
  <circle cx="860" cy="330" r="110" fill="none" stroke="${C.mist}" stroke-width="3"/>
  <g transform="rotate(-12 860 330)"><ellipse cx="860" cy="330" rx="470" ry="125" fill="none" stroke="${C.orange}" stroke-width="4"/><circle cx="${860 - 441.6}" cy="${330 + 42.8}" r="14" fill="${C.orange}"/></g>
  <g transform="translate(80 70) scale(2.2)">${mark().replace(/<\/?svg[^>]*>/g, '')}</g>
  <text x="160" y="118" font-family="${FONT}" font-size="34" font-weight="800" style="font-stretch:125%" fill="${C.graphite}">FortuneStudios</text>
  <text x="80" y="330" font-family="${FONT}" font-size="62" font-weight="800" style="font-stretch:125%" fill="${C.graphite}" letter-spacing="-2">${escXml(title[0])}</text>
  <text x="80" y="404" font-family="${FONT}" font-size="62" font-weight="800" style="font-stretch:125%" fill="${C.graphite}" letter-spacing="-2">${escXml(title[1])}</text>
  <text x="82" y="520" font-family="Archivo, Arial, sans-serif" font-size="32" fill="${C.dust}">${escXml(sub)}</text>
</svg>`;

/* ---------- ICO (PNG-compressed entries) ---------- */
async function ico(sizes) {
  const pngs = await Promise.all(sizes.map((s) => png(mark(C.graphite, C.lunar, 2), s, s)));
  const header = Buffer.alloc(6 + 16 * sizes.length);
  header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(sizes.length, 4);
  let offset = header.length;
  sizes.forEach((s, i) => {
    const e = 6 + i * 16;
    header.writeUInt8(s >= 256 ? 0 : s, e); header.writeUInt8(s >= 256 ? 0 : s, e + 1);
    header.writeUInt16LE(1, e + 4); header.writeUInt16LE(32, e + 6);
    header.writeUInt32LE(pngs[i].length, e + 8); header.writeUInt32LE(offset, e + 12);
    offset += pngs[i].length;
  });
  return Buffer.concat([header, ...pngs]);
}

/* ---------- run ---------- */
for (const game of games) {
  await out(`src/assets/games/${game.cover}`, await render(gameArt(game, 0, game.tagline.en), 1600, 900));
  for (const [i, shot] of game.screenshots.entries()) {
    await out(`src/assets/games/${shot}`, await render(gameArt(game, i + 1, `Screenshot ${i + 1}`), 1600, 900));
  }
}
await out('public/og/og-en.png', await render(og(['Three games launched.', 'One on the pad.'], 'Indie game studio. Free browser and mobile games.'), 1200, 630));
await out('public/og/og-es.png', await render(og(['Tres juegos lanzados.', 'Uno a punto de despegar.'], 'Estudio de videojuegos indie. Juegos gratis.'), 1200, 630));

await out('public/favicon.svg', Buffer.from(mark().trim()));
await out('public/favicon.ico', await ico([16, 32, 48]));
await out('public/apple-touch-icon.png', await png(mark(C.graphite, C.lunar, 5), 180, 180));
await out('public/assets/icons/icon-192.png', await png(mark(C.graphite, C.lunar, 3), 192, 192));
await out('public/assets/icons/icon-512.png', await png(mark(C.graphite, C.lunar, 3), 512, 512));
await out('public/assets/icons/icon-maskable-512.png', await png(mark(C.graphite, C.lunar, 10), 512, 512));
await out('public/assets/brand/logo.svg', Buffer.from(mark().trim()));
await out('public/assets/brand/logo-512.png', await png(mark(C.graphite, C.lunar, 3), 512, 512));
await out('public/assets/brand/logo-on-dark.svg', Buffer.from(mark(C.lunar).trim()));

for (const f of ['archivo-latin-wdth-normal.woff2', 'archivo-latin-ext-wdth-normal.woff2']) {
  const dest = join(root, 'public/assets/fonts', f);
  if (!force && (await exists(dest))) { console.log('skip  ', `public/assets/fonts/${f}`); continue; }
  await mkdir(dirname(dest), { recursive: true });
  await copyFile(join(root, 'node_modules/@fontsource-variable/archivo/files', f), dest);
  console.log('copy  ', `public/assets/fonts/${f}`);
}
console.log('\nDone. Replace the placeholder images with real art when you have it (same paths), then run npm run build.');
