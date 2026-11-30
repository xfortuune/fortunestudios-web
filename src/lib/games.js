import data from '../../data/games.json';
import site from '../../data/site.json';

// Every image under src/assets/games is processed by Astro (AVIF/WebP, srcset, size attributes).
const images = import.meta.glob('/src/assets/games/**/*.{png,jpg,jpeg,webp,avif}', {
  eager: true,
  import: 'default',
});

export function gameImage(path) {
  const img = images[`/src/assets/games/${path}`];
  if (!img) throw new Error(`Missing game image: src/assets/games/${path} (check data/games.json)`);
  return img;
}

export const games = data.games;
export const featuredGame = games.find((g) => g.featured) ?? games[0];

export function gameName(game, lang) {
  return game.nameI18n?.[lang] ?? game.name;
}

/** First link = primary call to action. */
export function primaryLink(game) {
  return game.links?.[0] ?? null;
}

/** Add default UTM parameters to an outbound link (kept if the URL already has its own). */
export function withUtm(url, content) {
  if (!url || !/^https?:/i.test(url)) return url;
  const u = new URL(url);
  for (const [k, v] of Object.entries(site.utm)) {
    if (k.startsWith('utm_') && !u.searchParams.has(k)) u.searchParams.set(k, v);
  }
  if (content && !u.searchParams.has('utm_content')) u.searchParams.set('utm_content', content);
  return u.href;
}

export function counts() {
  const launched = games.filter((g) => g.status === 'available' || g.status === 'beta').length;
  const upcoming = games.filter((g) => g.status === 'coming-soon').length;
  return { launched, upcoming };
}
