import { head, header, footer, LINKS } from './lib.mjs';

// NOTE: the address is a placeholder on purpose. It must be filled in (or the
// approach decided) before this version goes live. See the plan's Impressum note.
const ADDRESS_PLACEHOLDER = '[Anschrift / ladungsfähige Adresse – vor Veröffentlichung eintragen]';

function page(ctx, title, body) {
  return `${head(ctx, { title: `${title} · Varun Kumar Mariserla`, desc: title })}
<body class="page-legal">
${header(ctx)}
<main id="main" tabindex="-1"><article class="legal wrap">${body}</article></main>
${footer(ctx)}`;
}

export function impressum(ctx) {
  const { L } = ctx;
  return page(ctx, 'Impressum', `
<h1>Impressum</h1>
<p class="mut">${L('Information according to § 5 DDG (German Digital Services Act).', 'Angaben gemäß § 5 DDG.')}</p>
<h2>${L('Responsible', 'Verantwortlich')}</h2>
<p>Varun Kumar Mariserla<br><span class="todo">${ADDRESS_PLACEHOLDER}</span></p>
<h2>${L('Contact', 'Kontakt')}</h2>
<p>E-Mail: <a href="mailto:${LINKS.email}">${LINKS.email}</a></p>
<h2>${L('Nature of this site', 'Art dieser Website')}</h2>
<p>${L('Personal portfolio for job applications. No goods or services are offered.', 'Persönliches Portfolio für Bewerbungen. Es werden keine Waren oder Dienstleistungen angeboten.')}</p>
<h2>${L('Liability for links', 'Haftung für Links')}</h2>
<p>${L('This site links to external websites (e.g. GitHub, LinkedIn). Their operators are solely responsible for their content.', 'Diese Website verlinkt auf externe Seiten (z. B. GitHub, LinkedIn). Für deren Inhalte sind ausschließlich die jeweiligen Betreiber verantwortlich.')}</p>`);
}

export function privacy(ctx) {
  const { L } = ctx;
  return page(ctx, L('Privacy policy', 'Datenschutzerklärung'), `
<h1>${L('Privacy policy', 'Datenschutzerklärung')}</h1>
<p class="lead">${L('Short version: no cookies, no analytics, no tracking, no third-party fonts or embeds.', 'Kurzfassung: keine Cookies, keine Analyse, kein Tracking, keine Schriftarten oder Einbettungen von Dritten.')}</p>
<h2>${L('Controller', 'Verantwortlicher')}</h2>
<p>Varun Kumar Mariserla, <span class="todo">${ADDRESS_PLACEHOLDER}</span>, E-Mail: <a href="mailto:${LINKS.email}">${LINKS.email}</a></p>
<h2>${L('Hosting', 'Hosting')}</h2>
<p>${L('This site is hosted on GitHub Pages (GitHub Inc., USA). When you visit, GitHub processes technical access data such as your IP address in server logs to deliver the site and keep it secure (Art. 6(1)(f) GDPR). See GitHub\'s privacy statement for details.', 'Diese Website wird über GitHub Pages (GitHub Inc., USA) bereitgestellt. Beim Aufruf verarbeitet GitHub technische Zugriffsdaten wie Ihre IP-Adresse in Server-Logs, um die Seite auszuliefern und abzusichern (Art. 6 Abs. 1 lit. f DSGVO). Einzelheiten in der Datenschutzerklärung von GitHub.')}</p>
<h2>${L('Cookies and local storage', 'Cookies und lokaler Speicher')}</h2>
<p>${L('No cookies are set. If you switch off animations, that choice is stored only in your own browser (localStorage) and never transmitted.', 'Es werden keine Cookies gesetzt. Wenn Sie Animationen ausschalten, wird diese Wahl nur in Ihrem eigenen Browser (localStorage) gespeichert und nie übertragen.')}</p>
<h2>${L('Fonts and scripts', 'Schriften und Skripte')}</h2>
<p>${L('All fonts and scripts are served from this site itself. No content is loaded from third-party servers.', 'Alle Schriften und Skripte werden von dieser Website selbst ausgeliefert. Es werden keine Inhalte von Servern Dritter geladen.')}</p>
<h2>${L('Contact by email', 'Kontakt per E-Mail')}</h2>
<p>${L('If you email me, I use your message only to reply and delete it when it is no longer needed.', 'Wenn Sie mir schreiben, nutze ich Ihre Nachricht nur zur Antwort und lösche sie, sobald sie nicht mehr benötigt wird.')}</p>
<h2>${L('Your rights', 'Ihre Rechte')}</h2>
<p>${L('You have the right to access, rectification, erasure, restriction of processing, objection and data portability, and to lodge a complaint with a data-protection supervisory authority.', 'Sie haben das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Widerspruch und Datenübertragbarkeit sowie auf Beschwerde bei einer Datenschutz-Aufsichtsbehörde.')}</p>`);
}
