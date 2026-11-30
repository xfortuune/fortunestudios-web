import en from '../../data/i18n/en.json';
import es from '../../data/i18n/es.json';
import site from '../../data/site.json';

export const LANGS = ['en', 'es'];
export const DEFAULT_LANG = 'en';
const strings = { en, es };

/** All UI strings for a language. */
export function t(lang) {
  return strings[lang] ?? strings[DEFAULT_LANG];
}

/** Replace {key} placeholders in a string. */
export function fill(str, vars = {}) {
  return String(str).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

/** Escape text for safe use inside set:html. */
export function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Path of the home page for a language. */
export function homePath(lang) {
  return lang === DEFAULT_LANG ? '/' : `/${lang}/`;
}

/** Path of a legal page (key = notice | privacy | cookies) for a language. */
export function legalPath(lang, key) {
  const slug = t(lang).legal.pages[key].slug;
  return `${lang === DEFAULT_LANG ? '' : `/${lang}`}/legal/${slug}/`;
}

/** Absolute URL from a site-relative path. */
export function absUrl(path) {
  return new URL(path, site.url + '/').href;
}

/** Plural helper: picks {one, other}. */
export function plural(forms, n) {
  return n === 1 ? forms.one : forms.other;
}
