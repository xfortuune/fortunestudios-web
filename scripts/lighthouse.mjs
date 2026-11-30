// Runs Lighthouse several times per page/device and reports the MEDIAN score
// (single runs on a laptop vary ±10 points). Needs the site served first: npm run serve
// Usage: node scripts/lighthouse.mjs [runs=3] [baseUrl=http://localhost:4321]
import { execFileSync } from 'node:child_process';
import { readFileSync, mkdirSync } from 'node:fs';

const runs = Number(process.argv[2]) || 3;
const base = process.argv[3] || 'http://localhost:4321';
const pages = ['/', '/es/', '/legal/privacy/'];
const devices = ['mobile', 'desktop'];
mkdirSync('reports', { recursive: true });

const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';

for (const device of devices) {
  for (const page of pages) {
    const results = [];
    for (let i = 0; i < runs; i++) {
      const out = `reports/${device}${page.replace(/\//g, '_')}${i}`;
      const args = ['--yes', 'lighthouse@13', base + page, '--quiet', '--output=json', '--output=html', `--output-path=${out}`, '--chrome-flags=--headless=new'];
      if (device === 'desktop') args.push('--preset=desktop');
      execFileSync(npx, args, { stdio: 'ignore', shell: process.platform === 'win32' });
      const r = JSON.parse(readFileSync(`${out}.report.json`, 'utf8'));
      results.push({
        perf: r.categories.performance.score * 100,
        a11y: r.categories.accessibility.score * 100,
        bp: r.categories['best-practices'].score * 100,
        seo: r.categories.seo.score * 100,
        lcp: r.audits['largest-contentful-paint'].numericValue,
        tbt: r.audits['total-blocking-time'].numericValue,
        cls: r.audits['cumulative-layout-shift'].numericValue,
      });
    }
    const m = (k) => median(results.map((x) => x[k]));
    console.log(
      `${device.padEnd(8)} ${page.padEnd(16)} Perf ${Math.round(m('perf'))}  A11y ${Math.round(m('a11y'))}  BP ${Math.round(m('bp'))}  SEO ${Math.round(m('seo'))}` +
        `   LCP ${(m('lcp') / 1000).toFixed(1)}s  TBT ${Math.round(m('tbt'))}ms  CLS ${m('cls').toFixed(3)}   (perf runs: ${results.map((x) => Math.round(x.perf)).join(', ')})`
    );
  }
}
