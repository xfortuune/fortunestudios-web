# FortuneStudios: official website

One-page landing for the indie game studio **FortuneStudios**, in English (`/`) and Spanish (`/es/`), plus legal pages and a custom 404.

- **Stack:** [Astro](https://astro.build) with 100% static output. No framework runtime ships to the browser: about 3 KB of vanilla JS (game dialogs, YouTube facade, newsletter form, analytics events).
- **Design ("Launch pad"):** lunar grey `#EDEFF2`, graphite `#20232B`, one accent (international orange `#FF4F00`), one self-hosted variable font (Archivo, width 62–125).
- **Hosting:** Vercel (cache and security headers in `vercel.json`).

> Every value still to be filled in is marked **TODO** in `data/` and `data/legal/`. Search the project for `TODO`.

---

## Folder structure

```
data/                      ← everything you edit day to day
  site.json                domain, emails, social links, analytics, newsletter, legal owner data, feature flags
  games.json               the games (one object per game)
  i18n/en.json, es.json    every text on the site (hero, sections, FAQ, buttons, messages)
  legal/en|es/*.md         legal notice, privacy and cookie policy texts
src/
  assets/games/<slug>/     game images (cover.png, shot-1.png…), converted to AVIF/WebP at build time
  components/              page sections (Hero, Games, GameModal, Studio, Newsletter, Faq, DarkBand…)
  layouts/Base.astro       <head>: SEO, hreflang, Open Graph, Twitter Cards, JSON-LD, analytics
  lib/                     helpers (i18n, games, JSON-LD builder)
  pages/                   routes: /, /es/, /legal/*, /es/legal/*, 404, sitemap.xml, robots.txt, manifest
  scripts/main.js          the only client-side JS
  styles/global.css        design tokens and base styles
public/
  assets/fonts|icons|brand fonts, favicons/app icons, logo files
  og/og-en.png, og-es.png  social share images (1200×630)
  presskit/                generated press kit ZIP
presskit/extra/            (optional) extra files to include in the press kit ZIP (PDF fact sheet, team photos…)
scripts/                   placeholders, press kit, validators, local server, Lighthouse
```

## Commands

| Command | What it does |
|---|---|
| `npm install` | Install dependencies |
| `npm run dev` | Dev server at http://localhost:4321 with live reload |
| `npm run build` | Builds the press kit ZIP and then the static site into `dist/` |
| `npm run serve` | Serves `dist/` at http://localhost:4321 (compression, trailing slashes, 404) |
| `npm run validate` | Validates the HTML (`html-validate`) and the JSON-LD structured data |
| `npm run lighthouse` | Lighthouse ×3 per page on mobile and desktop and prints the median (run `npm run serve` first) |
| `npm run placeholders` | Regenerates missing placeholder images (never overwrites, unless you add `-- --force`) |
| `npm run presskit` | Rebuilds `public/presskit/fortunestudios-presskit.zip` |

### Note for this Windows PC (Smart App Control)

Windows' application control policy on this computer blocks unsigned native Node modules (`sharp`, `rolldown`), which Astro needs to build. Rather than turning that protection off, run the npm commands inside **WSL (Ubuntu)**, which already has Node 22:

```powershell
wsl -d Ubuntu --cd /mnt/c/Users/Fortune/Desktop/fortunestudios-web -- npm run build
```

```powershell
wsl -d Ubuntu --cd /mnt/c/Users/Fortune/Desktop/fortunestudios-web -- npm run dev -- --host
```

`npm run serve` and `npm run lighthouse` have no native dependencies and work in normal Windows PowerShell too. Vercel builds on Linux, so deployment is not affected. On a Mac or a PC without that policy, the commands work as normal.

---

## Add a new game

1. Create a folder `src/assets/games/<slug>/` (slug = lowercase-with-dashes, e.g. `space-chef`) with:
   - `cover.png` (or .jpg/.webp), 16:9, at least 1600×900
   - `shot-1.png`, `shot-2.png`… screenshots, 16:9
2. Add an object to `data/games.json` → `games` (copy an existing one). Fields:

| Field | Meaning |
|---|---|
| `slug` | Same as the image folder |
| `name` | Game name (`nameI18n` optional, if the name changes per language) |
| `featured` | `true` for the one main game (big block at the top of the games section). Only one. |
| `status` | `available`, `beta` or `coming-soon` (the hero headline counts these automatically) |
| `cta` | Main button: `play`, `wishlist` or `notify` (notify goes to the newsletter form) |
| `genre` | `{ "en": "...", "es": "..." }` shown on the page |
| `schemaGenre` | Genres for Google structured data, in English |
| `platforms` | e.g. `["Web", "PC", "Android", "iOS"]` |
| `tagline`, `description` | Short line and 2–3 sentences, in `en` and `es` |
| `links` | `[{ "store": "web" \| "itch" \| "steam" \| "googleplay" \| "appstore", "url": "..." }]`, first one = main button |
| `price` | `0` for free, a number in EUR, or `null` |
| `releaseDate` | `YYYY-MM-DD` (empty if not announced) |
| `trailerYoutubeId` | The ID part of the YouTube URL (`youtube.com/watch?v=THIS`). Empty = show the cover instead |
| `cover`, `screenshots` | Paths relative to `src/assets/games/` |
| `focus` | Optional `[x, y]` in % of the cover: where the porthole opens in the scroll scene. The info panel docks on the opposite side. Default `[50, 50]` |
| `inSchema` | `true` to include it in Google structured data (`false` for unannounced games) |

3. Run `npm run build` (or just save while `npm run dev` is running). The game appears in the list, its dialog, the JSON-LD, the meta description and the press kit ZIP.

## Change texts

- **All page texts:** `data/i18n/en.json` and `data/i18n/es.json` (same keys in both files).
- **Title and meta description per language:** `meta.title` / `meta.description` in those files (`{games}` is replaced with the game names).
- **Emails, social links, domain:** `data/site.json`. Leave a social link as `""` to hide that network everywhere.
- **Social proof** (reviews, player numbers, awards): fill `socialProof` in both i18n files with real data, then set `features.socialProof: true` in `site.json`. It's off by default so the site never shows placeholder reviews.
- **AI-assisted development mention:** set `features.aiMention: true` in `site.json` (text in `studio.ai`).
- **Legal pages:** `data/legal/<lang>/*.md`. `{{owner}}`, `{{taxId}}`, `{{address}}`, `{{email}}`… are filled from `site.json → legal`.
- **Social share images:** replace `public/og/og-en.png` / `og-es.png` (1200×630 PNG).
- **Logo and favicons:** replace the files in `public/assets/brand/`, `public/assets/icons/`, `public/favicon.svg`, `public/favicon.ico`, `public/apple-touch-icon.png`, and the inline SVG in `src/components/Logo.astro`.

## Newsletter

In `data/site.json → newsletter`:

1. `provider`: `brevo`, `mailchimp` or `convertkit`.
2. `action`: the form's POST URL from your provider's embedded/HTML form code:
   - **Brevo:** Contacts → Forms → your form → Share → HTML code: `action="https://….sibforms.com/serve/…"`. Email field: `EMAIL`.
   - **Mailchimp:** Audience → Signup forms → Embedded forms: `action="https://….list-manage.com/subscribe/post?u=…&id=…"`. Email field: `EMAIL`.
   - **Kit (ConvertKit):** Forms → your form → Embed → HTML: `action="https://app.kit.com/forms/<ID>/subscriptions"`. Email field: `email_address`.
3. `emailField`: the email input name above. `hiddenFields`: any hidden inputs the provider's code includes (e.g. Brevo's `locale`).

Turn on **double opt-in** in your provider (recommended under the GDPR). Until `action` is set, the form shows a message with your contact email instead of failing silently.

## Analytics and conversion events

`data/site.json → analytics.provider`:

- `umami` (recommended, cookieless): create a site at umami.is (or self-host), paste the `websiteId`.
- `plausible` (cookieless): set `domain` to your domain.
- `ga4`: set `measurementId`. A GDPR consent banner appears and Google Analytics loads **only after the visitor accepts**. A "Cookie settings" link appears in the footer. Update the cookie policy if you choose this.
- `none`: no analytics.

Events sent automatically (with `game`, `store`, `location` properties): `play_click`, `store_click`, `newsletter_signup`, `newsletter_cta`, `presskit_download`, `discord_click`, `social_click`, `game_details`, `trailer_play`, `press_email`, `contact_email`. Mark `play_click`, `store_click`, `newsletter_signup`, `presskit_download` and `discord_click` as goals/conversions in your analytics tool.

**UTM:** outbound store links get `utm_source/medium/campaign` from `site.json → utm` plus `utm_content=<game slug>`. If a visitor arrives with their own `utm_*` parameters (e.g. from a TikTok bio link), those are forwarded to the store links instead, for that browser session.

## Deploy on Vercel

1. Push this folder to a GitHub repository:
   ```powershell
   git init
   ```
   ```powershell
   git add .
   ```
   ```powershell
   git commit -m "FortuneStudios website"
   ```
   Create an empty repo on GitHub, then `git remote add origin <url>` and `git push -u origin main`.
2. On [vercel.com](https://vercel.com) → **Add New… → Project** → import the repo. Vercel detects Astro; `vercel.json` already sets the build command and output folder. Click **Deploy**.
3. Every push to `main` redeploys automatically. Pull requests get preview URLs.

### Connect your domain

1. Vercel → your project → **Settings → Domains** → add `fortunestudios.com` and `www.fortunestudios.com` (set one to redirect to the other).
2. At your domain registrar, create the DNS records Vercel shows (usually an `A` record `76.76.21.21` for the apex and a `CNAME` `cname.vercel-dns.com` for `www`), or point the nameservers to Vercel.
3. HTTPS is issued automatically.
4. Make sure `data/site.json → url` matches the final domain exactly (canonical URLs, hreflang, sitemap and JSON-LD use it), and redeploy.

### After going live

- Google Search Console: add the domain, submit `https://<domain>/sitemap.xml`.
- Test the structured data with the [Rich Results Test](https://search.google.com/test/rich-results) and the share cards with the [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/) / [Card Validator](https://cards-dev.twitter.com/validator).
- Run [PageSpeed Insights](https://pagespeed.web.dev/) on the live URL. It uses calibrated hardware, so its numbers are more reliable than a laptop run.

### GitHub Pages instead of Vercel

It works (static output), but `vercel.json` headers won't apply and you need a GitHub Action (`withastro/action`). Vercel is recommended.
