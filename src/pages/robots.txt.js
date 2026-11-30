import { absUrl } from '../lib/i18n.js';

export function GET() {
  const body = `User-agent: *\nAllow: /\nDisallow: /404/\n\nSitemap: ${absUrl('/sitemap.xml')}\n`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
