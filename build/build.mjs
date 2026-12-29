// Dev-only static builder: `node build/build.mjs` writes plain HTML files.
// GitHub Pages serves the output as-is; there is no build step on deploy.
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeCtx, ROUTES, SITE } from './lib.mjs';
import { home } from './home.mjs';
import { CASES } from './cases.mjs';
import { impressum, privacy } from './legal.mjs';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..');
const RENDER = { home, ...CASES, impressum, privacy };
const written = [];

for (const id of Object.keys(ROUTES)) {
  for (const lang of ['en', 'de']) {
    const ctx = makeCtx(lang, id);
    const html = RENDER[id](ctx);
    const file = join(OUT, ctx.path, 'index.html');
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, html);
    written.push(ctx.path || '/');
  }
}

// 404 (absolute paths: the preview repo lives under /portfolio-v2/)
const B = process.env.PREVIEW ? '/portfolio-v2/' : '/';
writeFileSync(join(OUT, '404.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Not found · Varun Kumar Mariserla</title><link rel="stylesheet" href="${B}assets/css/site.css"></head><body class="page-legal"><main class="legal wrap"><p class="mono kick">404</p><h1>This page doesn't exist.</h1><p>Diese Seite gibt es nicht.</p><p><a class="btn btn--acc" href="${B}">Home</a> <a class="btn btn--line" href="${B}de/">Startseite</a></p></main></body></html>`);

// sitemap with hreflang pairs
const urls = Object.keys(ROUTES).flatMap((id) => ['en', 'de'].map((lang) => `  <url><loc>${SITE}${ROUTES[id][lang]}</loc><xhtml:link rel="alternate" hreflang="en" href="${SITE}${ROUTES[id].en}"/><xhtml:link rel="alternate" hreflang="de" href="${SITE}${ROUTES[id].de}"/></url>`));
writeFileSync(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`);

// redirect stubs so v1 URLs (already in sent CVs) keep working
const legacy = { 'projects/vision.html': 'work/vision/', 'projects/atlas.html': 'work/atlas/', 'projects/thesis.html': 'work/thesis/', 'projects/helios.html': 'work/helios/', 'projects/whatsapp.html': 'work/whatsapp/' };
for (const [from, to] of Object.entries(legacy)) {
  const f = join(OUT, from); mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f, `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Moved</title><link rel="canonical" href="${SITE}${to}"><meta http-equiv="refresh" content="0; url=../${to}"></head><body><a href="../${to}">This page has moved.</a></body></html>`);
}

console.log('wrote', written.length, 'pages:', written.join('  '));
