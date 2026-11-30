// Checks the JSON-LD in the built pages against the properties Google's Rich Results Test
// requires/recommends (Organization, WebSite, FAQPage) plus schema.org VideoGame.
// Run after `npm run build`:  npm run validate:schema
import { readFile, readdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');

async function htmlFiles(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await htmlFiles(p)));
    else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

const RULES = {
  Organization: { required: ['name', 'url', 'logo'], recommended: ['sameAs', 'email', 'description'] },
  WebSite: { required: ['name', 'url'], recommended: ['publisher', 'inLanguage'] },
  VideoGame: { required: ['name', 'url', 'image', 'description', 'gamePlatform', 'genre'], recommended: ['publisher', 'datePublished', 'offers'] },
  FAQPage: { required: ['mainEntity'], recommended: [] },
  Question: { required: ['name', 'acceptedAnswer'], recommended: [] },
  Answer: { required: ['text'], recommended: [] },
  Offer: { required: ['price', 'priceCurrency'], recommended: ['availability', 'url'] },
};
const isEmpty = (v) => v == null || v === '' || (Array.isArray(v) && v.length === 0);

let errors = 0, warnings = 0, total = 0;
function check(node, where) {
  if (Array.isArray(node)) return node.forEach((n) => check(n, where));
  if (!node || typeof node !== 'object') return;
  const type = node['@type'];
  const rule = RULES[type];
  if (rule) {
    total++;
    for (const k of rule.required) if (isEmpty(node[k])) { errors++; console.log(`  ✗ ${where}: ${type} missing required "${k}"`); }
    for (const k of rule.recommended) if (isEmpty(node[k])) { warnings++; console.log(`  ! ${where}: ${type} "${node.name ?? ''}" missing recommended "${k}"`); }
    for (const [k, v] of Object.entries(node)) {
      if (typeof v === 'string' && /TODO/.test(v)) { warnings++; console.log(`  ! ${where}: ${type}.${k} still contains TODO (${v})`); }
      if (['url', 'logo', 'image'].includes(k) && typeof v === 'string' && !/^https:\/\//.test(v)) { errors++; console.log(`  ✗ ${where}: ${type}.${k} must be an absolute https URL`); }
    }
  }
  for (const v of Object.values(node)) if (v && typeof v === 'object') check(v, where);
}

for (const file of await htmlFiles(dist)) {
  const html = await readFile(file, 'utf8');
  const rel = file.slice(dist.length + 1).replace(/\\/g, '/');
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  for (const [, json] of blocks) {
    let data;
    try { data = JSON.parse(json); } catch (e) { errors++; console.log(`  ✗ ${rel}: invalid JSON-LD (${e.message})`); continue; }
    if (data['@context'] !== 'https://schema.org') { errors++; console.log(`  ✗ ${rel}: @context must be https://schema.org`); }
    const nodes = data['@graph'] ?? [data];
    console.log(`${rel}: ${nodes.map((n) => n['@type']).join(', ')}`);
    check(nodes, rel);
  }
}
console.log(`\n${total} entities checked: ${errors} error(s), ${warnings} warning(s).`);
process.exit(errors ? 1 : 0);
