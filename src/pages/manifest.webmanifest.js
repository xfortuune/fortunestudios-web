import site from '../../data/site.json';
import en from '../../data/i18n/en.json';

export function GET() {
  const manifest = {
    name: site.name,
    short_name: site.name,
    description: en.meta.ogAlt,
    lang: 'en',
    start_url: '/',
    scope: '/',
    display: 'browser',
    background_color: '#edeff2',
    theme_color: '#edeff2',
    icons: [
      { src: '/assets/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/assets/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/assets/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
  return new Response(JSON.stringify(manifest, null, 2), {
    headers: { 'Content-Type': 'application/manifest+json; charset=utf-8' },
  });
}
