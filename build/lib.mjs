// Shared layout helpers for the static page builder (dev-only; output is plain HTML).
export const SITE = 'https://varunkm1099.github.io/';
export const VERSION = '20261230';

export const LINKS = {
  email: 'varunkumarmariserla@gmail.com',
  linkedin: 'https://www.linkedin.com/in/varun-kumar-mariserla-6843201b6',
  github: 'https://github.com/varunkm1099',
  atlas: 'https://github.com/varunkm1099/atlas',
  kg: 'https://github.com/varunkm1099/Knowledge_graph---Neo4j',
  ocr: 'https://github.com/varunkm1099/Automated-OCR-Pipeline-Using-PaddleOCR-and-MMOCR',
};

// page paths per language (relative to site root, '' = home)
export const ROUTES = {
  home: { en: '', de: 'de/' },
  vision: { en: 'work/vision/', de: 'de/work/vision/' },
  atlas: { en: 'work/atlas/', de: 'de/work/atlas/' },
  thesis: { en: 'work/thesis/', de: 'de/work/thesis/' },
  helios: { en: 'work/helios/', de: 'de/work/helios/' },
  whatsapp: { en: 'work/whatsapp/', de: 'de/work/whatsapp/' },
  impressum: { en: 'impressum/', de: 'de/impressum/' },
  privacy: { en: 'privacy/', de: 'de/datenschutz/' },
};

export function makeCtx(lang, id) {
  const path = ROUTES[id][lang];
  const depth = path.split('/').filter(Boolean).length;
  const root = depth ? '../'.repeat(depth) : './';
  const L = (en, de) => (lang === 'de' ? de : en);
  const href = (pid, hash = '') => root + ROUTES[pid][lang] + hash;
  return { lang, id, path, root, L, href, other: lang === 'en' ? 'de' : 'en' };
}

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const ICON = {
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v14M6 12l6 6 6-6"/></svg>',
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  in: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7"/></svg>',
  gh: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 19c-4 1.3-4-2-6-2.5M15 21v-3.5a3 3 0 0 0-.9-2.3c3-.3 6-1.5 6-6.5a5 5 0 0 0-1.4-3.5 4.6 4.6 0 0 0-.1-3.5s-1.1-.3-3.6 1.4a12.3 12.3 0 0 0-6.4 0C6.1 1.4 5 1.7 5 1.7a4.6 4.6 0 0 0-.1 3.5A5 5 0 0 0 3.5 8.7c0 5 3 6.2 6 6.5a3 3 0 0 0-.9 2.3V21"/></svg>',
  copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></svg>',
  motion: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg>',
};
export const icon = (n) => ICON[n];

export function head(ctx, { title, desc, ogImage = 'assets/og/home.jpg', jsonld = '' }) {
  const { lang, id, root } = ctx;
  const enUrl = SITE + ROUTES[id].en, deUrl = SITE + ROUTES[id].de;
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'">
<meta name="referrer" content="strict-origin-when-cross-origin">${process.env.PREVIEW ? '\n<meta name="robots" content="noindex, nofollow">' : ''}
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#f6f7f4">
<link rel="canonical" href="${lang === 'en' ? enUrl : deUrl}">
<link rel="alternate" hreflang="en" href="${enUrl}">
<link rel="alternate" hreflang="de" href="${deUrl}">
<link rel="alternate" hreflang="x-default" href="${enUrl}">
<meta property="og:type" content="${id === 'home' ? 'profile' : 'article'}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${lang === 'en' ? enUrl : deUrl}">
<meta property="og:image" content="${SITE}${ogImage}">
<meta property="og:locale" content="${lang === 'de' ? 'de_DE' : 'en_GB'}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${root}assets/img/favicon.svg" type="image/svg+xml">
<link rel="preload" href="${root}assets/fonts/manrope-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${root}assets/css/site.css?v=${VERSION}">
${jsonld}
<script type="module" src="${root}assets/js/main.js?v=${VERSION}"></script>
</head>`;
}

export function header(ctx) {
  const { L, href, root, lang, other, id } = ctx;
  const nav = [
    ['work', L('Work', 'Projekte')],
    ['journey', L('Journey', 'Werdegang')],
    ['skills', L('Skills', 'Skills')],
    ['about', L('About', 'Über mich')],
    ['contact', L('Contact', 'Kontakt')],
  ];
  const cv = `${root}Varun_Kumar_Mariserla_CV_${lang === 'de' ? 'DE' : 'EN'}.pdf`;
  return `<a class="skip" href="#main">${L('Skip to content', 'Zum Inhalt springen')}</a>
<header class="hdr" data-hdr>
  <div class="hdr__in">
    <a class="brand" href="${href('home')}" aria-label="${L('Varun Kumar Mariserla, home', 'Varun Kumar Mariserla, Startseite')}">
      <span class="brand__mark" aria-hidden="true">VK</span><span class="brand__name">Varun Kumar Mariserla</span>
    </a>
    <nav class="hdr__nav" aria-label="${L('Main', 'Hauptmenü')}">
      ${nav.map(([h, t]) => `<a href="${href('home', '#' + h)}">${t}</a>`).join('')}
    </nav>
    <div class="hdr__act">
      <button class="iconbtn" type="button" data-motion-toggle aria-pressed="false" title="${L('Reduce motion', 'Bewegung reduzieren')}">${icon('motion')}<span class="sr">${L('Reduce motion', 'Bewegung reduzieren')}</span></button>
      <div class="lang" role="group" aria-label="${L('Language', 'Sprache')}">
        <a href="${root + ROUTES[id].en}" hreflang="en" lang="en" ${lang === 'en' ? 'aria-current="true"' : ''} data-lang-link>EN</a>
        <a href="${root + ROUTES[id].de}" hreflang="de" lang="de" ${lang === 'de' ? 'aria-current="true"' : ''} data-lang-link>DE</a>
      </div>
      <a class="btn btn--sm btn--ink" href="${cv}" download>${L('CV', 'Lebenslauf')} ${icon('down')}</a>
    </div>
  </div>
</header>`;
}

export function footer(ctx) {
  const { L, href } = ctx;
  return `<footer class="ftr">
  <div class="wrap ftr__in">
    <p>© 2026 Varun Kumar Mariserla · ${L('Hand-built, no cookies, no trackers', 'Handgebaut, ohne Cookies und Tracking')}</p>
    <nav aria-label="${L('Legal', 'Rechtliches')}"><a href="${href('impressum')}">Impressum</a><a href="${href('privacy')}">${L('Privacy', 'Datenschutz')}</a><a href="${LINKS.github}" rel="me">GitHub</a><a href="${LINKS.linkedin}" rel="me">LinkedIn</a></nav>
  </div>
</footer>
</body>
</html>
`;
}

export const chips = (arr, cls = 'tag') => `<ul class="tags" role="list">${arr.map((t) => `<li class="${cls}">${t}</li>`).join('')}</ul>`;

export function personJsonLd(ctx) {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    mainEntity: {
      '@type': 'Person',
      name: 'Varun Kumar Mariserla',
      jobTitle: 'AI Engineer',
      url: SITE,
      image: SITE + 'assets/img/headshot.jpg',
      email: 'mailto:' + LINKS.email,
      sameAs: [LINKS.linkedin, LINKS.github],
      knowsLanguage: ['en', 'de'],
      alumniOf: [
        { '@type': 'CollegeOrUniversity', name: 'Technische Hochschule Rosenheim' },
        { '@type': 'CollegeOrUniversity', name: 'JNTU Hyderabad' },
      ],
      knowsAbout: ['Computer vision', 'Synthetic training data', 'Large language models', 'Retrieval-augmented generation', 'Knowledge graphs'],
    },
  };
  return `<script type="application/ld+json">${JSON.stringify(data)}</script>`;
}
