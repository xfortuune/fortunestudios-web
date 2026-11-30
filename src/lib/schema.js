import { getImage } from 'astro:assets';
import site from '../../data/site.json';
import { t, absUrl, homePath, fill } from './i18n.js';
import { games, gameImage, gameName, primaryLink } from './games.js';

const ORG_ID = `${site.url}/#organization`;
const SITE_ID = `${site.url}/#website`;

const sameAs = () => Object.entries(site.social).filter(([k, v]) => !k.startsWith('_') && v).map(([, v]) => v);
const stripHtml = (s) => String(s).replace(/<[^>]+>/g, '');

export async function landingJsonLd(lang) {
  const s = t(lang);
  const pageUrl = absUrl(homePath(lang));

  const organization = {
    '@type': 'Organization',
    '@id': ORG_ID,
    name: site.name,
    url: absUrl('/'),
    logo: { '@type': 'ImageObject', url: absUrl('/assets/brand/logo-512.png'), width: 512, height: 512 },
    image: absUrl('/og/og-en.png'),
    description: s.meta.description.replace('{games}', games.filter((g) => g.inSchema).map((g) => g.name).join(', ')),
    foundingDate: String(site.foundingYear),
    email: site.emails.contact,
    sameAs: sameAs(),
    contactPoint: [
      { '@type': 'ContactPoint', contactType: 'customer support', email: site.emails.contact, availableLanguage: ['English', 'Spanish'] },
      { '@type': 'ContactPoint', contactType: 'press', email: site.emails.press, availableLanguage: ['English', 'Spanish'] },
    ],
  };

  const website = {
    '@type': 'WebSite',
    '@id': SITE_ID,
    url: absUrl('/'),
    name: site.name,
    inLanguage: ['en', 'es'],
    publisher: { '@id': ORG_ID },
  };

  const videoGames = [];
  for (const game of games.filter((g) => g.inSchema)) {
    const cover = await getImage({ src: gameImage(game.cover), format: 'jpg', width: 1200 });
    const link = primaryLink(game);
    const vg = {
      '@type': 'VideoGame',
      '@id': `${site.url}/#game-${game.slug}`,
      name: gameName(game, lang),
      url: `${pageUrl}#games`,
      sameAs: game.links.map((l) => l.url),
      image: absUrl(cover.src),
      description: game.description[lang],
      genre: game.schemaGenre,
      gamePlatform: game.platforms,
      applicationCategory: 'Game',
      operatingSystem: game.platforms.join(', '),
      inLanguage: game.languages ?? ['es'],
      author: { '@id': ORG_ID },
      publisher: { '@id': ORG_ID },
    };
    if (game.releaseDate) vg.datePublished = game.releaseDate;
    if (game.screenshots.length) {
      vg.screenshot = [];
      for (const shot of game.screenshots) {
        const img = await getImage({ src: gameImage(shot), format: 'jpg', width: 1280 });
        vg.screenshot.push(absUrl(img.src));
      }
    }
    if (game.trailerYoutubeId) {
      vg.trailer = {
        '@type': 'VideoObject',
        name: fill(s.games.trailer, { name: game.name }),
        description: game.tagline[lang],
        thumbnailUrl: `https://i.ytimg.com/vi/${game.trailerYoutubeId}/hqdefault.jpg`,
        embedUrl: `https://www.youtube-nocookie.com/embed/${game.trailerYoutubeId}`,
        uploadDate: game.releaseDate || undefined,
      };
    }
    if (link && typeof game.price === 'number') {
      vg.offers = {
        '@type': 'Offer',
        price: game.price.toFixed(2),
        priceCurrency: 'EUR',
        availability: game.status === 'coming-soon' ? 'https://schema.org/PreOrder' : 'https://schema.org/InStock',
        url: link.url,
      };
    }
    videoGames.push(vg);
  }

  const faq = {
    '@type': 'FAQPage',
    '@id': `${pageUrl}#faq`,
    inLanguage: lang,
    mainEntity: s.faq.items.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: stripHtml(fill(item.a, { contact: site.emails.contact, press: site.emails.press })),
      },
    })),
  };

  return [organization, website, ...videoGames, faq];
}
