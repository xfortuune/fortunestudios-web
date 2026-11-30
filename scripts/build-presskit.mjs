// Builds public/presskit/fortunestudios-presskit.zip from the logo files, game images and a
// generated fact sheet (from data/site.json + data/games.json). Runs automatically before every build.
import { zipSync, strToU8 } from 'fflate';
import { readFile, writeFile, mkdir, readdir, access } from 'node:fs/promises';
import { dirname, join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const site = JSON.parse(await readFile(join(root, 'data/site.json'), 'utf8'));
const { games } = JSON.parse(await readFile(join(root, 'data/games.json'), 'utf8'));
const exists = (p) => access(p).then(() => true, () => false);

const files = {};
const add = async (zipPath, diskPath) => {
  if (await exists(diskPath)) files[zipPath] = [new Uint8Array(await readFile(diskPath)), { level: 0 }];
};

// Logos
const brandDir = join(root, 'public/assets/brand');
if (await exists(brandDir)) for (const f of await readdir(brandDir)) await add(`logos/${f}`, join(brandDir, f));

// Game images
for (const g of games) {
  await add(`games/${g.slug}/${g.cover.split('/').pop()}`, join(root, 'src/assets/games', g.cover));
  for (const s of g.screenshots) await add(`games/${g.slug}/${s.split('/').pop()}`, join(root, 'src/assets/games', s));
}

// Extra files dropped in presskit/extra/ (e.g. a PDF fact sheet, trailers, team photos)
const extra = join(root, 'presskit/extra');
if (await exists(extra)) for (const f of await readdir(extra)) await add(f, join(extra, f));

// Fact sheet
const social = Object.entries(site.social).filter(([k, v]) => !k.startsWith('_') && v);
const fact = `# ${site.name}: fact sheet

- Studio: ${site.name}, independent game studio
- Based in: Spain
- Founded: ${site.foundingYear}
- Website: ${site.url}
- Press contact: ${site.emails.press}
- General contact: ${site.emails.contact}
${social.map(([k, v]) => `- ${k}: ${v}`).join('\n')}

Streaming and monetised videos of our games are allowed without asking.

## Games
${games
  .map(
    (g) => `
### ${g.name}
- Status: ${g.status}
- Genre: ${g.genre.en}
- Platforms: ${g.platforms.join(', ') || 'TBA'}
- Release date: ${g.releaseDate || 'TBA'}
- Price: ${g.price === 0 ? 'Free' : g.price ?? 'TBA'}
- Links: ${g.links.map((l) => l.url).join(', ') || 'TBA'}

${g.description.en}
`
  )
  .join('')}
`;
files['factsheet.md'] = strToU8(fact);
files['README.txt'] = strToU8(
  `${site.name} press kit\n\nlogos/   logo files (SVG, PNG)\ngames/   cover art and screenshots per game\nfactsheet.md   studio and game facts\n\nQuestions, keys or interviews: ${site.emails.press}\n`
);

const zip = zipSync(files, { level: 6 });
const outPath = join(root, 'public', site.presskit.zip);
await mkdir(dirname(outPath), { recursive: true });
await writeFile(outPath, zip);
console.log(`Press kit: ${site.presskit.zip} (${Object.keys(files).length} files, ${(zip.length / 1024).toFixed(0)} KB)`);
