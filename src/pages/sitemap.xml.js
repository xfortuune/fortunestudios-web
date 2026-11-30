import { absUrl, homePath, legalPath, LANGS } from '../lib/i18n.js';

const today = new Date().toISOString().slice(0, 10);

// Each entry = one page in every language (hreflang alternates are listed for each URL).
const groups = [
  { paths: Object.fromEntries(LANGS.map((l) => [l, homePath(l)])), priority: '1.0', changefreq: 'weekly' },
  ...['notice', 'privacy', 'cookies'].map((key) => ({
    paths: Object.fromEntries(LANGS.map((l) => [l, legalPath(l, key)])),
    priority: '0.2',
    changefreq: 'yearly',
  })),
];

export function GET() {
  const urls = groups
    .flatMap((g) =>
      Object.values(g.paths).map((p) => {
        const alts = Object.entries(g.paths)
          .map(([l, ap]) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${absUrl(ap)}"/>`)
          .concat(`    <xhtml:link rel="alternate" hreflang="x-default" href="${absUrl(g.paths.en)}"/>`)
          .join('\n');
        return `  <url>\n    <loc>${absUrl(p)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${g.changefreq}</changefreq>\n    <priority>${g.priority}</priority>\n${alts}\n  </url>`;
      })
    )
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
